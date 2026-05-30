import mongoose, { Schema, Document } from 'mongoose';

export interface IParcel extends Document {
  trackingNumber: string;
  carrier: string;
  status: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
    lat: number | null;
    lng: number | null;
    geocodeStatus: 'pending' | 'success' | 'failed';
    geocodedAt: Date | null;
  };
  seed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ParcelSchema = new Schema<IParcel>(
  {
    trackingNumber: { type: String, required: true },
    carrier: { type: String, required: true },
    status: { type: String, default: 'pending' },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zip: { type: String, required: true },
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      geocodeStatus: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
      geocodedAt: { type: Date, default: null },
    },
    seed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Parcel = mongoose.model<IParcel>('Parcel', ParcelSchema);
