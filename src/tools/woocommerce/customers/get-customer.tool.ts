/**
 * Get Customer Tool
 * Retrieves a single WooCommerce customer by ID
 */

import { BaseTool } from '../../base-tool.js';
import { getCustomerSchema, GetCustomerInput } from '../../../validators/schemas/customer.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class GetCustomerTool extends BaseTool {
    name = 'get_customer';
    description = 'Get details of a single WooCommerce customer by ID, including billing and shipping addresses';

    inputSchema = {
        type: 'object',
        properties: {
            customer_id: { type: 'number', description: 'The customer ID to retrieve' },
        },
        required: ['customer_id'],
    };

    protected zodSchema = getCustomerSchema;
    protected requiredCapability = 'list_users';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { customer_id } = input as GetCustomerInput;
        return await this.wcClient.getCustomer(customer_id);
    }
}
