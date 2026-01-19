/**
 * Create Product Tool
 * Creates a new WooCommerce product
 */

import { BaseTool } from '../../base-tool.js';
import { createProductSchema, CreateProductInput } from '../../../validators/schemas/product.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';
import { InputValidator } from '../../../validators/input-validator.js';
import { ValidationError } from '../../../utils/errors.js';

export class CreateProductTool extends BaseTool {
    name = 'create_product';
    description = 'Create a new WooCommerce product with name, price, description, and other attributes';

    inputSchema = {
        type: 'object',
        properties: {
            name: { type: 'string', description: 'Product name (required)' },
            type: {
                type: 'string',
                enum: ['simple', 'grouped', 'external', 'variable'],
                description: 'Product type (default: simple)'
            },
            status: {
                type: 'string',
                enum: ['draft', 'pending', 'private', 'publish'],
                description: 'Product status (default: publish)'
            },
            regular_price: { type: 'string', description: 'Regular price (e.g., "29.99")' },
            sale_price: { type: 'string', description: 'Sale price' },
            description: { type: 'string', description: 'Full product description' },
            short_description: { type: 'string', description: 'Short product description' },
            sku: { type: 'string', description: 'Stock keeping unit (unique identifier)' },
            manage_stock: { type: 'boolean', description: 'Enable stock management' },
            stock_quantity: { type: 'number', description: 'Stock quantity (if manage_stock is true)' },
            stock_status: {
                type: 'string',
                enum: ['instock', 'outofstock', 'onbackorder'],
                description: 'Stock status'
            },
            categories: {
                type: 'array',
                items: { type: 'object', properties: { id: { type: 'number' } } },
                description: 'Array of category objects with id'
            },
            images: {
                type: 'array',
                items: {
                    type: 'object',
                    properties: {
                        src: { type: 'string' },
                        alt: { type: 'string' }
                    }
                },
                description: 'Array of image objects with src URL and optional alt text'
            },
        },
        required: ['name'],
    };

    protected zodSchema = createProductSchema;
    protected requiredCapability = 'edit_products';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const data = input as CreateProductInput;

        // Validate image URLs for SSRF
        if (data.images) {
            for (const img of data.images) {
                if (!InputValidator.validateUrl(img.src)) {
                    throw new ValidationError(`Invalid or blocked image URL: ${img.src}`);
                }
            }
        }

        const product = await this.wcClient.createProduct(data);

        return {
            success: true,
            message: 'Product created successfully',
            product,
        };
    }
}
