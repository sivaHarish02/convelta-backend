import { NextFunction, Request, Response } from "express";
import fs from "fs-extra";
import path from "path";
import { AppError } from "../middlewares/error.middleware";
import {
    convertCsvToJson,
    convertExcelToJson,
    convertJsonToExcel,
    formatJsonText,
    convertJsonToCsv,
    convertCsvToExcel,
    convertExcelToCsv,
    convertXmlToJson,
    cleanWhatsAppContacts,
    convertBase64,
    convertJsonToSql
} from "../services/dataConverter.service";
import {
    convertJpgToPng,
    convertPngToJpg,
    convertPngToWebp,
    convertWebpToPng,
    convertJpgToWebp,
    compressImage,
    resizeImage,
    compressBatchImages,
    convertSvg,
    convertAnyImage
} from "../services/imageConverter.service";
import { convertImageToPdf, convertTextToPdf, convertMultipleImagesToPdf, convertPdfToJpg } from "../services/documentConverter.service";
import { convertJsonToDart } from "../services/developerConverter.service";
import { deleteFileIfExists } from "../utils/cleanup";
import { getDownloadUrl, validateFile } from "../utils/fileHelpers";
import { sendSuccess } from "../utils/response";

export const jsonToExcel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        let jsonText = "";

        if (req.file) {
            const file = validateFile(req.file, [".json"]);
            jsonText = await fs.readFile(file.path, "utf8");
        } else {
            jsonText = typeof req.body?.jsonText === "string" ? req.body.jsonText : "";
        }

        if (!jsonText.trim()) {
            throw new AppError("Provide JSON text in jsonText field or upload a .json file.", 400);
        }

        const result = await convertJsonToExcel(jsonText, getDownloadUrl);
        sendSuccess(res, "File converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.preview,
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const excelToJson = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".xlsx", ".xls"]);
        const result = await convertExcelToJson(file.path, getDownloadUrl);
        sendSuccess(res, "File converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.preview,
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const csvToJson = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".csv"]);
        const result = await convertCsvToJson(file.path, getDownloadUrl);
        sendSuccess(res, "File converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.preview,
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const jsonFormatter = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const jsonText = typeof req.body?.jsonText === "string" ? req.body.jsonText : "";

        if (!jsonText.trim()) {
            throw new AppError("jsonText is required.", 400);
        }

        const result = await formatJsonText(jsonText, getDownloadUrl);

        sendSuccess(res, "File converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.formattedJson.length > 500 ? result.formattedJson.slice(0, 500) + "\n\n...[content truncated for preview, download file to see full text]" : result.formattedJson,
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    }
};

