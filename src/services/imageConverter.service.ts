import sharp from "sharp";
import fs from "fs-extra";
import path from "path";
import archiver = require("archiver");
import { AppError } from "../middlewares/error.middleware";
import { generateUniqueFileName, getOutputFilePath } from "../utils/fileHelpers";
import { error } from "console";

interface ImageConversionResult {
    fileName: string;
    outputPath: string;
    downloadUrl: string;
    mimeType: string;
}

const convertWithSharp = async (
    inputPath: string,
    extension: string,
    mimeType: string,
    transformer: (image: sharp.Sharp) => sharp.Sharp,
    downloadUrl: (fileName: string) => string
): Promise<ImageConversionResult> => {
    try {
        const fileName = generateUniqueFileName(extension);
        const outputPath = getOutputFilePath(fileName);

        await transformer(sharp(inputPath)).toFile(outputPath);

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            mimeType
        };
    } catch {
        throw new AppError("Image conversion failed. The file may be corrupted.", 400);
    }
};

export const convertJpgToPng = async (
    inputPath: string,
    downloadUrl: (fileName: string) => string
): Promise<ImageConversionResult> => {
    return convertWithSharp(inputPath, ".png", "image/png", (image) => image.png(), downloadUrl);
};

export const convertPngToJpg = async (
    inputPath: string,
    downloadUrl: (fileName: string) => string
): Promise<ImageConversionResult> => {
    return convertWithSharp(inputPath, ".jpg", "image/jpeg", (image) => image.jpeg({ quality: 90 }), downloadUrl);
};

export const convertWebpToPng = async (
    inputPath: string,
    downloadUrl: (fileName: string) => string
): Promise<ImageConversionResult> => {
    return convertWithSharp(inputPath, ".png", "image/png", (image) => image.png(), downloadUrl);
};

export const convertJpgToWebp = async (
    inputPath: string,
    quality: number = 90,
    downloadUrl: (fileName: string) => string
): Promise<ImageConversionResult> => {
    return convertWithSharp(inputPath, ".webp", "image/webp", (image) => image.webp({ quality }), downloadUrl);
};

export const convertPngToWebp = async (
    inputPath: string,
    downloadUrl: (fileName: string) => string
): Promise<ImageConversionResult> => {
    return convertWithSharp(inputPath, ".webp", "image/webp", (image) => image.webp({ quality: 90 }), downloadUrl);
};

// --- New Services for Phase 2 ---

interface ImageCompressionResult {
    fileName: string;
    downloadUrl: string;
    mimeType: string;
    originalSize: number;
    compressedSize: number;
    savedPercentage: number;
}

export const compressImage = async (
    inputPath: string,
    quality: number,
    downloadUrl: (fileName: string) => string
): Promise<ImageCompressionResult> => {
    try {
        const ext = path.extname(inputPath).toLowerCase();
        const fileName = generateUniqueFileName(ext, "compressed");
        const outputPath = getOutputFilePath(fileName);

        let transformer = sharp(inputPath);

        let mimeType = "image/jpeg";
        if (ext === ".png") {
            mimeType = "image/png";
            transformer = transformer.png({ quality: Math.round(quality), compressionLevel: 9 });
        } else if (ext === ".webp") {
            mimeType = "image/webp";
            transformer = transformer.webp({ quality });
        } else if (ext === ".jpg" || ext === ".jpeg") {
            mimeType = "image/jpeg";
            transformer = transformer.jpeg({ quality });
        } else {
            mimeType = "image/jpeg";
            transformer = transformer.jpeg({ quality });
        }

        await transformer.toFile(outputPath);

        const originalSize = (await fs.stat(inputPath)).size;
        const compressedSize = (await fs.stat(outputPath)).size;
        const savedBytes = Math.max(0, originalSize - compressedSize);
        const savedPercentage = originalSize > 0
            ? Math.round((savedBytes / originalSize) * 100)
            : 0;

        return {
            fileName,
            downloadUrl: downloadUrl(fileName),
            mimeType,
            originalSize,
            compressedSize,
            savedPercentage
        };
    } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError("Image compression failed. The file may be corrupted.", 400);
    }
};

interface ImageResizeResult {
    fileName: string;
    downloadUrl: string;
    mimeType: string;
    originalWidth: number;
    originalHeight: number;
    resizedWidth: number;
    resizedHeight: number;
}

