export interface ApiErrorOptions {
  field?: string;
  fields?: Record<string, string>;
}

/**
 * An expected failure that maps to the API error contract:
 * { error: { code, message, field?, fields? } }.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly field?: string;
  readonly fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, options: ApiErrorOptions = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.field = options.field;
    this.fields = options.fields;
  }
}
