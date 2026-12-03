import { Request, Response } from 'express';
import * as teamService from '../services/teamService';
import { asyncHandler } from '../utils/asyncHandler';

export const getTeam = asyncHandler(async (req: Request, res: Response) => {
  const members = await teamService.listTeamMembers(req.user!, {
    search: req.query.search as string | undefined,
    role: req.query.role as string | undefined,
  });
  res.json({ success: true, data: members });
});

export const getMember = asyncHandler(async (req: Request, res: Response) => {
  const member = await teamService.getTeamMemberById(req.user!, req.params.id as string);
  res.json({ success: true, data: member });
});

export const createMember = asyncHandler(async (req: Request, res: Response) => {
  const member = await teamService.createTeamMember(req.user!, req.body);
  res.status(201).json({ success: true, data: member });
});

export const updateMember = asyncHandler(async (req: Request, res: Response) => {
  const member = await teamService.updateTeamMember(req.user!, req.params.id as string, req.body);
  res.json({ success: true, data: member });
});

export const deleteMember = asyncHandler(async (req: Request, res: Response) => {
  await teamService.deleteTeamMember(req.user!, req.params.id as string);
  res.json({ success: true, message: 'Team member removed successfully.' });
});
