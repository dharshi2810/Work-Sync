import { Request, Response } from 'express';
import {
  loginWithEmailPassword,
  logoutUser,
  refreshUserSession,
} from '../services/authService';
import { asyncHandler } from '../utils/asyncHandler';

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, expectedRole } = req.body;
  const result = await loginWithEmailPassword(email, password, expectedRole);
  res.json({ success: true, data: result });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  const result = await refreshUserSession(refreshToken);
  res.json({ success: true, data: result });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  res.json({ success: true, data: { user: req.user } });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (req.user) {
    await logoutUser(req.user);
  }
  res.json({ success: true, message: 'Signed out successfully.' });
});
