import { Request, Response, NextFunction } from 'express';
import { AppError, createErrorResponse, logError } from '../utils/errorHandler';

export const errorHandler = (
  error: AppError | Error,
  req: Request,
  res: Response,
  next: NextFunction
): Response => {
  logError(error, req);

  const errorResponse = createErrorResponse(error);
  const statusCode = 'statusCode' in error ? error.statusCode : 500;

  return res.status(statusCode).json(errorResponse);
};

export const notFoundHandler = (req: Request, res: Response, next: NextFunction): Response => {
  return res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
      statusCode: 404
    }
  });
};

export const validateContentType = (expectedType: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.is(expectedType)) {
      return next(new Error(`Content-Type must be ${expectedType}`));
    }
    next();
  };
};