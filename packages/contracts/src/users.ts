import { z } from 'zod';
import { EmailSchema, PhoneSchema, PublicUserSchema } from './domain.js';

export const UpdateProfileRequestSchema = z
  .object({
    fullName: z.string().trim().min(1).max(120).optional(),
    email: EmailSchema.optional(),
    phone: PhoneSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No fields to update' });
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const UserResponseSchema = z.object({ user: PublicUserSchema });
export type UserResponse = z.infer<typeof UserResponseSchema>;
