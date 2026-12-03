import { z } from 'zod';

export const updateProfileSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100).optional(),
    job_title: z.string().trim().min(2).max(80).optional(),
    department: z.string().trim().min(2).max(80).optional(),
    avatar_url: z.string().url().nullable().optional(),
    theme_preference: z.enum(['light', 'dark']).optional(),
    notifications_enabled: z.boolean().optional(),
    email_digest_enabled: z.boolean().optional(),
  })
  .strict();

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});
