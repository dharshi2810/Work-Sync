import { Request, Response } from 'express';
import * as dashboardService from '../services/dashboardService';
import { asyncHandler } from '../utils/asyncHandler';

export const getManagerDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await dashboardService.getManagerDashboard(req.user!);
  res.json({ success: true, data });
});

export const getMemberDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await dashboardService.getMemberDashboard(req.user!);
  res.json({ success: true, data });
});
