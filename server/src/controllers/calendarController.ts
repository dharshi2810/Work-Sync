import { Request, Response } from 'express';
import { getCalendarEvents } from '../services/calendarService';
import { asyncHandler } from '../utils/asyncHandler';

export const getEvents = asyncHandler(async (req: Request, res: Response) => {
  const month = req.query.month ? Number(req.query.month) : undefined;
  const year = req.query.year ? Number(req.query.year) : undefined;
  const events = await getCalendarEvents(req.user!, month, year);
  res.json({ success: true, data: events });
});
