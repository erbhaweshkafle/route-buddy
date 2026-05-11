import { z } from 'zod';
import { ObjectIdSchema, PaginationQuerySchema } from '../../../shared/validators/common.js';

export const CreateScanDto = z.object({
  parcelId: ObjectIdSchema.optional(),
  scanType: z.enum(['barcode', 'qr', 'manual', 'image']),
  scanResult: z.enum(['success', 'failed', 'duplicate']),
  rawValue: z.string().max(512).optional(),
  errorReason: z.string().max(200).optional(),
});

export type CreateScanInput = z.infer<typeof CreateScanDto>;

export const ListScansQuery = PaginationQuerySchema;
