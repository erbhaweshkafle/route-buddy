import type { UserDoc } from '../user.model.js';
import type { PublicUser } from '../dto/user.dto.js';

/**
 * Produces the public-safe shape of a user.
 * Never include passwordHash, googleSub, stripeCustomerId here.
 */
export function toPublicUser(user: UserDoc): PublicUser {
  const out: PublicUser = {
    id: String(user._id),
    role: user.role as PublicUser['role'],
    subscriptionPlan: user.subscriptionPlan as PublicUser['subscriptionPlan'],
    subscriptionStatus: user.subscriptionStatus as PublicUser['subscriptionStatus'],
    parcelsUsedToday: user.parcelsUsedToday ?? 0,
    createdAt: (user.createdAt ?? new Date()).toISOString(),
  };
  if (user.fullName) out.fullName = user.fullName;
  if (user.email) out.email = user.email;
  if (user.phone) out.phone = user.phone;
  if (user.trialEndDate) out.trialEndDate = user.trialEndDate.toISOString();
  return out;
}
