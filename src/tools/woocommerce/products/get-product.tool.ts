/**
 * Get Product Tool
 * Retrieves a single WooCommerce product by ID
 */

import { BaseTool } from '../../base-tool.js';
import { getProductSchema, GetProductInput } from '../../../validators/schemas/product.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class GetProductTool extends BaseTool {
    name = 'get_product';
    description = 'Get details of a single WooCommerce product by its ID';

    inputSchema = {
        type: 'object',
        properties: {
            product_id: { type: 'number', description: 'The product ID to retrieve' },
        },
        required: ['product_id'],
    };

    protected zodSchema = getProductSchema;
    protected requiredCapability = 'read';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { product_id } = input as GetProductInput;
        return await this.wcClient.getProduct(product_id);
    }
}
