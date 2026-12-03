import { Request, Response } from 'express';
import * as projectService from '../services/projectService';
import { asyncHandler } from '../utils/asyncHandler';

export const getProjects = asyncHandler(async (req: Request, res: Response) => {
  const projects = await projectService.listProjects(req.user!, {
    search: req.query.search as string | undefined,
    status: req.query.status as string | undefined,
  });
  res.json({ success: true, data: projects });
});

export const getProject = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.getProjectById(req.user!, req.params.id as string);
  res.json({ success: true, data: project });
});

export const createProject = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.createProject(req.user!, req.body);
  res.status(201).json({ success: true, data: project });
});

export const updateProject = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.updateProject(req.user!, req.params.id as string, req.body);
  res.json({ success: true, data: project });
});

export const deleteProject = asyncHandler(async (req: Request, res: Response) => {
  await projectService.deleteProject(req.user!, req.params.id as string);
  res.json({ success: true, message: 'Project deleted successfully.' });
});

export const addMember = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.addProjectMember(
    req.user!,
    req.params.id as string,
    req.body.memberId,
    req.body.projectRole
  );
  res.status(201).json({ success: true, data: project });
});

export const removeMember = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.removeProjectMember(
    req.user!,
    req.params.id as string,
    req.params.memberId as string
  );
  res.json({ success: true, data: project });
});