export const jpgToPng = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".jpg", ".jpeg"]);
        const result = await convertJpgToPng(file.path, getDownloadUrl);
        sendSuccess(res, "Image converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const pngToJpg = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".png"]);
        const result = await convertPngToJpg(file.path, getDownloadUrl);
        sendSuccess(res, "Image converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const webpToPng = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".webp"]);
        const result = await convertWebpToPng(file.path, getDownloadUrl);
        sendSuccess(res, "Image converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const jpgToWebp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".jpg", ".jpeg"]);
        const quality = req.body?.quality !== undefined ? Number(req.body.quality) : 90;
        
        if (isNaN(quality) || quality < 10 || quality > 100) {
            throw new AppError("Quality must be a number between 10 and 100.", 400);
        }

        const result = await convertJpgToWebp(file.path, quality, getDownloadUrl);
        sendSuccess(res, "Image converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType,
            quality: quality
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const pngToWebp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".png"]);
        const result = await convertPngToWebp(file.path, getDownloadUrl);
        sendSuccess(res, "Image converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const imageToPdf = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".jpg", ".jpeg", ".png"]);
        const result = await convertImageToPdf(file.path, getDownloadUrl);

        sendSuccess(res, "Document converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const textToPdf = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const text = typeof req.body?.text === "string" ? req.body.text : "";
        const result = await convertTextToPdf(text, getDownloadUrl);

        sendSuccess(res, "Document converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    }
};

export const imageCompressor = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".jpg", ".jpeg", ".png", ".webp"]);

        const MAX_FILE_SIZE = 10 * 1024 * 1024;
        if (file.size > MAX_FILE_SIZE) {
            throw new AppError("File too large. Maximum allowed size is 10MB.", 400);
        }

        let quality = 75;
        if (req.body?.quality !== undefined && req.body?.quality !== "") {
            const parsedQuality = parseInt(req.body.quality, 10);
            if (!isNaN(parsedQuality) && parsedQuality >= 10 && parsedQuality <= 100) {
                quality = parsedQuality;
            } else {
                throw new AppError("Quality must be a number between 10 and 100.", 400);
            }
        }

        const result = await compressImage(file.path, quality, getDownloadUrl);

        sendSuccess(res, "Image compressed successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType,
            originalSize: result.originalSize,
            compressedSize: result.compressedSize,
            savedPercentage: result.savedPercentage
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const imageResizer = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".jpg", ".jpeg", ".png", ".webp"]);

        const MAX_FILE_SIZE = 10 * 1024 * 1024;
        if (file.size > MAX_FILE_SIZE) {
            throw new AppError("File too large. Maximum allowed size is 10MB.", 400);
        }

        let width: number | undefined;
        let height: number | undefined;

        if (req.body?.width !== undefined && req.body?.width !== "") {
            width = parseInt(req.body.width, 10);
            if (isNaN(width) || width <= 0) {
                throw new AppError("Width must be a positive number.", 400);
            }
        }

        if (req.body?.height !== undefined && req.body?.height !== "") {
            height = parseInt(req.body.height, 10);
            if (isNaN(height) || height <= 0) {
                throw new AppError("Height must be a positive number.", 400);
            }
        }

        if (width === undefined && height === undefined) {
            throw new AppError("At least width or height is required.", 400);
        }

        const maintainAspectRatio = req.body?.maintainAspectRatio !== undefined 
            ? (req.body.maintainAspectRatio === true || req.body.maintainAspectRatio === "true")
            : true;

        const result = await resizeImage(file.path, width, height, maintainAspectRatio, getDownloadUrl);

        sendSuccess(res, "Image resized successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType,
            originalWidth: result.originalWidth,
            originalHeight: result.originalHeight,
            resizedWidth: result.resizedWidth,
            resizedHeight: result.resizedHeight
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const imagesToPdf = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const files = req.files as Express.Multer.File[] | undefined;
    const uploadedPaths = files ? files.map(f => f.path) : [];

    try {
        if (!files || files.length === 0) {
            throw new AppError("Please upload at least one image.", 400);
        }

        if (files.length > 20) {
            throw new AppError("Maximum 20 images allowed.", 400);
        }

        const allowedExtensions = [".jpg", ".jpeg", ".png"];
        const MAX_FILE_SIZE = 10 * 1024 * 1024;

        for (const file of files) {
            const ext = path.extname(file.originalname).toLowerCase();
            if (!allowedExtensions.includes(ext)) {
                throw new AppError("Only JPG, JPEG, and PNG files are allowed.", 400);
            }
            if (file.size > MAX_FILE_SIZE) {
                throw new AppError("Each file size must be 10MB or smaller.", 400);
            }
        }

        const result = await convertMultipleImagesToPdf(uploadedPaths, getDownloadUrl);

        sendSuccess(res, "Images converted to PDF successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType,
            numberOfPages: result.numberOfPages
        });
    } catch (error) {
        next(error);
    } finally {
        for (const tempPath of uploadedPaths) {
            await deleteFileIfExists(tempPath);
        }
    }
};

