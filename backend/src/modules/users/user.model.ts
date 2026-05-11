import { Schema, model, type HydratedDocument, type InferSchemaType, type Model } from 'mongoose';
import {
  FREE_PLAN_DAILY_PARCEL_LIMIT,
} from '../../shared/constants/domain.js';
import type {
  SubscriptionPlan,
  SubscriptionStatus,
  UserRole,
} from '../../shared/types/domain.js';

/**
 * users collection — account + subscription snapshot.
 * Passwordless accounts (OAuth, OTP-only) are allowed: passwordHash optional.
 * parcelsUsedDate lets us lazily reset the daily counter on write, no cron needed.
 */

const UserSchema = new Schema(
  {
    fullName: { type: String, trim: true, maxlength: 120 },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      // Sparse + unique: allows multiple null values but unique when present.
      index: { unique: true, sparse: true },
    },
    phone: {
      type: String,
      trim: true,
      index: { unique: true, sparse: true },
    },
    passwordHash: { type: String, select: false }, // never returned by default
    googleSub: { type: String, index: { unique: true, sparse: true }, select: false },

    role: {
      type: String,
      enum: ['driver', 'admin'] satisfies UserRole[],
      default: 'driver',
      required: true,
    },

    subscriptionPlan: {
      type: String,
      enum: ['free', 'premium'] satisfies SubscriptionPlan[],
      default: 'free',
      required: true,
    },
    subscriptionStatus: {
      type: String,
      enum: [
        'inactive',
        'trialing',
        'active',
        'past_due',
        'canceled',
        'expired',
      ] satisfies SubscriptionStatus[],
      default: 'inactive',
      required: true,
    },
    stripeCustomerId: { type: String, index: true, select: false },

    trialStartDate: { type: Date },
    trialEndDate: { type: Date },

    parcelsUsedToday: { type: Number, default: 0, min: 0 },
    // Stored as YYYY-MM-DD (UTC) so counter resets are cheap string compares.
    parcelsUsedDate: { type: String, default: '' },

    lastLoginAt: { type: Date },
    disabled: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false }
);

// Default serialization strips internal fields.
UserSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id?.toString();
    delete ret._id;
    delete ret.passwordHash;
    delete ret.googleSub;
    delete ret.stripeCustomerId;
    return ret;
  },
});

export type UserDoc = HydratedDocument<InferSchemaType<typeof UserSchema>>;
export type UserModel = Model<InferSchemaType<typeof UserSchema>>;

export const UserModel: UserModel = model('User', UserSchema);

// Re-export the limit so services can reference it via the module boundary.
export { FREE_PLAN_DAILY_PARCEL_LIMIT };
