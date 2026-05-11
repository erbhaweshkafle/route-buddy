import type { Response } from 'express';
import { UpdateProfileDto } from '../dto/user.dto.js';
import { userRepository } from '../repositories/user.repository.js';
import { toPublicUser } from '../mappers/user.mapper.js';
import { NotFoundError, ConflictError } from '../../../shared/exceptions/AppError.js';
import { ok } from '../../../utils/response.js';
import type { AuthedRequest } from '../../../middleware/requireAuth.js';

export const usersController = {
  async getProfile(req: AuthedRequest, res: Response) {
    const user = await userRepository.findById(req.auth!.userId);
    if (!user) throw new NotFoundError('User not found');
    return ok(res, { user: toPublicUser(user) }, 'Profile');
  },

  async updateProfile(req: AuthedRequest, res: Response) {
    const input = UpdateProfileDto.parse(req.body);
    // Simple uniqueness guard for email/phone changes.
    if (input.email) {
      const existing = await userRepository.findByEmail(input.email);
      if (existing && String(existing._id) !== req.auth!.userId) {
        throw new ConflictError('Email already in use');
      }
    }
    if (input.phone) {
      const existing = await userRepository.findByPhone(input.phone);
      if (existing && String(existing._id) !== req.auth!.userId) {
        throw new ConflictError('Phone already in use');
      }
    }
    const updated = await userRepository.updateById(req.auth!.userId, { $set: input });
    if (!updated) throw new NotFoundError('User not found');
    return ok(res, { user: toPublicUser(updated) }, 'Profile updated');
  },
};
