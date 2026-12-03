import { Request, Response } from 'express';
import * as taskService from '../services/taskService';
import { asyncHandler } from '../utils/asyncHandler';

export const getTasks = asyncHandler(async (req: Request, res: Response) => {
  const tasks = await taskService.listTasks(req.user!, {
    search: req.query.search as string | undefined,
    project_id: req.query.project_id as string | undefined,
    assignee_id: req.query.assignee_id as string | undefined,
    status: req.query.status as string | undefined,
    priority: req.query.priority as string | undefined,
  });
  res.json({ success: true, data: tasks });
});

export const getTask = asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.getTaskById(req.user!, req.params.id as string);
  res.json({ success: true, data: task });
});

export const createTask = asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.createTask(req.user!, req.body);
  res.status(201).json({ success: true, data: task });
});

export const updateTask = asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.updateTask(req.user!, req.params.id as string, req.body);
  res.json({ success: true, data: task });
});

export const updateTaskStatus = asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.updateTaskStatus(
    req.user!,
    req.params.id as string,
    req.body.status
  );
  res.json({ success: true, data: task });
});

export const assignTask = asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.assignTask(
    req.user!,
    req.params.id as string,
    req.body.assignee_id
  );
  res.json({ success: true, data: task });
});

export const deleteTask = asyncHandler(async (req: Request, res: Response) => {
  await taskService.deleteTask(req.user!, req.params.id as string);
  res.json({ success: true, message: 'Task deleted successfully.' });
});

export const addSubtask = asyncHandler(async (req: Request, res: Response) => {
  const subtask = await taskService.createSubtask(
    req.user!,
    req.params.id as string,
    req.body.title
  );
  res.status(201).json({ success: true, data: subtask });
});

export const updateSubtask = asyncHandler(async (req: Request, res: Response) => {
  const subtask = await taskService.updateSubtask(
    req.user!,
    req.params.id as string,
    req.params.subtaskId as string,
    req.body
  );
  res.json({ success: true, data: subtask });
});

export const deleteSubtask = asyncHandler(async (req: Request, res: Response) => {
  await taskService.deleteSubtask(
    req.user!,
    req.params.id as string,
    req.params.subtaskId as string
  );
  res.json({ success: true, message: 'Subtask deleted successfully.' });
});
