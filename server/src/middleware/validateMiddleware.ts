import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { ApiError } from '../utils/apiError';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const flattened = parsed.error.flatten();
      const firstIssue = parsed.error.issues[0]?.message;
      next(
        new ApiError(
          400,
          firstIssue || 'Validation failed',
          flattened.fieldErrors
        )
      );
      return;
    }
    req.body = parsed.data;
    next();
  };
}
