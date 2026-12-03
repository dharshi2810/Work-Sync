import { Request, Response } from 'express';
import {
  changeOwnPassword,
  getProfileWithSummary,
  updateOwnProfile,
} from '../services/profileService';
import { asyncHandler } from '../utils/asyncHandler';

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const data = await getProfileWithSummary(req.user!);
  res.json({ success: true, data });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const updated = await updateOwnProfile(req.user!, req.body);
  res.json({ success: true, data: updated });
});

export const updatePassword = asyncHandler(async (req: Request, res: Response) => {
  await changeOwnPassword(req.user!, req.body.currentPassword, req.body.newPassword);
  res.json({ success: true, message: 'Password updated successfully.' });
});
