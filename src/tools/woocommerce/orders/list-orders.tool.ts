/**
 * List Orders Tool
 * Lists WooCommerce orders with filtering and pagination
 */

import { BaseTool } from '../../base-tool.js';
import { listOrdersSchema, ListOrdersInput } from '../../../validators/schemas/order.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class ListOrdersTool extends BaseTool {
    name = 'list_orders';
    description = 'List WooCommerce orders with optional filtering by status, customer, date range, and pagination';

    inputSchema = {
        type: 'object',
        properties: {
            page: { type: 'number', description: 'Page number (default: 1)' },
            per_page: { type: 'number', description: 'Items per page (max: 100, default: 20)' },
            status: {
                type: 'string',
                enum: ['pending', 'processing', 'on-hold', 'completed', 'cancelled', 'refunded', 'failed', 'any'],
                description: 'Filter by order status'
            },
            customer: { type: 'number', description: 'Filter by customer ID' },
            after: { type: 'string', description: 'Filter orders after this date (ISO 8601 format)' },
            before: { type: 'string', description: 'Filter orders before this date (ISO 8601 format)' },
            order: { type: 'string', enum: ['asc', 'desc'], description: 'Sort order (default: desc)' },
        },
    };

    protected zodSchema = listOrdersSchema;
    protected requiredCapability = 'edit_shop_orders';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const params = input as ListOrdersInput;
        const orders = await this.wcClient.getOrders(params);

        return {
            orders,
            count: Array.isArray(orders) ? orders.length : 0,
            page: params.page ?? 1,
            per_page: params.per_page ?? 20,
        };
    }
}
