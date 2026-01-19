/**
 * Update Product Tool
 * Updates an existing WooCommerce product
 */

import { BaseTool } from '../../base-tool.js';
import { updateProductSchema, UpdateProductInput } from '../../../validators/schemas/product.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';
import { InputValidator } from '../../../validators/input-validator.js';
import { ValidationError } from '../../../utils/errors.js';
import { z } from 'zod';

// Extended schema that includes product_id
const updateProductWithIdSchema = updateProductSchema.extend({
    product_id: z.number().int().positive(),
});

type UpdateProductWithIdInput = z.infer<typeof updateProductWithIdSchema>;

export class UpdateProductTool extends BaseTool {
    name = 'update_product';
    description = 'Update an existing WooCommerce product by ID';

    inputSchema = {
        type: 'object',
        properties: {
            product_id: { type: 'number', description: 'The product ID to update (required)' },
            name: { type: 'string', description: 'Product name' },
            regular_price: { type: 'string', description: 'Regular price' },
            sale_price: { type: 'string', description: 'Sale price' },
            description: { type: 'string', description: 'Full product description' },
            short_description: { type: 'string', description: 'Short product description' },
            status: {
                type: 'string',
                enum: ['draft', 'pending', 'private', 'publish'],
                description: 'Product status'
            },
            sku: { type: 'string', description: 'Stock keeping unit' },
            manage_stock: { type: 'boolean', description: 'Enable stock management' },
            stock_quantity: { type: 'number', description: 'Stock quantity' },
            stock_status: {
                type: 'string',
                enum: ['instock', 'outofstock', 'onbackorder'],
                description: 'Stock status'
            },
            categories: {
                type: 'array',
                items: { type: 'object', properties: { id: { type: 'number' } } },
                description: 'Array of category objects'
            },
            images: {
                type: 'array',
                items: { type: 'object', properties: { src: { type: 'string' }, alt: { type: 'string' } } },
                description: 'Array of image objects'
            },
        },
        required: ['product_id'],
    };

    protected zodSchema = updateProductWithIdSchema;
    protected requiredCapability = 'edit_products';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { product_id, ...updateData } = input as UpdateProductWithIdInput;

        // Validate image URLs for SSRF
        if (updateData.images) {
            for (const img of updateData.images) {
                if (!InputValidator.validateUrl(img.src)) {
                    throw new ValidationError(`Invalid or blocked image URL: ${img.src}`);
                }
            }
        }

        const product = await this.wcClient.updateProduct(product_id, updateData);

        return {
            success: true,
            message: `Product ${product_id} updated successfully`,
            product,
        };
    }
}
