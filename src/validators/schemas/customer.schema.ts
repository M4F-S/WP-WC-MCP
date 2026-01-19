/**
 * Customer Validation Schemas
 * Zod schemas for WooCommerce customer operations
 */

import { z } from 'zod';

/**
 * Address schema used for billing and shipping
 */
const addressSchema = z.object({
    first_name: z.string().max(100).optional(),
    last_name: z.string().max(100).optional(),
    company: z.string().max(200).optional(),
    address_1: z.string().max(200).optional(),
    address_2: z.string().max(200).optional(),
    city: z.string().max(100).optional(),
    state: z.string().max(100).optional(),
    postcode: z.string().max(20).optional(),
    country: z
        .string()
        .length(2, 'Country must be a 2-letter ISO code')
        .toUpperCase()
        .optional(),
    email: z.string().email().max(100).optional(),
    phone: z.string().max(20).optional(),
});

/**
 * Schema for creating a new customer
 */
export const createCustomerSchema = z.object({
    email: z.string().email('Invalid email format').max(100),
    first_name: z.string().max(100).optional(),
    last_name: z.string().max(100).optional(),
    username: z
        .string()
        .min(3, 'Username must be at least 3 characters')
        .max(60)
        .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, hyphens, and underscores')
        .optional(),
    password: z.string().min(8, 'Password must be at least 8 characters').optional(),
    billing: addressSchema.optional(),
    shipping: addressSchema.optional(),
});

/**
 * Schema for updating an existing customer
 */
export const updateCustomerSchema = z.object({
    customer_id: z.number().int().positive(),
    email: z.string().email().max(100).optional(),
    first_name: z.string().max(100).optional(),
    last_name: z.string().max(100).optional(),
    billing: addressSchema.optional(),
    shipping: addressSchema.optional(),
});

/**
 * Schema for listing customers
 */
export const listCustomersSchema = z.object({
    page: z.number().int().min(1).default(1),
    per_page: z.number().int().min(1).max(100).default(20),
    search: z.string().max(100).optional(),
    email: z.string().email().optional(),
    role: z.enum(['all', 'customer', 'subscriber', 'administrator']).default('all'),
    order: z.enum(['asc', 'desc']).default('desc'),
    orderby: z.enum(['id', 'include', 'name', 'registered_date']).default('registered_date'),
});

/**
 * Schema for getting a single customer
 */
export const getCustomerSchema = z.object({
    customer_id: z.number().int().positive(),
});

// Type exports
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type ListCustomersInput = z.infer<typeof listCustomersSchema>;
export type GetCustomerInput = z.infer<typeof getCustomerSchema>;
