import { Schema, model, type HydratedDocument, type InferSchemaType, type Model } from 'mongoose';
import type {
  PaymentProvider,
  SubscriptionPlan,
  SubscriptionStatus,
} from '../../shared/types/domain.js';

/**
 * subscriptions collection — payment / subscription history.
 * One row per subscription period (including trial). The user's *current*
 * effective plan lives denormalized on the user doc for fast auth reads.
 */
const SubscriptionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: {
      type: String,
      enum: ['free', 'premium'] satisfies SubscriptionPlan[],
      required: true,
    },
    paymentProvider: {
      type: String,
      enum: ['stripe', 'manual'] satisfies PaymentProvider[],
      required: true,
    },
    providerCustomerId: { type: String },
    providerSubscriptionId: { type: String, index: true },
    transactionId: { type: String },

    amount: { type: Number, min: 0, default: 0 },
    currency: { type: String, default: 'USD', maxlength: 3 },

    status: {
      type: String,
      enum: [
        'inactive',
        'trialing',
        'active',
        'past_due',
        'canceled',
        'expired',
      ] satisfies SubscriptionStatus[],
      required: true,
      index: true,
    },

    startedAt: { type: Date, required: true },
    expiresAt: { type: Date },
    canceledAt: { type: Date },

    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, versionKey: false }
);

SubscriptionSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id?.toString();
    delete ret._id;
    return ret;
  },
});

export type SubscriptionDoc = HydratedDocument<InferSchemaType<typeof SubscriptionSchema>>;
export type SubscriptionModel = Model<InferSchemaType<typeof SubscriptionSchema>>;

export const SubscriptionModel: SubscriptionModel = model('Subscription', SubscriptionSchema);
