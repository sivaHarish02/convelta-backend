import { NextFunction, Request, Response } from "express";
import multer from "multer";
import { sendError } from "../utils/response";

export class AppError extends Error {
    public readonly statusCode: number;

    constructor(message: string, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
    }
}

export const notFoundHandler = (_req: Request, res: Response): Response => {
    return sendError(res, "Route not found", 404);
};

export const errorHandler = (
    error: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
): Response => {
    const isDevelopment = process.env.NODE_ENV !== "production";

    if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
            return sendError(
                res,
                "File too large. Maximum allowed size is 10MB.",
                400,
                isDevelopment ? error.message : undefined
            );
        }

        return sendError(res, "File upload failed.", 400, isDevelopment ? error.message : undefined);
    }

    if (error instanceof AppError) {
        return sendError(
            res,
            error.message,
            error.statusCode,
            isDevelopment ? error.stack || error.message : undefined
        );
    }

    if (error instanceof SyntaxError) {
        return sendError(
            res,
            "Invalid request payload.",
            400,
            isDevelopment ? error.message : undefined
        );
    }

    const technicalError = error instanceof Error ? error.stack || error.message : "Unknown error";

    return sendError(
        res,
        "Something went wrong while processing the request.",
        500,
        isDevelopment ? technicalError : undefined
    );
};
