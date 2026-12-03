import { Request, Response } from 'express';
import { getReportsSummary } from '../services/reportService';
import { asyncHandler } from '../utils/asyncHandler';

export const getReports = asyncHandler(async (req: Request, res: Response) => {
  const timeframe = (req.query.timeframe as string | undefined) || 'This Month';
  const data = await getReportsSummary(req.user!, timeframe);
  res.json({ success: true, data });
});
