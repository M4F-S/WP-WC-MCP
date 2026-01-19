/**
 * Create Refund Tool
 * Creates a refund for a WooCommerce order
 */

import { BaseTool } from '../../base-tool.js';
import { createRefundSchema, CreateRefundInput } from '../../../validators/schemas/order.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class CreateRefundTool extends BaseTool {
    name = 'create_refund';
    description = 'Create a refund for a WooCommerce order. Can refund full amount or specific line items.';

    inputSchema = {
        type: 'object',
        properties: {
            order_id: { type: 'number', description: 'The order ID to refund (required)' },
            amount: { type: 'string', description: 'Refund amount (e.g., "29.99")' },
            reason: { type: 'string', description: 'Reason for the refund' },
            refund_payment: { type: 'boolean', description: 'Process refund through payment gateway (default: true)' },
            restock_items: { type: 'boolean', description: 'Restock refunded items (default: true)' },
            line_items: {
                type: 'array',
                description: 'Specific line items to refund',
                items: {
                    type: 'object',
                    properties: {
                        id: { type: 'number', description: 'Line item ID' },
                        quantity: { type: 'number', description: 'Quantity to refund' },
                        refund_total: { type: 'string', description: 'Amount to refund for this item' },
                    },
                    required: ['id'],
                },
            },
        },
        required: ['order_id', 'amount'],
    };

    protected zodSchema = createRefundSchema;
    protected requiredCapability = 'edit_shop_orders';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { order_id, ...refundData } = input as CreateRefundInput;

        const refund = await this.wcClient.createRefund(order_id, refundData);

        return {
            success: true,
            message: `Refund created for order ${order_id}`,
            refund,
        };
    }
}
