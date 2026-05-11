import { z } from 'zod';
import { EmailSchema, PhoneSchema } from '../../../shared/validators/common.js';

export const UpdateProfileDto = z
  .object({
    fullName: z.string().trim().min(1).max(120).optional(),
    email: EmailSchema.optional(),
    phone: PhoneSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No fields to update' });

export type UpdateProfileInput = z.infer<typeof UpdateProfileDto>;

// Public-safe user shape returned by /users/profile and embedded in auth responses.
export interface PublicUser {
  id: string;
  fullName?: string;
  email?: string;
  phone?: string;
  role: 'driver' | 'admin';
  subscriptionPlan: 'free' | 'premium';
  subscriptionStatus:
    | 'inactive'
    | 'trialing'
    | 'active'
    | 'past_due'
    | 'canceled'
    | 'expired';
  trialEndDate?: string;
  parcelsUsedToday: number;
  createdAt: string;
}
