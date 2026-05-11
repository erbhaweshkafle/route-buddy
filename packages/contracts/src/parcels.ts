import { z } from 'zod';
import {
  BarcodeTypeSchema,
  DeliveryStatusSchema,
  ObjectIdSchema,
  PaginationQuerySchema,
  PhoneSchema,
} from './domain.js';

export const ParcelSchema = z.object({
  id: ObjectIdSchema,
  userId: ObjectIdSchema,
  trackingNumber: z.string().optional(),
  courierName: z.string().optional(),
  recipientName: z.string().optional(),
  recipientPhone: z.string().optional(),
  address: z.string(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  barcodeType: BarcodeTypeSchema,
  deliveryStatus: DeliveryStatusSchema,
  notes: z.string().optional(),
  scannedImageUrl: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Parcel = z.infer<typeof ParcelSchema>;

export const CreateParcelRequestSchema = z.object({
  trackingNumber: z.string().trim().min(1).max(64).optional(),
  courierName: z.string().trim().max(80).optional(),
  recipientName: z.string().trim().max(120).optional(),
  recipientPhone: PhoneSchema.optional(),
  address: z.string().trim().min(3).max(300),
  latitude: z.number().gte(-90).lte(90).optional(),
  longitude: z.number().gte(-180).lte(180).optional(),
  barcodeType: BarcodeTypeSchema.optional(),
  notes: z.string().max(2000).optional(),
  scannedImageUrl: z.string().url().max(600).optional(),
});
export type CreateParcelRequest = z.infer<typeof CreateParcelRequestSchema>;

export const UpdateParcelRequestSchema = CreateParcelRequestSchema.partial()
  .extend({ deliveryStatus: DeliveryStatusSchema.optional() })
  .refine((v) => Object.keys(v).length > 0, { message: 'No fields to update' });
export type UpdateParcelRequest = z.infer<typeof UpdateParcelRequestSchema>;

export const ListParcelsQuerySchema = PaginationQuerySchema.extend({
  status: DeliveryStatusSchema.optional(),
  search: z.string().trim().min(1).max(120).optional(),
});
export type ListParcelsQuery = z.infer<typeof ListParcelsQuerySchema>;

export const ParcelResponseSchema = z.object({ parcel: ParcelSchema });
export type ParcelResponse = z.infer<typeof ParcelResponseSchema>;

export const ParcelListResponseSchema = z.object({
  items: z.array(ParcelSchema),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  hasMore: z.boolean(),
});
export type ParcelListResponse = z.infer<typeof ParcelListResponseSchema>;
