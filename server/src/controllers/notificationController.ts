import { Request, Response } from 'express';
import * as notificationService from '../services/notificationService';
import { asyncHandler } from '../utils/asyncHandler';

export const getNotifications = asyncHandler(async (req: Request, res: Response) => {
  const notifications = await notificationService.listNotifications(req.user!);
  res.json({ success: true, data: notifications });
});

export const markRead = asyncHandler(async (req: Request, res: Response) => {
  const updated = await notificationService.markNotificationRead(req.user!, req.params.id as string);
  res.json({ success: true, data: updated });
});

export const markAllRead = asyncHandler(async (req: Request, res: Response) => {
  await notificationService.markAllNotificationsRead(req.user!);
  res.json({ success: true, message: 'All notifications marked as read.' });
});

export const getActivities = asyncHandler(async (req: Request, res: Response) => {
  const activities = await notificationService.listRecentActivities(req.user!);
  res.json({ success: true, data: activities });
});