export const resizeImage = async (
    inputPath: string,
    width: number | undefined,
    height: number | undefined,
    maintainAspectRatio: boolean,
    downloadUrl: (fileName: string) => string
): Promise<ImageResizeResult> => {
    try {
        const ext = path.extname(inputPath).toLowerCase();
        const fileName = generateUniqueFileName(ext, "resized");
        const outputPath = getOutputFilePath(fileName);

        const image = sharp(inputPath);
        const metadata = await image.metadata();

        const originalWidth = metadata.width || 0;
        const originalHeight = metadata.height || 0;

        const resizeOptions: sharp.ResizeOptions = {};
        if (maintainAspectRatio) {
            resizeOptions.fit = "inside";
        } else {
            resizeOptions.fit = "fill";
        }

        await image.resize(width, height, resizeOptions).toFile(outputPath);

        const outputMetadata = await sharp(outputPath).metadata();

        let mimeType = "image/jpeg";
        if (ext === ".png") mimeType = "image/png";
        else if (ext === ".webp") mimeType = "image/webp";

        return {
            fileName,
            downloadUrl: downloadUrl(fileName),
            mimeType,
            originalWidth,
            originalHeight,
            resizedWidth: outputMetadata.width || 0,
            resizedHeight: outputMetadata.height || 0
        };
    } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError("Image resizing failed. The file may be corrupted.", 400);
    }
};

interface BatchImageCompressionResult {
    fileName: string;
    downloadUrl: string;
    mimeType: string;
    summary: {
        totalFiles: number;
        originalTotalSize: number;
        compressedTotalSize: number;
        savedPercentage: number;
    };
}