export const pdfToJpg = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".pdf"]);

        const MAX_FILE_SIZE = 10 * 1024 * 1024;
        if (file.size > MAX_FILE_SIZE) {
            throw new AppError("File too large. Maximum allowed size is 10MB.", 400);
        }

        let quality = 90;
        if (req.body?.quality !== undefined && req.body?.quality !== "") {
            const parsedQuality = parseInt(req.body.quality, 10);
            if (!isNaN(parsedQuality) && parsedQuality >= 10 && parsedQuality <= 100) {
                quality = parsedQuality;
            } else {
                throw new AppError("Quality must be a number between 10 and 100.", 400);
            }
        }

        const result = await convertPdfToJpg(file.path, getDownloadUrl, quality);

        sendSuccess(res, "PDF converted to JPG successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType,
            pageCount: result.pageCount
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const jsonToCsv = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        let jsonText = "";

        if (req.file) {
            const file = validateFile(req.file, [".json"]);
            jsonText = await fs.readFile(file.path, "utf8");
        } else {
            jsonText = typeof req.body?.jsonText === "string" ? req.body.jsonText : "";
        }

        if (!jsonText.trim()) {
            throw new AppError("Provide JSON text in jsonText field or upload a .json file.", 400);
        }

        const result = await convertJsonToCsv(jsonText, getDownloadUrl);
        sendSuccess(res, "File converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.preview,
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const csvToExcel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".csv"]);
        const result = await convertCsvToExcel(file.path, getDownloadUrl);
        sendSuccess(res, "File converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.preview,
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const excelToCsv = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".xlsx", ".xls"]);
        const result = await convertExcelToCsv(file.path, getDownloadUrl);
        sendSuccess(res, "File converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.preview,
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const xmlToJson = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        let xmlText = "";

        if (req.file) {
            const file = validateFile(req.file, [".xml"]);
            xmlText = await fs.readFile(file.path, "utf8");
        } else {
            xmlText = typeof req.body?.xmlText === "string" ? req.body.xmlText : "";
        }

        if (!xmlText.trim()) {
            throw new AppError("Provide XML text in xmlText field or upload an .xml file.", 400);
        }

        const result = await convertXmlToJson(xmlText, getDownloadUrl);
        sendSuccess(res, "File converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.preview,
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const whatsappContactCleaner = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        const file = validateFile(req.file, [".xlsx", ".xls", ".csv"]);

        const MAX_FILE_SIZE = 10 * 1024 * 1024;
        if (file.size > MAX_FILE_SIZE) {
            throw new AppError("File too large. Maximum allowed size is 10MB.", 400);
        }

        const mobileColumn = typeof req.body?.mobileColumn === "string" ? req.body.mobileColumn : undefined;
        const countryCode = (req.body?.countryCode || req.body?.defaultCountryCode || "91").toString().trim();
        
        const removeDuplicates = req.body?.removeDuplicates !== undefined
            ? (req.body.removeDuplicates === true || req.body.removeDuplicates === "true")
            : true;

        const result = await cleanWhatsAppContacts(
            file.path,
            mobileColumn,
            countryCode,
            removeDuplicates,
            getDownloadUrl
        );

        sendSuccess(res, "Contacts cleaned successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.preview,
            mimeType: result.mimeType,
            summary: result.summary
        });
    } catch (error) {
        next(error);
    } finally {
        await deleteFileIfExists(uploadedPath);
    }
};

export const base64EncodeDecode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const text = typeof req.body?.text === "string" ? req.body.text : "";
        const mode = (req.body?.mode || req.body?.action || "encode").toString().trim().toLowerCase();

        if (!text.trim()) {
            throw new AppError("Text input is required.", 400);
        }

        const result = await convertBase64(text, mode, getDownloadUrl);

        sendSuccess(res, "Conversion successful", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.preview,
            mimeType: result.mimeType
        });
    } catch (error) {
        next(error);
    }
};

export const batchImageCompressor = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedFiles = req.files as Express.Multer.File[];

    try {
        if (!uploadedFiles || uploadedFiles.length === 0) {
            throw new AppError("No files uploaded.", 400);
        }

        const quality = req.body?.quality !== undefined ? Number(req.body.quality) : 75;
        if (isNaN(quality) || quality < 10 || quality > 100) {
            throw new AppError("Quality must be a number between 10 and 100.", 400);
        }

        const result = await compressBatchImages(uploadedFiles, quality, getDownloadUrl);

        sendSuccess(res, "Batch image compression successful", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            mimeType: result.mimeType,
            summary: result.summary
        });
    } catch (error) {
        if (uploadedFiles && uploadedFiles.length > 0) {
            for (const file of uploadedFiles) {
                await deleteFileIfExists(file.path);
            }
        }
        next(error);
    }
};

export const svgConverter = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const file = req.file;

    try {
        if (!file) {
            throw new AppError("Please upload an SVG file.", 400);
        }

        const allowedFormats = ["png", "jpg", "webp"];
        const outputFormat = req.body?.outputFormat;

        if (!allowedFormats.includes(outputFormat)) {
            throw new AppError("Invalid output format. Please choose PNG, JPG, or WEBP.", 400);
        }

        const width = req.body?.width ? Number(req.body.width) : undefined;
        const height = req.body?.height ? Number(req.body.height) : undefined;
        const backgroundColor = req.body?.backgroundColor;
        const quality = req.body?.quality !== undefined ? Number(req.body.quality) : 90;

        const result = await convertSvg(
            file.path,
            outputFormat as "png" | "jpg" | "webp",
            getDownloadUrl,
            { width, height, backgroundColor, quality }
        );

        sendSuccess(res, "SVG converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType,
            outputFormat: result.outputFormat,
            width: result.width,
            height: result.height
        });
    } catch (error) {
        next(error);
    } finally {
        if (file) {
            await deleteFileIfExists(file.path);
        }
    }
};

