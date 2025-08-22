import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  code?: string;
}

export class CustomError extends Error implements AppError {
  statusCode: number;
  isOperational: boolean;
  code?: string;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.name = this.constructor.name;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends CustomError {
  constructor(message: string) {
    super(message, 400);
    this.code = 'VALIDATION_ERROR';
  }
}

export class FileProcessingError extends CustomError {
  constructor(message: string) {
    super(message, 422);
    this.code = 'FILE_PROCESSING_ERROR';
  }
}

export class ExcelFormatError extends CustomError {
  constructor(message: string) {
    super(message, 400);
    this.code = 'EXCEL_FORMAT_ERROR';
  }
}

export class FileUploadError extends CustomError {
  constructor(message: string) {
    super(message, 400);
    this.code = 'FILE_UPLOAD_ERROR';
  }
}

export const handleAsync = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

export const createErrorResponse = (error: AppError | Error) => {
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  if (error instanceof CustomError) {
    return {
      success: false,
      error: {
        code: error.code || 'UNKNOWN_ERROR',
        message: error.message,
        statusCode: error.statusCode,
        ...(isDevelopment && { stack: error.stack })
      }
    };
  }

  return {
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: isDevelopment ? error.message : 'Internal server error occurred',
      statusCode: 500,
      ...(isDevelopment && { stack: error.stack })
    }
  };
};

export const logError = (error: Error, req?: Request) => {
  const timestamp = new Date().toISOString();
  const requestInfo = req ? `${req.method} ${req.path}` : 'Unknown request';
  
  console.error(`[${timestamp}] Error in ${requestInfo}:`);
  console.error(`Message: ${error.message}`);
  console.error(`Stack: ${error.stack}`);
  
  if (req) {
    console.error(`Request body: ${JSON.stringify(req.body, null, 2)}`);
    console.error(`Request params: ${JSON.stringify(req.params, null, 2)}`);
    console.error(`Request query: ${JSON.stringify(req.query, null, 2)}`);
  }
};