import { z } from 'zod';
import {
  ObjectIdSchema,
  PaginationQuerySchema,
  ScanResultSchema,
  ScanTypeSchema,
} from './domain.js';

export const ScanSchema = z.object({
  id: ObjectIdSchema,
  userId: ObjectIdSchema,
  parcelId: ObjectIdSchema.nullable().optional(),
  scanType: ScanTypeSchema,
  scanResult: ScanResultSchema,
  rawValue: z.string().optional(),
  errorReason: z.string().optional(),
  createdAt: z.string().datetime(),
});
export type Scan = z.infer<typeof ScanSchema>;

export const CreateScanRequestSchema = z.object({
  parcelId: ObjectIdSchema.optional(),
  scanType: ScanTypeSchema,
  scanResult: ScanResultSchema,
  rawValue: z.string().max(512).optional(),
  errorReason: z.string().max(200).optional(),
});
export type CreateScanRequest = z.infer<typeof CreateScanRequestSchema>;

export const ListScansQuerySchema = PaginationQuerySchema;
export type ListScansQuery = z.infer<typeof ListScansQuerySchema>;
