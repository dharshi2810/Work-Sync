import { z } from 'zod';

export const createTeamMemberSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Initial password must be at least 6 characters'),
  role: z.enum(['MANAGER', 'MEMBER']).default('MEMBER'),
  job_title: z.string().trim().min(2).max(80).default('Team Member'),
  department: z.string().trim().min(2).max(80).default('Product Engineering'),
});

export const updateTeamMemberSchema = z.object({
  full_name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(['MANAGER', 'MEMBER']).optional(),
  job_title: z.string().trim().min(2).max(80).optional(),
  department: z.string().trim().min(2).max(80).optional(),
});
