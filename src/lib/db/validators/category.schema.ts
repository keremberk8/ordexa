import { z } from 'zod';

/**
 * Zod schema for creating a category
 */
export const createCategorySchema = z.object({
  name: z.string().min(1, 'Category name is required').max(255, 'Category name must be less than 255 characters'),
  description: z.string().optional(),
  icon: z.string().max(50, 'Icon must be less than 50 characters').optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex color code (e.g., #FF0000)').optional(),
  sort_order: z.number().int().min(0, 'Sort order must be a non-negative integer').default(0),
  is_active: z.boolean().default(true),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

/**
 * Zod schema for updating a category
 */
export const updateCategorySchema = createCategorySchema.partial();

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
