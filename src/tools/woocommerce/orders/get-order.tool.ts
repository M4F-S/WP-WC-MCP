/**
 * Get Order Tool
 * Retrieves a single WooCommerce order by ID
 */

import { BaseTool } from '../../base-tool.js';
import { getOrderSchema, GetOrderInput } from '../../../validators/schemas/order.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class GetOrderTool extends BaseTool {
    name = 'get_order';
    description = 'Get details of a single WooCommerce order by its ID, including line items, billing, shipping, and payment info';

    inputSchema = {
        type: 'object',
        properties: {
            order_id: { type: 'number', description: 'The order ID to retrieve' },
        },
        required: ['order_id'],
    };

    protected zodSchema = getOrderSchema;
    protected requiredCapability = 'edit_shop_orders';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { order_id } = input as GetOrderInput;
        return await this.wcClient.getOrder(order_id);
    }
}
