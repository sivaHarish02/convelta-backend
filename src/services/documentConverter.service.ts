import fs from "fs-extra";
import path from "path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import archiver = require("archiver");
import sharp from "sharp";
import { AppError } from "../middlewares/error.middleware";
import { generateUniqueFileName, getOutputFilePath } from "../utils/fileHelpers";

interface DocumentToPdfResult {
    fileName: string;
    outputPath: string;
    downloadUrl: string;
    mimeType: string;
}

const wrapText = (text: string, maxWidth: number, fontSize: number, measure: (value: string) => number): string[] => {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let currentLine = "";

    for (const word of words) {
        const nextLine = currentLine ? `${currentLine} ${word}` : word;

        if (measure(nextLine) <= maxWidth) {
            currentLine = nextLine;
        } else {
            if (currentLine) {
                lines.push(currentLine);
            }
            currentLine = word;
        }
    }

    if (currentLine) {
        lines.push(currentLine);
    }

    // Respect explicit line breaks from the user input.
    if (text.includes("\n")) {
        const merged: string[] = [];
        for (const paragraph of text.split("\n")) {
            const paragraphLines = wrapText(paragraph, maxWidth, fontSize, measure);
            if (paragraphLines.length === 0) {
                merged.push("");
            } else {
                merged.push(...paragraphLines);
            }
        }
        return merged;
    }

    return lines;
};

export const convertImageToPdf = async (
    inputPath: string,
    downloadUrl: (fileName: string) => string
): Promise<DocumentToPdfResult> => {
    try {
        const extension = path.extname(inputPath).toLowerCase();
        if (![".jpg", ".jpeg", ".png"].includes(extension)) {
            throw new AppError("Unsupported image type. Please upload JPG, JPEG, or PNG.", 400);
        }

        const imageBytes = await fs.readFile(inputPath);
        const pdfDoc = await PDFDocument.create();
        const embeddedImage = extension === ".png"
            ? await pdfDoc.embedPng(imageBytes)
            : await pdfDoc.embedJpg(imageBytes);

        const pageWidth = 595.28;
        const pageHeight = 841.89;
        const margin = 36;
        const maxWidth = pageWidth - margin * 2;
        const maxHeight = pageHeight - margin * 2;
        const widthScale = maxWidth / embeddedImage.width;
        const heightScale = maxHeight / embeddedImage.height;
        const scale = Math.min(widthScale, heightScale, 1);

        const drawWidth = embeddedImage.width * scale;
        const drawHeight = embeddedImage.height * scale;
        const offsetX = (pageWidth - drawWidth) / 2;
        const offsetY = (pageHeight - drawHeight) / 2;

        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        page.drawImage(embeddedImage, {
            x: offsetX,
            y: offsetY,
            width: drawWidth,
            height: drawHeight
        });

        const fileName = generateUniqueFileName(".pdf");
        const outputPath = getOutputFilePath(fileName);
        const pdfBytes = await pdfDoc.save();

        await fs.writeFile(outputPath, pdfBytes);

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            mimeType: "application/pdf"
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError("Failed to convert image to PDF. The image may be corrupted.", 400);
    }
};

export const convertTextToPdf = async (
    rawText: string,
    downloadUrl: (fileName: string) => string
): Promise<DocumentToPdfResult> => {
    const text = rawText?.trim();

    if (!text) {
        throw new AppError("Text input is required.", 400);
    }

    try {
        const pdfDoc = await PDFDocument.create();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

        const fontSize = 12;
        const pageWidth = 595;
        const pageHeight = 842;
        const margin = 50;
        const lineHeight = 18;

        const lines = wrapText(text, pageWidth - margin * 2, fontSize, (value) =>
            font.widthOfTextAtSize(value, fontSize)
        );

        let page = pdfDoc.addPage([pageWidth, pageHeight]);
        let cursorY = pageHeight - margin;

        for (const line of lines) {
            if (cursorY <= margin) {
                page = pdfDoc.addPage([pageWidth, pageHeight]);
                cursorY = pageHeight - margin;
            }

            page.drawText(line || " ", {
                x: margin,
                y: cursorY,
                size: fontSize,
                font,
                color: rgb(0, 0, 0)
            });

            cursorY -= lineHeight;
        }

        const fileName = generateUniqueFileName(".pdf");
        const outputPath = getOutputFilePath(fileName);
        const pdfBytes = await pdfDoc.save();

        await fs.writeFile(outputPath, pdfBytes);

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            mimeType: "application/pdf"
        };
    } catch {
        throw new AppError("Failed to generate PDF from text.", 400);
    }
};

