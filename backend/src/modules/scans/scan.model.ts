import { Schema, model, type HydratedDocument, type InferSchemaType, type Model } from 'mongoose';
import type { ScanResult, ScanType } from '../../shared/types/domain.js';

/**
 * scans collection — append-only scan activity log.
 * parcelId may be null when the scan failed before a parcel was created.
 */
const ScanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    parcelId: { type: Schema.Types.ObjectId, ref: 'Parcel', default: null },
    scanType: {
      type: String,
      enum: ['barcode', 'qr', 'manual', 'image'] satisfies ScanType[],
      required: true,
    },
    scanResult: {
      type: String,
      enum: ['success', 'failed', 'duplicate'] satisfies ScanResult[],
      required: true,
    },
    rawValue: { type: String, maxlength: 512 }, // decoded barcode/QR payload
    errorReason: { type: String, maxlength: 200 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

ScanSchema.index({ userId: 1, createdAt: -1 });

ScanSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id?.toString();
    delete ret._id;
    return ret;
  },
});

export type ScanDoc = HydratedDocument<InferSchemaType<typeof ScanSchema>>;
export type ScanModel = Model<InferSchemaType<typeof ScanSchema>>;

export const ScanModel: ScanModel = model('Scan', ScanSchema);
