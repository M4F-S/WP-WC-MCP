/**
 * Delete Product Tool
 * Deletes a WooCommerce product by ID
 */

import { BaseTool } from '../../base-tool.js';
import { deleteProductSchema, DeleteProductInput } from '../../../validators/schemas/product.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class DeleteProductTool extends BaseTool {
    name = 'delete_product';
    description = 'Delete a WooCommerce product by ID. Use force=true to permanently delete instead of moving to trash.';

    inputSchema = {
        type: 'object',
        properties: {
            product_id: { type: 'number', description: 'The product ID to delete (required)' },
            force: { type: 'boolean', description: 'Force delete (bypass trash, default: false)' },
        },
        required: ['product_id'],
    };

    protected zodSchema = deleteProductSchema;
    protected requiredCapability = 'delete_products';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { product_id, force } = input as DeleteProductInput;

        await this.wcClient.deleteProduct(product_id, force ?? false);

        return {
            success: true,
            message: force
                ? `Product ${product_id} permanently deleted`
                : `Product ${product_id} moved to trash`,
            product_id,
        };
    }
}
