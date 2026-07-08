import { z } from 'zod';

/**
 * Zod schema for creating a table
 */
export const createTableSchema = z.object({
  table_number: z.string()
    .min(1, 'Table number is required')
    .max(20, 'Table number must be less than 20 characters')
    .trim(),
  name: z.string().max(255, 'Table name must be less than 255 characters').optional(),
  qr_code: z.string().optional(),
  capacity: z.number().int().min(1, 'Capacity must be at least 1').default(4),
  is_active: z.boolean().default(true),
  location: z.string().max(50, 'Location must be less than 50 characters').optional(),
});

export type CreateTableInput = z.infer<typeof createTableSchema>;

/**
 * Zod schema for updating a table
 */
export const updateTableSchema = createTableSchema.partial();

export type UpdateTableInput = z.infer<typeof updateTableSchema>;
