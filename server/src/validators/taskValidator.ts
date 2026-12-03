import { z } from 'zod';

export const createTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title must be at least 2 characters').max(180),
  description: z.string().trim().max(4000).default(''),
  project_id: z.string().uuid('Valid project_id is required'),
  assignee_id: z.string().uuid().nullable().optional(),
  priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
  status: z.enum(['Pending', 'In Progress', 'Completed']).default('Pending'),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be YYYY-MM-DD')
    .nullable()
    .optional(),
  estimated_hours: z.coerce.number().min(0).max(1000).default(4),
  subtasks: z.array(z.string().trim().min(1).max(200)).optional().default([]),
});

export const updateTaskSchema = createTaskSchema.omit({ subtasks: true }).partial();

export const updateTaskStatusSchema = z.object({
  status: z.enum(['Pending', 'In Progress', 'Completed']),
});

export const assignTaskSchema = z.object({
  assignee_id: z.string().uuid().nullable(),
});

export const createSubtaskSchema = z.object({
  title: z.string().trim().min(1, 'Subtask title is required').max(200),
});

export const updateSubtaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  is_completed: z.boolean().optional(),
});
