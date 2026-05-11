import { Schema, model, type HydratedDocument, type InferSchemaType, type Model } from 'mongoose';

/**
 * ads collection — simple server-driven ad payloads.
 *
 * Rules (enforced at service layer):
 *  - ONLY shown to free-plan users
 *  - NEVER interrupt scan flow — only banner + startup overlay slots
 *
 * The admin panel CRUDs this collection.
 */
const AdSchema = new Schema(
  {
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, maxlength: 400 },
    imageUrl: { type: String, maxlength: 600 },
    ctaUrl: { type: String, maxlength: 600 },
    ctaLabel: { type: String, maxlength: 40 },

    // Placement slot — strictly scoped so devs can't add interruptive ones.
    placement: {
      type: String,
      enum: ['banner', 'startup_overlay'],
      required: true,
      index: true,
    },

    active: { type: Boolean, default: true, index: true },
    priority: { type: Number, default: 0 }, // higher = shown first
    startAt: { type: Date },
    endAt: { type: Date },

    // Simple counters; high-volume analytics go to Postgres analytics_events.
    impressions: { type: Number, default: 0, min: 0 },
    clicks: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false }
);

AdSchema.index({ active: 1, placement: 1, priority: -1 });

AdSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id?.toString();
    delete ret._id;
    return ret;
  },
});

export type AdDoc = HydratedDocument<InferSchemaType<typeof AdSchema>>;
export type AdModel = Model<InferSchemaType<typeof AdSchema>>;

export const AdModel: AdModel = model('Ad', AdSchema);