export const anyImageConverter = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const file = req.file;

    try {
        if (!file) {
            throw new AppError("Please upload a valid image file.", 400);
        }

        const allowedFormats = ["png", "jpg", "webp"];
        const outputFormat = req.body?.outputFormat;

        if (!allowedFormats.includes(outputFormat)) {
            throw new AppError("Invalid output format. Please choose PNG, JPG, or WEBP.", 400);
        }

        const width = req.body?.width ? Number(req.body.width) : undefined;
        const height = req.body?.height ? Number(req.body.height) : undefined;
        const backgroundColor = req.body?.backgroundColor;
        const quality = req.body?.quality !== undefined ? Number(req.body.quality) : 90;
        const maintainAspectRatio = req.body?.maintainAspectRatio !== undefined ? String(req.body.maintainAspectRatio) === "true" : true;

        if (width !== undefined && (isNaN(width) || width <= 0)) {
            throw new AppError("Width must be a positive number.", 400);
        }
        if (height !== undefined && (isNaN(height) || height <= 0)) {
            throw new AppError("Height must be a positive number.", 400);
        }
        if (isNaN(quality) || quality < 10 || quality > 100) {
            throw new AppError("Quality must be between 10 and 100.", 400);
        }

        const result = await convertAnyImage(
            file.path,
            outputFormat as "png" | "jpg" | "webp",
            getDownloadUrl,
            { width, height, maintainAspectRatio, backgroundColor, quality }
        );

        sendSuccess(res, "Image converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: [],
            mimeType: result.mimeType,
            inputFormat: result.inputFormat,
            outputFormat: result.outputFormat,
            originalSize: result.originalSize,
            convertedSize: result.convertedSize,
            width: result.width,
            height: result.height
        });
    } catch (error) {
        next(error);
    } finally {
        if (file) {
            await deleteFileIfExists(file.path);
        }
    }
};

export const jsonToDartModel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const text = typeof req.body?.jsonText === "string" ? req.body.jsonText : (typeof req.body?.text === "string" ? req.body.text : "");
        const className = typeof req.body?.className === "string" ? req.body.className : "AutogeneratedModel";
        const serializers = req.body?.serializers === "true" || req.body?.serializers === true;

        if (!text.trim()) {
            throw new AppError("Provide JSON text to convert.", 400);
        }

        const result = await convertJsonToDart(text, className, serializers, getDownloadUrl);

        sendSuccess(res, "JSON to Dart Model converted successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.resultText,
            mimeType: "text/plain",
        });
    } catch (error: any) {
        if (error.message.includes("Invalid JSON format")) {
            next(new AppError(error.message, 400));
        } else {
            next(error);
        }
    }
};

export const jsonToSql = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const uploadedPath = req.file?.path;

    try {
        let jsonText = "";

        if (req.file) {
            const file = validateFile(req.file, [".json"]);
            jsonText = await fs.readFile(file.path, "utf8");
        } else {
            jsonText = typeof req.body?.jsonText === "string" ? req.body.jsonText : "";
        }

        if (!jsonText.trim()) {
            throw new AppError("Provide JSON text in jsonText field or upload a .json file.", 400);
        }

        const tableName = typeof req.body?.tableName === "string" ? req.body.tableName.trim() : "";
        if (!tableName) {
            throw new AppError("Table name is required.", 400);
        }
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
            throw new AppError("Table name can contain only letters, numbers, and underscore, and cannot start with a number.", 400);
        }

        const sqlType = typeof req.body?.sqlType === "string" ? req.body.sqlType : "MySQL";
        const insertMode = typeof req.body?.insertMode === "string" ? req.body.insertMode : "Bulk INSERT";
        const includeCreateTable = req.body?.includeCreateTable === "true" || req.body?.includeCreateTable === true;
        const quoteColumns = req.body?.quoteColumns !== "false" && req.body?.quoteColumns !== false;

        const result = await convertJsonToSql(
            jsonText,
            tableName,
            sqlType,
            insertMode,
            includeCreateTable,
            quoteColumns,
            getDownloadUrl
        );

        sendSuccess(res, "JSON converted to SQL successfully", {
            fileName: result.fileName,
            downloadUrl: result.downloadUrl,
            preview: result.preview,
            mimeType: result.mimeType,
            sqlText: result.sqlText,
            rowCount: result.rowCount,
            columnCount: result.columnCount
        });

    } catch (error: any) {
        if (error.message.includes("Invalid JSON format")) {
            next(new AppError(error.message, 400));
        } else {
            next(error);
        }
    } finally {
        if (uploadedPath) {
            await deleteFileIfExists(uploadedPath);
        }
    }
};
