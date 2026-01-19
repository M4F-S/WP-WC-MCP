/**
 * Product Validation Schemas
 * Zod schemas for WooCommerce product operations
 */

import { z } from 'zod';

// Base product fields
const productBaseSchema = z.object({
    name: z.string().min(1).max(200),
    type: z.enum(['simple', 'grouped', 'external', 'variable']).default('simple'),
    status: z.enum(['draft', 'pending', 'private', 'publish']).default('publish'),
    description: z.string().max(10000).optional(),
    short_description: z.string().max(500).optional(),
    sku: z
        .string()
        .max(100)
        .regex(/^[a-zA-Z0-9-_]*$/, 'SKU can only contain letters, numbers, hyphens, and underscores')
        .optional(),
    regular_price: z
        .string()
        .regex(/^\d+(\.\d{1,2})?$/, 'Must be a valid price (e.g., 29.99)')
        .optional(),
    sale_price: z
        .string()
        .regex(/^\d+(\.\d{1,2})?$/, 'Must be a valid price')
        .optional(),
    manage_stock: z.boolean().default(false),
    stock_quantity: z.number().int().min(0).optional(),
    stock_status: z.enum(['instock', 'outofstock', 'onbackorder']).optional(),
    weight: z.string().regex(/^\d+(\.\d+)?$/).optional(),
    dimensions: z
        .object({
            length: z.string().regex(/^\d+(\.\d+)?$/).optional(),
            width: z.string().regex(/^\d+(\.\d+)?$/).optional(),
            height: z.string().regex(/^\d+(\.\d+)?$/).optional(),
        })
        .optional(),
    categories: z
        .array(
            z.object({
                id: z.number().int().positive(),
            })
        )
        .optional(),
    tags: z
        .array(
            z.object({
                id: z.number().int().positive(),
            })
        )
        .optional(),
    images: z
        .array(
            z.object({
                src: z.string().url(),
                alt: z.string().max(200).optional(),
                name: z.string().max(200).optional(),
            })
        )
        .max(10)
        .optional(),
    virtual: z.boolean().optional(),
    downloadable: z.boolean().optional(),
    catalog_visibility: z.enum(['visible', 'catalog', 'search', 'hidden']).optional(),
    tax_status: z.enum(['taxable', 'shipping', 'none']).optional(),
    tax_class: z.string().max(50).optional(),
});

/**
 * Schema for creating a new product
 */
export const createProductSchema = productBaseSchema.extend({
    name: z.string().min(1, 'Product name is required').max(200),
});

/**
 * Schema for updating an existing product
 */
export const updateProductSchema = productBaseSchema.partial().extend({
    id: z.number().int().positive().optional(),
});

/**
 * Schema for listing products
 */
export const listProductsSchema = z.object({
    page: z.number().int().min(1).default(1),
    per_page: z.number().int().min(1).max(100).default(20),
    search: z.string().max(100).optional(),
    status: z.enum(['draft', 'pending', 'private', 'publish', 'any']).optional(),
    category: z.number().int().positive().optional(),
    tag: z.number().int().positive().optional(),
    sku: z.string().max(100).optional(),
    min_price: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
    max_price: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
    stock_status: z.enum(['instock', 'outofstock', 'onbackorder']).optional(),
    featured: z.boolean().optional(),
    on_sale: z.boolean().optional(),
    orderby: z.enum(['date', 'id', 'title', 'slug', 'price', 'popularity', 'rating']).default('date'),
    order: z.enum(['asc', 'desc']).default('desc'),
});

/**
 * Schema for getting a single product
 */
export const getProductSchema = z.object({
    product_id: z.number().int().positive(),
});

/**
 * Schema for deleting a product
 */
export const deleteProductSchema = z.object({
    product_id: z.number().int().positive(),
    force: z.boolean().default(false),
});

/**
 * Schema for bulk product updates
 */
export const bulkUpdateProductsSchema = z.object({
    update: z
        .array(
            z.object({
                id: z.number().int().positive(),
                regular_price: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
                sale_price: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
                stock_quantity: z.number().int().min(0).optional(),
                stock_status: z.enum(['instock', 'outofstock', 'onbackorder']).optional(),
                status: z.enum(['draft', 'pending', 'private', 'publish']).optional(),
            })
        )
        .max(50, 'Maximum 50 products per batch'),
});

// Type exports
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsInput = z.infer<typeof listProductsSchema>;
export type GetProductInput = z.infer<typeof getProductSchema>;
export type DeleteProductInput = z.infer<typeof deleteProductSchema>;
export type BulkUpdateProductsInput = z.infer<typeof bulkUpdateProductsSchema>;
