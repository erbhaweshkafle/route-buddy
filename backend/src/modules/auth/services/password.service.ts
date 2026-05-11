import bcrypt from 'bcryptjs';
import { AUTH } from '../../../shared/constants/domain.js';

export const passwordService = {
  async hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, AUTH.BCRYPT_ROUNDS);
  },
  async verify(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  },
};
