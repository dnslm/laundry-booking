import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

export interface ApiError extends Error {
  status?: number;
  code?: string;
  fields?: Record<string, string>;
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};

    for (const issue of error.issues) {
      const field = issue.path.join('.');
      if (field && !fields[field]) {
        fields[field] = issue.message;
      }
    }

    res.status(400).json({
      message: 'Проверьте правильность заполнения полей',
      code: 'validation_error',
      fields,
    });
    return;
  }

  const apiError = error as ApiError;

  const status = typeof apiError.status === 'number' ? apiError.status : 500;

  res.status(status).json({
    message: status === 500 ? 'Внутренняя ошибка сервера' : apiError.message,
    code: apiError.code ?? 'internal_error',
    ...(apiError.fields ? { fields: apiError.fields } : {}),
  });

  if (status === 500) {
    console.error(error);
  }
};
