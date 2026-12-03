import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../types';
import { ApiError } from '../utils/apiError';

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication required.'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new ApiError(
          403,
          `Access denied. This action requires ${allowedRoles.join(' or ')} permissions.`
        )
      );
      return;
    }

    next();
  };
}
