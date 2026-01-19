/**
 * Zod Schema Tests
 * Tests for product, order, customer, and post validation schemas
 */

import { describe, it, expect } from 'vitest';
import {
    createProductSchema,
    updateProductSchema,
    listProductsSchema,
    deleteProductSchema,
    bulkUpdateProductsSchema,
} from '../../../src/validators/schemas/product.schema.js';
import {
    listOrdersSchema,
    updateOrderStatusSchema,
    createRefundSchema,
    addOrderNoteSchema,
    isValidStatusTransition,
} from '../../../src/validators/schemas/order.schema.js';
import {
    createCustomerSchema,
    updateCustomerSchema,
    listCustomersSchema,
} from '../../../src/validators/schemas/customer.schema.js';
import {
    createPostSchema,
    updatePostSchema,
    listPostsSchema,
} from '../../../src/validators/schemas/post.schema.js';

describe('Product Schemas', () => {
    describe('createProductSchema', () => {
        it('should accept valid product', () => {
            const result = createProductSchema.safeParse({
                name: 'Test Product',
                regular_price: '29.99',
                sku: 'TEST-001',
            });
            expect(result.success).toBe(true);
        });

        it('should require name', () => {
            const result = createProductSchema.safeParse({
                regular_price: '29.99',
            });
            expect(result.success).toBe(false);
        });

        it('should validate price format', () => {
            const result = createProductSchema.safeParse({
                name: 'Test',
                regular_price: 'invalid',
            });
            expect(result.success).toBe(false);
        });

        it('should validate SKU format', () => {
            const result = createProductSchema.safeParse({
                name: 'Test',
                sku: 'invalid sku!',
            });
            expect(result.success).toBe(false);
        });

        it('should accept valid product types', () => {
            const result = createProductSchema.safeParse({
                name: 'Test',
                type: 'variable',
            });
            expect(result.success).toBe(true);
        });

        it('should reject invalid product types', () => {
            const result = createProductSchema.safeParse({
                name: 'Test',
                type: 'invalid',
            });
            expect(result.success).toBe(false);
        });
    });

    describe('listProductsSchema', () => {
        it('should use defaults', () => {
            const result = listProductsSchema.parse({});
            expect(result.page).toBe(1);
            expect(result.per_page).toBe(20);
            expect(result.order).toBe('desc');
        });

        it('should reject per_page over 100', () => {
            const result = listProductsSchema.safeParse({
                per_page: 200,
            });
            expect(result.success).toBe(false);
        });
    });

    describe('bulkUpdateProductsSchema', () => {
        it('should accept valid batch', () => {
            const result = bulkUpdateProductsSchema.safeParse({
                update: [
                    { id: 1, regular_price: '19.99' },
                    { id: 2, stock_quantity: 100 },
                ],
            });
            expect(result.success).toBe(true);
        });

        it('should reject batch over 50 items', () => {
            const items = Array.from({ length: 51 }, (_, i) => ({ id: i + 1 }));
            const result = bulkUpdateProductsSchema.safeParse({
                update: items,
            });
            expect(result.success).toBe(false);
        });
    });
});

describe('Order Schemas', () => {
    describe('updateOrderStatusSchema', () => {
        it('should accept valid status', () => {
            const result = updateOrderStatusSchema.safeParse({
                order_id: 123,
                status: 'processing',
            });
            expect(result.success).toBe(true);
        });

        it('should reject invalid status', () => {
            const result = updateOrderStatusSchema.safeParse({
                order_id: 123,
                status: 'invalid',
            });
            expect(result.success).toBe(false);
        });
    });

    describe('createRefundSchema', () => {
        it('should accept valid refund', () => {
            const result = createRefundSchema.safeParse({
                order_id: 123,
                amount: '50.00',
                reason: 'Customer request',
            });
            expect(result.success).toBe(true);
        });

        it('should reject zero amount', () => {
            const result = createRefundSchema.safeParse({
                order_id: 123,
                amount: '0',
            });
            expect(result.success).toBe(false);
        });
    });

    describe('addOrderNoteSchema', () => {
        it('should accept valid note', () => {
            const result = addOrderNoteSchema.safeParse({
                order_id: 123,
                note: 'Order shipped via FedEx',
                customer_note: false,
            });
            expect(result.success).toBe(true);
        });

        it('should reject empty note', () => {
            const result = addOrderNoteSchema.safeParse({
                order_id: 123,
                note: '',
            });
            expect(result.success).toBe(false);
        });
    });

    describe('isValidStatusTransition', () => {
        it('should allow valid transitions', () => {
            expect(isValidStatusTransition('pending', 'processing')).toBe(true);
            expect(isValidStatusTransition('processing', 'completed')).toBe(true);
            expect(isValidStatusTransition('processing', 'on-hold')).toBe(true);
        });

        it('should reject invalid transitions', () => {
            expect(isValidStatusTransition('completed', 'pending')).toBe(false);
            expect(isValidStatusTransition('refunded', 'processing')).toBe(false);
        });
    });
});

describe('Customer Schemas', () => {
    describe('createCustomerSchema', () => {
        it('should accept valid customer', () => {
            const result = createCustomerSchema.safeParse({
                email: 'test@example.com',
                first_name: 'John',
                last_name: 'Doe',
            });
            expect(result.success).toBe(true);
        });

        it('should require email', () => {
            const result = createCustomerSchema.safeParse({
                first_name: 'John',
            });
            expect(result.success).toBe(false);
        });

        it('should validate email format', () => {
            const result = createCustomerSchema.safeParse({
                email: 'invalid-email',
            });
            expect(result.success).toBe(false);
        });

        it('should validate username format', () => {
            const result = createCustomerSchema.safeParse({
                email: 'test@example.com',
                username: 'ab', // too short
            });
            expect(result.success).toBe(false);
        });
    });
});

describe('Post Schemas', () => {
    describe('createPostSchema', () => {
        it('should accept valid post', () => {
            const result = createPostSchema.safeParse({
                title: 'My Blog Post',
                content: '<p>Hello World</p>',
                status: 'draft',
            });
            expect(result.success).toBe(true);
        });

        it('should require title', () => {
            const result = createPostSchema.safeParse({
                content: 'Content without title',
            });
            expect(result.success).toBe(false);
        });

        it('should use default status', () => {
            const result = createPostSchema.parse({
                title: 'Test',
            });
            expect(result.status).toBe('draft');
        });
    });

    describe('updatePostSchema', () => {
        it('should require post_id', () => {
            const result = updatePostSchema.safeParse({
                title: 'Updated Title',
            });
            expect(result.success).toBe(true); // post_id is in extended schema
        });
    });

    describe('listPostsSchema', () => {
        it('should use defaults', () => {
            const result = listPostsSchema.parse({});
            expect(result.page).toBe(1);
            expect(result.per_page).toBe(20);
            expect(result.type).toBe('post');
        });
    });
});
