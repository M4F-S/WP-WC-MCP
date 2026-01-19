/**
 * Update Order Status Tool
 * Updates the status of a WooCommerce order
 */

import { BaseTool } from '../../base-tool.js';
import { updateOrderStatusSchema, UpdateOrderStatusInput, isValidStatusTransition } from '../../../validators/schemas/order.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';
import { ValidationError } from '../../../utils/errors.js';

export class UpdateOrderStatusTool extends BaseTool {
    name = 'update_order_status';
    description = 'Update the status of a WooCommerce order (e.g., pending → processing → completed)';

    inputSchema = {
        type: 'object',
        properties: {
            order_id: { type: 'number', description: 'The order ID to update (required)' },
            status: {
                type: 'string',
                enum: ['pending', 'processing', 'on-hold', 'completed', 'cancelled', 'refunded', 'failed'],
                description: 'The new order status (required)'
            },
        },
        required: ['order_id', 'status'],
    };

    protected zodSchema = updateOrderStatusSchema;
    protected requiredCapability = 'edit_shop_orders';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { order_id, status } = input as UpdateOrderStatusInput;

        // Get current order to check status transition
        const currentOrder = await this.wcClient.getOrder(order_id) as { status: string };
        const currentStatus = currentOrder.status;

        // Validate status transition
        if (!isValidStatusTransition(currentStatus, status)) {
            throw new ValidationError(
                `Invalid status transition from '${currentStatus}' to '${status}'`
            );
        }

        const updatedOrder = await this.wcClient.updateOrder(order_id, { status });

        return {
            success: true,
            message: `Order ${order_id} status updated from '${currentStatus}' to '${status}'`,
            order: updatedOrder,
        };
    }
}
