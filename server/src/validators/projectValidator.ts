import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(120),
  description: z.string().trim().max(2000).default(''),
  status: z.enum(['Pending', 'In Progress', 'Completed', 'On Hold']).default('In Progress'),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be YYYY-MM-DD')
    .nullable()
    .optional(),
  memberIds: z.array(z.string().uuid()).optional().default([]),
});

export const updateProjectSchema = createProjectSchema.partial();

export const addProjectMemberSchema = z.object({
  memberId: z.string().uuid('Valid memberId is required'),
  projectRole: z.string().trim().min(1).max(60).optional().default('Contributor'),
});
