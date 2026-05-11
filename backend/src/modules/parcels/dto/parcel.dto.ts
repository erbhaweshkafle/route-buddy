import { z } from 'zod';
import {
  ObjectIdSchema,
  PaginationQuerySchema,
  PhoneSchema,
} from '../../../shared/validators/common.js';

const BarcodeTypeEnum = z.enum([
  'CODE_128',
  'CODE_39',
  'EAN_13',
  'UPC_A',
  'QR_CODE',
  'DATA_MATRIX',
  'PDF_417',
  'UNKNOWN',
]);

export const DeliveryStatusEnum = z.enum([
  'pending',
  'out_for_delivery',
  'delivered',
  'failed',
  'returned',
]);

export const CreateParcelDto = z.object({
  trackingNumber: z.string().trim().min(1).max(64).optional(),
  courierName: z.string().trim().max(80).optional(),
  recipientName: z.string().trim().max(120).optional(),
  recipientPhone: PhoneSchema.optional(),
  address: z.string().trim().min(3).max(300),
  latitude: z.number().gte(-90).lte(90).optional(),
  longitude: z.number().gte(-180).lte(180).optional(),
  barcodeType: BarcodeTypeEnum.optional(),
  notes: z.string().max(2000).optional(),
  scannedImageUrl: z.string().url().max(600).optional(),
});

export type CreateParcelInput = z.infer<typeof CreateParcelDto>;

export const UpdateParcelDto = CreateParcelDto.partial()
  .extend({
    deliveryStatus: DeliveryStatusEnum.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No fields to update' });

export type UpdateParcelInput = z.infer<typeof UpdateParcelDto>;

export const ListParcelsQuery = PaginationQuerySchema.extend({
  status: DeliveryStatusEnum.optional(),
  search: z.string().trim().min(1).max(120).optional(),
});

export type ListParcelsQueryInput = z.infer<typeof ListParcelsQuery>;

export const ParcelIdParam = z.object({ id: ObjectIdSchema });
