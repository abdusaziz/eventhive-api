export interface FieldError {
  field: string;
  message: string;
}

export class AppError extends Error {
  public statusCode: number;
  public errors?:FieldError[] | undefined;

  constructor(statusCode: number, message: string, errors?:FieldError[]) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}
