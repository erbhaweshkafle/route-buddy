import { Schema, model, type HydratedDocument, type InferSchemaType, type Model } from 'mongoose';

/**
 * routes collection — generated delivery routes.
 * optimizedStops is an ordered list referencing parcel ids + the stop index,
 * plus the coordinates at the time of generation (snapshot) so a route
 * remains renderable even if the parcel is edited later.
 */
const OptimizedStopSchema = new Schema(
  {
    parcelId: { type: Schema.Types.ObjectId, ref: 'Parcel', required: true },
    order: { type: Number, required: true, min: 0 },
    lng: { type: Number, required: true },
    lat: { type: Number, required: true },
    address: { type: String },
    estimatedArrivalSec: { type: Number, min: 0 },
    legDistanceMeters: { type: Number, min: 0 },
    legDurationSec: { type: Number, min: 0 },
  },
  { _id: false }
);

const RouteSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    parcelIds: [{ type: Schema.Types.ObjectId, ref: 'Parcel', required: true }],
    optimizedStops: { type: [OptimizedStopSchema], default: [] },

    totalDistance: { type: Number, min: 0 }, // meters
    estimatedDuration: { type: Number, min: 0 }, // seconds
    routePolyline: { type: String }, // encoded polyline from OSRM

    // Cache key we computed from the input — lets us detect reuse across
    // generate calls without reading the cached payload.
    signature: { type: String, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

RouteSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id?.toString();
    delete ret._id;
    return ret;
  },
});

export type RouteDoc = HydratedDocument<InferSchemaType<typeof RouteSchema>>;
export type RouteModel = Model<InferSchemaType<typeof RouteSchema>>;

export const RouteModel: RouteModel = model('Route', RouteSchema);
