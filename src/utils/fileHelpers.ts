import path from "path";
import fs from "fs-extra";
import { Express } from "express";
import { AppError } from "../middlewares/error.middleware";

export const PROJECT_ROOT = path.resolve(__dirname, "../../");
export const UPLOADS_DIR = path.join(PROJECT_ROOT, "uploads");
export const OUTPUTS_DIR = path.join(PROJECT_ROOT, "outputs");

export const ensureWorkingDirectories = async (): Promise<void> => {
    await fs.ensureDir(UPLOADS_DIR);
    await fs.ensureDir(OUTPUTS_DIR);
};

export const generateUniqueFileName = (extension: string, prefix = "converted"): string => {
    const normalizedExtension = extension.startsWith(".") ? extension : `.${extension}`;
    const timestamp = Date.now();
    const randomPart = Math.random().toString(36).slice(2, 8);
    return `${prefix}-${timestamp}-${randomPart}${normalizedExtension}`;
};

export const getOutputFilePath = (fileName: string): string => {
    return path.join(OUTPUTS_DIR, fileName);
};

export const getTempUploadFileName = (originalName: string): string => {
    const extension = path.extname(originalName);
    return generateUniqueFileName(extension, "upload");
};

export const getDownloadUrl = (fileName: string): string => {
    const baseUrl = process.env.SERVER_URL || process.env.BASE_URL || "http://localhost:5000";
    return `${baseUrl}/downloads/${encodeURIComponent(fileName)}`;
};

export const getFileExtension = (fileName: string): string => {
    return path.extname(fileName).toLowerCase();
};

export const assertAllowedExtension = (fileName: string, allowedExtensions: string[]): void => {
    const extension = getFileExtension(fileName);

    if (!allowedExtensions.includes(extension)) {
        throw new Error(`Unsupported file type. Allowed: ${allowedExtensions.join(", ")}`);
    }
};

const extensionGroupLabel = (allowedExtensions: string[]): string => {
    const key = allowedExtensions.join(",").toLowerCase();

    const labels: Record<string, string> = {
        ".json": "JSON files",
        ".xlsx,.xls": "Excel files",
        ".csv": "CSV files",
        ".jpg,.jpeg": "JPG/JPEG files",
        ".png": "PNG files",
        ".webp": "WEBP files",
        ".jpg,.jpeg,.png": "JPG/JPEG/PNG files"
    };

    return labels[key] || "supported files";
};

export const validateFile = (
    file: Express.Multer.File | undefined,
    allowedExtensions: string[]
): Express.Multer.File => {
    if (!file) {
        throw new AppError("Please upload a file.", 400);
    }

    if (!file.size || file.size <= 0) {
        throw new AppError("Empty file is not allowed.", 400);
    }

    const extension = getFileExtension(file.originalname);
    const normalizedAllowedExtensions = allowedExtensions.map((item) => item.toLowerCase());

    if (!normalizedAllowedExtensions.includes(extension)) {
        const label = extensionGroupLabel(normalizedAllowedExtensions);
        throw new AppError(
            `Please upload only ${label}: ${normalizedAllowedExtensions.join(" or ")}`,
            400
        );
    }

    return file;
};