interface MultipleImagesToPdfResult {
    fileName: string;
    downloadUrl: string;
    mimeType: string;
    numberOfPages: number;
}

export const convertMultipleImagesToPdf = async (
    imagePaths: string[],
    downloadUrl: (fileName: string) => string
): Promise<MultipleImagesToPdfResult> => {
    try {
        const pdfDoc = await PDFDocument.create();

        for (const inputPath of imagePaths) {
            const extension = path.extname(inputPath).toLowerCase();
            if (![".jpg", ".jpeg", ".png"].includes(extension)) {
                throw new AppError("Unsupported image type. Please upload JPG, JPEG, or PNG.", 400);
            }

            const imageBytes = await fs.readFile(inputPath);
            const embeddedImage = extension === ".png"
                ? await pdfDoc.embedPng(imageBytes)
                : await pdfDoc.embedJpg(imageBytes);

            const pageWidth = 595.28;
            const pageHeight = 841.89;
            const margin = 36;
            const maxWidth = pageWidth - margin * 2;
            const maxHeight = pageHeight - margin * 2;
            const widthScale = maxWidth / embeddedImage.width;
            const heightScale = maxHeight / embeddedImage.height;
            const scale = Math.min(widthScale, heightScale, 1);

            const drawWidth = embeddedImage.width * scale;
            const drawHeight = embeddedImage.height * scale;
            const offsetX = (pageWidth - drawWidth) / 2;
            const offsetY = (pageHeight - drawHeight) / 2;

            const page = pdfDoc.addPage([pageWidth, pageHeight]);
            page.drawImage(embeddedImage, {
                x: offsetX,
                y: offsetY,
                width: drawWidth,
                height: drawHeight
            });
        }

        const fileName = generateUniqueFileName(".pdf", "images-to-pdf");
        const outputPath = getOutputFilePath(fileName);
        const pdfBytes = await pdfDoc.save();

        await fs.writeFile(outputPath, pdfBytes);

        return {
            fileName,
            downloadUrl: downloadUrl(fileName),
            mimeType: "application/pdf",
            numberOfPages: pdfDoc.getPageCount()
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError("Failed to convert images to PDF. Some files may be corrupted.", 400);
    }
};

interface PdfToJpgResult {
    fileName: string;
    downloadUrl: string;
    mimeType: string;
    pageCount: number;
}

export const convertPdfToJpg = async (
    inputPath: string,
    downloadUrl: (fileName: string) => string,
    quality = 90
): Promise<PdfToJpgResult> => {
    const tempDirName = `pdf-pages-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const tempDir = path.join(path.dirname(inputPath), tempDirName);
    
    try {
        await fs.ensureDir(tempDir);

        const { pdf } = await (Function('return import("pdf-to-img")')() as Promise<any>);
        
        const document = await pdf(inputPath, { scale: 2.0 });

        const pageFiles: string[] = [];
        let pageCount = 0;

        for await (const pageBuffer of document) {
            pageCount++;
            const jpegFileName = `page-${pageCount}.jpg`;
            const jpegPath = path.join(tempDir, jpegFileName);

            await sharp(pageBuffer)
                .jpeg({ quality })
                .toFile(jpegPath);

            pageFiles.push(jpegFileName);
        }

        if (pageCount === 0) {
            throw new AppError("No pages found in the PDF file.", 400);
        }

        const zipFileName = generateUniqueFileName(".zip", "pdf-to-jpg");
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

        for (const fileName of pageFiles) {
            const filePath = path.join(tempDir, fileName);
            archive.file(filePath, { name: fileName });
        }

        await archive.finalize();
        await archivePromise;

        return {
            fileName: zipFileName,
            downloadUrl: downloadUrl(zipFileName),
            mimeType: "application/zip",
            pageCount
        };
    } catch (error) {
        console.error("PDF Conversion Error:", error);
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError(`PDF conversion failed. ${(error as Error).message || error}`, 400);
    } finally {
        await fs.remove(tempDir);
    }
};
