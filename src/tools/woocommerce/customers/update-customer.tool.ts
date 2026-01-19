/**
 * Update Customer Tool
 * Updates an existing WooCommerce customer
 */

import { BaseTool } from '../../base-tool.js';
import { updateCustomerSchema, UpdateCustomerInput } from '../../../validators/schemas/customer.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class UpdateCustomerTool extends BaseTool {
    name = 'update_customer';
    description = 'Update an existing WooCommerce customer by ID';

    inputSchema = {
        type: 'object',
        properties: {
            customer_id: { type: 'number', description: 'The customer ID to update (required)' },
            email: { type: 'string', description: 'Email address' },
            first_name: { type: 'string', description: 'First name' },
            last_name: { type: 'string', description: 'Last name' },
            billing: {
                type: 'object',
                description: 'Billing address',
                properties: {
                    first_name: { type: 'string' },
                    last_name: { type: 'string' },
                    company: { type: 'string' },
                    address_1: { type: 'string' },
                    address_2: { type: 'string' },
                    city: { type: 'string' },
                    state: { type: 'string' },
                    postcode: { type: 'string' },
                    country: { type: 'string' },
                    phone: { type: 'string' },
                },
            },
            shipping: {
                type: 'object',
                description: 'Shipping address',
                properties: {
                    first_name: { type: 'string' },
                    last_name: { type: 'string' },
                    company: { type: 'string' },
                    address_1: { type: 'string' },
                    address_2: { type: 'string' },
                    city: { type: 'string' },
                    state: { type: 'string' },
                    postcode: { type: 'string' },
                    country: { type: 'string' },
                },
            },
        },
        required: ['customer_id'],
    };

    protected zodSchema = updateCustomerSchema;
    protected requiredCapability = 'edit_users';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { customer_id, ...updateData } = input as UpdateCustomerInput;
        const customer = await this.wcClient.updateCustomer(customer_id, updateData);

        return {
            success: true,
            message: `Customer ${customer_id} updated successfully`,
            customer,
        };
    }
}
