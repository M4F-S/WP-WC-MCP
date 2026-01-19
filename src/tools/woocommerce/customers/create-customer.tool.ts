/**
 * Create Customer Tool
 * Creates a new WooCommerce customer
 */

import { BaseTool } from '../../base-tool.js';
import { createCustomerSchema, CreateCustomerInput } from '../../../validators/schemas/customer.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class CreateCustomerTool extends BaseTool {
    name = 'create_customer';
    description = 'Create a new WooCommerce customer with email, name, and optional billing/shipping addresses';

    inputSchema = {
        type: 'object',
        properties: {
            email: { type: 'string', description: 'Customer email address (required)' },
            first_name: { type: 'string', description: 'First name' },
            last_name: { type: 'string', description: 'Last name' },
            username: { type: 'string', description: 'Username (auto-generated if not provided)' },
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
                    country: { type: 'string', description: '2-letter ISO country code' },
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
        required: ['email'],
    };

    protected zodSchema = createCustomerSchema;
    protected requiredCapability = 'create_users';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const data = input as CreateCustomerInput;
        const customer = await this.wcClient.createCustomer(data);

        return {
            success: true,
            message: 'Customer created successfully',
            customer,
        };
    }
}
