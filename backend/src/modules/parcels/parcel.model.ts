import { Schema, model, type HydratedDocument, type InferSchemaType, type Model } from 'mongoose';
import type { BarcodeType, DeliveryStatus } from '../../shared/types/domain.js';

/**
 * parcels collection — scanned shipping labels.
 * Coordinates are stored as GeoJSON Point so we can add $near queries later
 * without a migration (index created below).
 */
const ParcelSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    trackingNumber: { type: String, trim: true, index: true, maxlength: 64 },
    courierName: { type: String, trim: true, maxlength: 80 },
    recipientName: { type: String, trim: true, maxlength: 120 },
    recipientPhone: { type: String, trim: true, maxlength: 30 },
    address: { type: String, trim: true, maxlength: 300, required: true },

    // Flat lat/lng kept (matches your schema); location used for geo queries.
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: undefined }, // [lng, lat]
    },

    barcodeType: {
      type: String,
      enum: [
        'CODE_128',
        'CODE_39',
        'EAN_13',
        'UPC_A',
        'QR_CODE',
        'DATA_MATRIX',
        'PDF_417',
        'UNKNOWN',
      ] satisfies BarcodeType[],
      default: 'UNKNOWN',
    },

    deliveryStatus: {
      type: String,
      enum: [
        'pending',
        'out_for_delivery',
        'delivered',
        'failed',
        'returned',
      ] satisfies DeliveryStatus[],
      default: 'pending',
      required: true,
      index: true,
    },

    notes: { type: String, maxlength: 2000 },
    scannedImageUrl: { type: String, maxlength: 600 },
  },
  { timestamps: true, versionKey: false }
);

// Compound index supporting the most common list query.
ParcelSchema.index({ userId: 1, deliveryStatus: 1, createdAt: -1 });
ParcelSchema.index({ location: '2dsphere' });

// Keep flat lat/lng and GeoJSON coordinates in sync on save.
ParcelSchema.pre('save', function syncCoords(next) {
  if (typeof this.latitude === 'number' && typeof this.longitude === 'number') {
    this.location = { type: 'Point', coordinates: [this.longitude, this.latitude] };
  }
  next();
});

ParcelSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id?.toString();
    delete ret._id;
    // Don't expose the dual representation — clients use flat lat/lng.
    delete ret.location;
    return ret;
  },
});

export type ParcelDoc = HydratedDocument<InferSchemaType<typeof ParcelSchema>>;
export type ParcelModel = Model<InferSchemaType<typeof ParcelSchema>>;

export const ParcelModel: ParcelModel = model('Parcel', ParcelSchema);
