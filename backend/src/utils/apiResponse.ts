
import { Response } from 'express';
export interface ApiSuccessResponse<T> {
    success: true;
    statusCode: number,
    message: string;
    data: T,
    meta?: Record<string, unknown> //paginación, totatles, etc
}

export interface ApiErrorResponse {
    success: false;
    statusCode: number;
    message: string;
    errors?: string[];
    details?: unknown;  // solo se envía en development
    stack?: string;      // solo se envía en development
}
/**
 * Respuesta de éxito estándar. Uso:
 *   sendSuccess(res, data);                          // 200, mensaje genérico
 *   sendSuccess(res, data, 'Pedido creado', 201);     // status y mensaje custom
 *   sendSuccess(res, list, 'OK', 200, { total: 42 }); // con metadata (ej. paginación)
 */
export function sendSuccess<T>(
    res: Response,
    data: T,
    message = 'OK',
    statusCode = 200,
    meta?: Record<string, unknown>
): void {
    const body: ApiSuccessResponse<T> = {
        success: true,
        statusCode,
        message,
        data,
        ...(meta ? { meta } : {}),
    };
    res.status(statusCode).json(body);
}
/**
 * Respuesta de error estándar.
 */

export function sendError(
    res: Response,
    message: string,
    statusCode = 500,
    options?: { errors?: string[]; details?: unknown; stack?: string }
): void {
    const isDev = process.env.NODE_ENV === 'development';

    const body: ApiErrorResponse = {
        success: false,
        statusCode,
        message,
        ...(options?.errors ? { errors: options.errors } : {}),
        ...(isDev && options?.details ? { details: options.details } : {}),
        ...(isDev && options?.stack ? { stack: options.stack } : {}),
    };
    res.status(statusCode).json(body);
}



