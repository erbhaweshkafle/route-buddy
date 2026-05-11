import { UserModel, type UserDoc } from '../user.model.js';
import { BaseRepository } from '../../../shared/repositories/BaseRepository.js';
import type { SubscriptionPlan, SubscriptionStatus } from '../../../shared/types/domain.js';

/**
 * All user-document access goes through this class.
 * Services consume it; controllers never talk to mongoose directly.
 */
export class UserRepository extends BaseRepository<UserDoc> {
  constructor() {
    super(UserModel);
  }

  findByEmail(email: string): Promise<UserDoc | null> {
    return UserModel.findOne({ email: email.toLowerCase().trim() })
      .select('+passwordHash')
      .exec();
  }

  findByPhone(phone: string): Promise<UserDoc | null> {
    return UserModel.findOne({ phone }).exec();
  }

  findByGoogleSub(sub: string): Promise<UserDoc | null> {
    return UserModel.findOne({ googleSub: sub }).select('+googleSub').exec();
  }

  findByStripeCustomerId(customerId: string): Promise<UserDoc | null> {
    return UserModel.findOne({ stripeCustomerId: customerId })
      .select('+stripeCustomerId')
      .exec();
  }

  async create(doc: Partial<UserDoc>): Promise<UserDoc> {
    return UserModel.create(doc);
  }

  /**
   * Atomically bump parcelsUsedToday, resetting the counter if the stored
   * date no longer matches `today`. Returns the updated doc, or null if the
   * user doesn't exist.
   */
  async incrementDailyParcelCount(
    userId: string,
    today: string
  ): Promise<UserDoc | null> {
    // Two-step but race-safe: reset row if the stored date is stale, then inc.
    await UserModel.updateOne(
      { _id: userId, parcelsUsedDate: { $ne: today } },
      { $set: { parcelsUsedDate: today, parcelsUsedToday: 0 } }
    ).exec();

    return UserModel.findOneAndUpdate(
      { _id: userId },
      { $inc: { parcelsUsedToday: 1 } },
      { new: true }
    ).exec();
  }

  async setSubscription(
    userId: string,
    update: {
      plan: SubscriptionPlan;
      status: SubscriptionStatus;
      trialStartDate?: Date | null;
      trialEndDate?: Date | null;
      stripeCustomerId?: string;
    }
  ): Promise<UserDoc | null> {
    // Map the caller-friendly keys onto the actual schema field names.
    // Without this mapping, Mongoose silently drops unknown keys in strict mode.
    const $set: Record<string, unknown> = {
      subscriptionPlan: update.plan,
      subscriptionStatus: update.status,
    };
    if (update.trialStartDate !== undefined) $set.trialStartDate = update.trialStartDate;
    if (update.trialEndDate !== undefined) $set.trialEndDate = update.trialEndDate;
    if (update.stripeCustomerId !== undefined) $set.stripeCustomerId = update.stripeCustomerId;
    return UserModel.findByIdAndUpdate(userId, { $set }, { new: true }).exec();
  }

  async touchLastLogin(userId: string): Promise<void> {
    await UserModel.updateOne({ _id: userId }, { $set: { lastLoginAt: new Date() } }).exec();
  }
}

// Singleton — app-wide. Constructor is cheap; we just want one instance.
export const userRepository = new UserRepository();
