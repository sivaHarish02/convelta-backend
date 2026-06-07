import { Response } from "express";

export interface ApiSuccessResponse<T> {
    success: true;
    message: string;
    data: T;
}

export interface ApiErrorResponse {
    success: false;
    message: string;
    error?: string;
}

export const sendSuccess = <T>(
    res: Response,
    message: string,
    data: T,
    statusCode = 200
): Response<ApiSuccessResponse<T>> => {
    return res.status(statusCode).json({
        success: true,
        message,
        data
    });
};

export const sendError = (
    res: Response,
    message: string,
    statusCode = 400,
    technicalError?: string
): Response<ApiErrorResponse> => {
    return res.status(statusCode).json({
        success: false,
        message,
        ...(technicalError ? { error: technicalError } : {})
    });
};
