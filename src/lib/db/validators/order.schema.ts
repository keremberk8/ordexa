import { z } from 'zod';

/**
 * Order Status Enum
 */
export const ORDER_STATUSES = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PREPARING: 'preparing',
  READY: 'ready',
  SERVED: 'served',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const;

export type OrderStatus = typeof ORDER_STATUSES[keyof typeof ORDER_STATUSES];

/**
 * Payment Status Enum
 */
export const PAYMENT_STATUSES = {
  UNPAID: 'unpaid',
  PAID: 'paid',
  REFUNDED: 'refunded',
} as const;

export type PaymentStatus = typeof PAYMENT_STATUSES[keyof typeof PAYMENT_STATUSES];

/**
 * Order Status Transitions
 * Defines which status transitions are allowed
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [ORDER_STATUSES.PENDING]: [ORDER_STATUSES.CONFIRMED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.CONFIRMED]: [ORDER_STATUSES.PREPARING, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.PREPARING]: [ORDER_STATUSES.READY, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.READY]: [ORDER_STATUSES.SERVED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.SERVED]: [ORDER_STATUSES.COMPLETED],
  [ORDER_STATUSES.COMPLETED]: [], // Terminal state
  [ORDER_STATUSES.CANCELLED]: [], // Terminal state
};

/**
 * Zod schema for order status validation
 */
export const orderStatusSchema = z.enum([
  ORDER_STATUSES.PENDING,
  ORDER_STATUSES.CONFIRMED,
  ORDER_STATUSES.PREPARING,
  ORDER_STATUSES.READY,
  ORDER_STATUSES.SERVED,
  ORDER_STATUSES.COMPLETED,
  ORDER_STATUSES.CANCELLED,
]);

/**
 * Zod schema for payment status validation
 */
export const paymentStatusSchema = z.enum([
  PAYMENT_STATUSES.UNPAID,
  PAYMENT_STATUSES.PAID,
  PAYMENT_STATUSES.REFUNDED,
]);

/**
 * Zod schema for submitting a public order (QR flow)
 * This is sent to the Edge Function
 */
export const submitPublicOrderSchema = z.object({
  branch_id: z.string().uuid('Invalid branch ID format'),
  table_id: z.string().uuid('Invalid table ID format'),
  items: z.array(z.object({
    product_id: z.string().uuid('Invalid product ID format'),
    quantity: z.number().int().min(1, 'Quantity must be at least 1'),
    special_instructions: z.string().optional(),
    options: z.record(z.any()).optional(),
  })).min(1, 'Order must have at least one item'),
  customer_name: z.string().max(255, 'Customer name must be less than 255 characters').optional(),
  customer_phone: z.string().max(50, 'Customer phone must be less than 50 characters').optional(),
  special_requests: z.string().optional(),
  is_takeaway: z.boolean().default(false),
});

export type SubmitPublicOrderInput = z.infer<typeof submitPublicOrderSchema>;

/**
 * Zod schema for updating order status
 */
export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

/**
 * Zod schema for updating payment status
 */
export const updatePaymentStatusSchema = z.object({
  payment_status: paymentStatusSchema,
  payment_method: z.enum(['cash', 'card', 'qr']).optional(),
});

export type UpdatePaymentStatusInput = z.infer<typeof updatePaymentStatusSchema>;

/**
 * Zod schema for updating order (admin)
 */
export const updateOrderSchema = z.object({
  customer_name: z.string().max(255).optional(),
  customer_phone: z.string().max(50).optional(),
  special_requests: z.string().optional(),
  payment_method: z.enum(['cash', 'card', 'qr']).optional(),
  is_takeaway: z.boolean().optional(),
  discount_amount: z.number().min(0).optional(),
});

export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
