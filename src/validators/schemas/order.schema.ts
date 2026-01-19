/**
 * Order Validation Schemas
 * Zod schemas for WooCommerce order operations
 */

import { z } from 'zod';

/**
 * Schema for listing orders
 */
export const listOrdersSchema = z.object({
    page: z.number().int().min(1).default(1),
    per_page: z.number().int().min(1).max(100).default(20),
    status: z
        .enum([
            'pending',
            'processing',
            'on-hold',
            'completed',
            'cancelled',
            'refunded',
            'failed',
            'trash',
            'any',
        ])
        .optional(),
    customer: z.number().int().positive().optional(),
    product: z.number().int().positive().optional(),
    after: z.string().datetime().optional(),
    before: z.string().datetime().optional(),
    order: z.enum(['asc', 'desc']).default('desc'),
    orderby: z.enum(['date', 'id', 'include', 'title', 'slug']).default('date'),
});

/**
 * Schema for getting a single order
 */
export const getOrderSchema = z.object({
    order_id: z.number().int().positive(),
});

/**
 * Schema for updating order status
 */
export const updateOrderStatusSchema = z.object({
    order_id: z.number().int().positive(),
    status: z.enum([
        'pending',
        'processing',
        'on-hold',
        'completed',
        'cancelled',
        'refunded',
        'failed',
    ]),
});

/**
 * Schema for creating a refund
 */
export const createRefundSchema = z
    .object({
        order_id: z.number().int().positive(),
        amount: z
            .string()
            .regex(/^\d+(\.\d{1,2})?$/, 'Must be a valid amount')
            .refine((val) => parseFloat(val) > 0, 'Amount must be greater than 0'),
        reason: z.string().max(500).optional(),
        refund_payment: z.boolean().default(true),
        restock_items: z.boolean().default(true),
        line_items: z
            .array(
                z.object({
                    id: z.number().int().positive(),
                    quantity: z.number().int().min(1).optional(),
                    refund_total: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
                })
            )
            .optional(),
    })
    .refine(
        (data) => {
            // At least amount or line_items must be provided
            return data.amount || (data.line_items && data.line_items.length > 0);
        },
        { message: 'Either amount or line_items must be provided' }
    );

/**
 * Schema for adding an order note
 */
export const addOrderNoteSchema = z.object({
    order_id: z.number().int().positive(),
    note: z.string().min(1, 'Note cannot be empty').max(1000),
    customer_note: z.boolean().default(false),
});

/**
 * Order status transitions validation
 * Defines which status transitions are valid
 */
export const ORDER_STATUS_TRANSITIONS: Record<string, string[]> = {
    pending: ['processing', 'on-hold', 'completed', 'cancelled', 'failed'],
    processing: ['on-hold', 'completed', 'cancelled', 'refunded'],
    'on-hold': ['pending', 'processing', 'completed', 'cancelled'],
    completed: ['refunded'],
    cancelled: ['pending', 'processing'],
    refunded: [],
    failed: ['pending', 'processing', 'cancelled'],
};

/**
 * Validate order status transition
 */
export function isValidStatusTransition(
    currentStatus: string,
    newStatus: string
): boolean {
    const allowedTransitions = ORDER_STATUS_TRANSITIONS[currentStatus];
    if (!allowedTransitions) {
        return false;
    }
    return allowedTransitions.includes(newStatus);
}

// Type exports
export type ListOrdersInput = z.infer<typeof listOrdersSchema>;
export type GetOrderInput = z.infer<typeof getOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type CreateRefundInput = z.infer<typeof createRefundSchema>;
export type AddOrderNoteInput = z.infer<typeof addOrderNoteSchema>;
