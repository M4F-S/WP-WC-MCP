/**
 * Add Order Note Tool
 * Adds a note to a WooCommerce order
 */

import { BaseTool } from '../../base-tool.js';
import { addOrderNoteSchema, AddOrderNoteInput } from '../../../validators/schemas/order.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class AddOrderNoteTool extends BaseTool {
    name = 'add_order_note';
    description = 'Add a note to a WooCommerce order. Can be private (admin only) or sent to customer.';

    inputSchema = {
        type: 'object',
        properties: {
            order_id: { type: 'number', description: 'The order ID (required)' },
            note: { type: 'string', description: 'The note content (required)' },
            customer_note: { type: 'boolean', description: 'Send note to customer via email (default: false)' },
        },
        required: ['order_id', 'note'],
    };

    protected zodSchema = addOrderNoteSchema;
    protected requiredCapability = 'edit_shop_orders';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { order_id, note, customer_note } = input as AddOrderNoteInput;

        const orderNote = await this.wcClient.addOrderNote(order_id, note, customer_note ?? false);

        return {
            success: true,
            message: customer_note
                ? `Note added and sent to customer for order ${order_id}`
                : `Private note added to order ${order_id}`,
            note: orderNote,
        };
    }
}
