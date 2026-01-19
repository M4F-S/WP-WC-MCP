/**
 * List Customers Tool
 * Lists WooCommerce customers with filtering and pagination
 */

import { BaseTool } from '../../base-tool.js';
import { listCustomersSchema, ListCustomersInput } from '../../../validators/schemas/customer.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class ListCustomersTool extends BaseTool {
    name = 'list_customers';
    description = 'List WooCommerce customers with optional filtering by email, role, and search term';

    inputSchema = {
        type: 'object',
        properties: {
            page: { type: 'number', description: 'Page number (default: 1)' },
            per_page: { type: 'number', description: 'Items per page (max: 100, default: 20)' },
            search: { type: 'string', description: 'Search term to filter customers' },
            email: { type: 'string', description: 'Filter by exact email address' },
            role: { type: 'string', enum: ['all', 'customer', 'subscriber', 'administrator'], description: 'Filter by role' },
            order: { type: 'string', enum: ['asc', 'desc'], description: 'Sort order (default: desc)' },
        },
    };

    protected zodSchema = listCustomersSchema;
    protected requiredCapability = 'list_users';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const params = input as ListCustomersInput;
        const customers = await this.wcClient.getCustomers(params);

        return {
            customers,
            count: Array.isArray(customers) ? customers.length : 0,
            page: params.page ?? 1,
            per_page: params.per_page ?? 20,
        };
    }
}
