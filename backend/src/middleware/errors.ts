import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

interface ErrorDetails {
  status?: unknown;
  code?: unknown;
  message?: unknown;
  field?: unknown;
  fields?: unknown;
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function readFields(value: unknown): Record<string, string> | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }

  const fields = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string',
  );

  return fields.length > 0 ? Object.fromEntries(fields) : undefined;
}

function readZodFields(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};

  for (const issue of error.issues) {
    const field = issue.path.join('.');

    if (field && !fields[field]) {
      fields[field] = issue.message;
    }
  }

  return fields;
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof ZodError) {
    const fields = readZodFields(error);

    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Проверьте правильность заполнения полей',
        ...(Object.keys(fields).length > 0 ? { fields } : {}),
      },
    });
    return;
  }

  const details = (typeof error === 'object' && error !== null ? error : {}) as ErrorDetails;
  const status =
    typeof details.status === 'number' && details.status >= 400 && details.status <= 599
      ? details.status
      : 500;
  const rawCode = readString(details.code);
  const code =
    status === 500
      ? 'INTERNAL_ERROR'
      : (rawCode ?? (status === 400 ? 'VALIDATION_ERROR' : 'INTERNAL_ERROR')).toUpperCase();
  const message =
    status === 500
      ? 'Внутренняя ошибка сервера'
      : (readString(details.message) ??
        (status === 400 ? 'Некорректный запрос.' : 'Не удалось выполнить запрос.'));
  const field = readString(details.field);
  const fields = readFields(details.fields);

  res.status(status).json({
    error: {
      code,
      message,
      ...(field ? { field } : {}),
      ...(fields ? { fields } : {}),
    },
  });

  if (status === 500) {
    console.error(error);
  }
};