export const compressBatchImages = async (
    files: Express.Multer.File[],
    quality: number,
    downloadUrl: (fileName: string) => string
): Promise<BatchImageCompressionResult> => {
    sharp.cache(false);
    if (!files || files.length === 0) {
        throw new AppError("Please upload at least one image file.", 400);
    }

    if (files.length > 20) {
        throw new AppError("Maximum 20 images allowed.", 400);
    }

    const tempDirName = `batch-compress-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const tempDir = path.join(path.dirname(files[0].path), tempDirName);

    try {
        await fs.ensureDir(tempDir);

        const validExtensions = [".jpg", ".jpeg", ".png", ".webp"];
        let originalTotalSize = 0;
        let compressedTotalSize = 0;

        for (const file of files) {
            const ext = path.extname(file.originalname).toLowerCase();
            if (!validExtensions.includes(ext)) {
                throw new AppError(`Invalid file format: ${file.originalname}. Only JPG, JPEG, PNG, and WebP are allowed.`, 400);
            }

            const originalSize = (await fs.stat(file.path)).size;
            originalTotalSize += originalSize;

            const baseName = path.basename(file.originalname, ext);
            let uniqueName = file.originalname;
            let counter = 1;
            while (await fs.pathExists(path.join(tempDir, uniqueName))) {
                uniqueName = `${baseName}_${counter}${ext}`;
                counter++;
            }
            const compressedPath = path.join(tempDir, uniqueName);

            try {
                let transformer = sharp(file.path);
                if (ext === ".png") {
                    transformer = transformer.png({ quality: Math.round(quality), compressionLevel: 9 });
                } else if (ext === ".webp") {
                    transformer = transformer.webp({ quality });
                } else {
                    transformer = transformer.jpeg({ quality });
                }
                await transformer.toFile(compressedPath);
            } catch (err) {
                throw new AppError(`Failed to compress image "${file.originalname}". The file may be corrupted.`, 400);
            }

            const compressedSize = (await fs.stat(compressedPath)).size;
            compressedTotalSize += compressedSize;
        }

        const zipFileName = generateUniqueFileName(".zip", "batch-compressed");
        const zipOutputPath = getOutputFilePath(zipFileName);

        const outputStream = fs.createWriteStream(zipOutputPath);
        let archive;
        if ((archiver as any).ZipArchive) {
            archive = new (archiver as any).ZipArchive({ zlib: { level: 9 } });
        } else {
            archive = (archiver as any)("zip", { zlib: { level: 9 } });
        }

        const archivePromise = new Promise<void>((resolve, reject) => {
            outputStream.on("close", resolve);
            archive.on("error", reject);
        });

        archive.pipe(outputStream);

        const tempFiles = await fs.readdir(tempDir);
        for (const tempFile of tempFiles) {
            const tempFilePath = path.join(tempDir, tempFile);
            archive.file(tempFilePath, { name: tempFile });
        }

        await archive.finalize();
        await archivePromise;

        const savedBytes = Math.max(0, originalTotalSize - compressedTotalSize);
        const savedPercentage = originalTotalSize > 0
            ? Math.round((savedBytes / originalTotalSize) * 100)
            : 0;

        return {
            fileName: zipFileName,
            downloadUrl: downloadUrl(zipFileName),
            mimeType: "application/zip",
            summary: {
                totalFiles: files.length,
                originalTotalSize,
                compressedTotalSize,
                savedPercentage
            }
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError(`Batch compression failed. ${(error as Error).message || error}`, 400);
    } finally {
        await fs.remove(tempDir).catch(() => { });
        if (files && files.length > 0) {
            for (const file of files) {
                await fs.remove(file.path).catch(() => { });
            }
        }
    }
};

export const convertSvg = async (
    inputPath: string,
    outputFormat: "png" | "jpg" | "webp",
    downloadUrl: (fileName: string) => string,
    options?: {
        width?: number;
        height?: number;
        backgroundColor?: string;
        quality?: number;
    }
): Promise<ImageConversionResult & { width?: number; height?: number; outputFormat: string }> => {
    try {
        const extension = `.${outputFormat}`;
        const fileName = generateUniqueFileName(extension);
        const outputPath = getOutputFilePath(fileName);

        let image = sharp(inputPath);

        if (options?.width || options?.height) {
            image = image.resize({
                width: options.width,
                height: options.height,
                fit: 'contain',
                background: { r: 0, g: 0, b: 0, alpha: 0 }
            });
        }

        const bg = options?.backgroundColor;

        if (outputFormat === "jpg") {
            const flattenBg = bg || "white";
            image = image.flatten({ background: flattenBg }).jpeg({ quality: options?.quality || 90 });
        } else if (outputFormat === "webp") {
            if (bg) {
                image = image.flatten({ background: bg });
            }
            image = image.webp({ quality: options?.quality || 90 });
        } else if (outputFormat === "png") {
            if (bg) {
                image = image.flatten({ background: bg });
            }
            image = image.png();
        }

        const info = await image.toFile(outputPath);

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            mimeType: `image/${outputFormat === 'jpg' ? 'jpeg' : outputFormat}`,
            outputFormat,
            width: info.width,
            height: info.height
        };
    } catch (error) {
        console.log(error);
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError("SVG conversion failed. Please try another SVG file.", 400);
    }
};

export const convertAnyImage = async (
    inputPath: string,
    outputFormat: "png" | "jpg" | "webp",
    downloadUrl: (fileName: string) => string,
    options?: {
        width?: number;
        height?: number;
        maintainAspectRatio?: boolean;
        backgroundColor?: string;
        quality?: number;
    }
): Promise<ImageConversionResult & { width?: number; height?: number; outputFormat: string; originalSize: number; convertedSize: number; inputFormat: string }> => {
    try {
        const originalSize = (await fs.stat(inputPath)).size;
        const extension = `.${outputFormat}`;
        const fileName = generateUniqueFileName(extension);
        const outputPath = getOutputFilePath(fileName);

        let image = sharp(inputPath);
        const metadata = await image.metadata();
        const inputFormat = metadata.format || "unknown";

        if (options?.width || options?.height) {
            const resizeOptions: sharp.ResizeOptions = {
                width: options.width,
                height: options.height,
            };

            if (options.maintainAspectRatio !== false) {
                resizeOptions.fit = "inside";
                resizeOptions.withoutEnlargement = false;
            } else {
                resizeOptions.fit = "fill"; // Ignore aspect ratio
            }

            image = image.resize(resizeOptions);
        }

        const bg = options?.backgroundColor;

        if (outputFormat === "jpg") {
            const flattenBg = (bg && bg !== "transparent") ? bg : "white";
            image = image.flatten({ background: flattenBg }).jpeg({ quality: options?.quality || 90 });
        } else if (outputFormat === "webp") {
            if (bg && bg !== "transparent") {
                image = image.flatten({ background: bg });
            }
            image = image.webp({ quality: options?.quality || 90 });
        } else if (outputFormat === "png") {
            if (bg && bg !== "transparent") {
                image = image.flatten({ background: bg });
            }
            image = image.png();
        }

        const info = await image.toFile(outputPath);
        const convertedSize = info.size;

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            mimeType: `image/${outputFormat === 'jpg' ? 'jpeg' : outputFormat}`,
            outputFormat,
            width: info.width,
            height: info.height,
            originalSize,
            convertedSize,
            inputFormat
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError("Image conversion failed. Please try another image.", 400);
    }
};
