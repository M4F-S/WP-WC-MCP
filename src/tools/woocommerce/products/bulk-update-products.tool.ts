/**
 * Bulk Update Products Tool
 * Updates multiple WooCommerce products in a single batch operation
 */

import { BaseTool } from '../../base-tool.js';
import { bulkUpdateProductsSchema, BulkUpdateProductsInput } from '../../../validators/schemas/product.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class BulkUpdateProductsTool extends BaseTool {
    name = 'bulk_update_products';
    description = 'Update multiple WooCommerce products in a single batch operation (max 50 products per batch)';

    inputSchema = {
        type: 'object',
        properties: {
            update: {
                type: 'array',
                description: 'Array of products to update (max 50)',
                items: {
                    type: 'object',
                    properties: {
                        id: { type: 'number', description: 'Product ID (required)' },
                        regular_price: { type: 'string', description: 'New regular price' },
                        sale_price: { type: 'string', description: 'New sale price' },
                        stock_quantity: { type: 'number', description: 'New stock quantity' },
                        stock_status: {
                            type: 'string',
                            enum: ['instock', 'outofstock', 'onbackorder'],
                            description: 'New stock status'
                        },
                        status: {
                            type: 'string',
                            enum: ['draft', 'pending', 'private', 'publish'],
                            description: 'New product status'
                        },
                    },
                    required: ['id'],
                },
            },
        },
        required: ['update'],
    };

    protected zodSchema = bulkUpdateProductsSchema;
    protected requiredCapability = 'edit_products';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { update } = input as BulkUpdateProductsInput;

        const result = await this.wcClient.batchProducts({ update });

        return {
            success: true,
            message: `Batch update completed for ${update.length} products`,
            result,
        };
    }
}
