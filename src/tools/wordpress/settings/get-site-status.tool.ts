/**
 * Get Site Status Tool
 * Gets the WordPress/WooCommerce site status and health
 */

import { BaseTool } from '../../base-tool.js';
import { z } from 'zod';
import { WordPressAPIClient } from '../../../services/wordpress-api.service.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

const getSiteStatusSchema = z.object({});

export class GetSiteStatusTool extends BaseTool {
    name = 'get_site_status';
    description = 'Get WordPress and WooCommerce site status, including connection health and system information';

    inputSchema = {
        type: 'object',
        properties: {},
    };

    protected zodSchema = getSiteStatusSchema;
    protected requiredCapability = 'read';
    private wpClient: WordPressAPIClient;
    private wcClient: WooCommerceAPIClient;

    constructor(wpClient: WordPressAPIClient, wcClient: WooCommerceAPIClient) {
        super();
        this.wpClient = wpClient;
        this.wcClient = wcClient;
    }

    protected async run(_input: unknown): Promise<unknown> {
        // Check WordPress connection
        const wpHealthy = await this.wpClient.healthCheck();

        // Check WooCommerce connection
        const wcHealthy = await this.wcClient.healthCheck();

        // Get WooCommerce system status if available
        let wcSystemStatus = null;
        if (wcHealthy) {
            try {
                wcSystemStatus = await this.wcClient.getSystemStatus();
            } catch {
                // System status might require higher permissions
            }
        }

        return {
            status: wpHealthy && wcHealthy ? 'healthy' : 'degraded',
            wordpress: {
                connected: wpHealthy,
                circuitBreakerOpen: this.wpClient.isCircuitOpen(),
            },
            woocommerce: {
                connected: wcHealthy,
                circuitBreakerOpen: this.wcClient.isCircuitOpen(),
                systemStatus: wcSystemStatus,
            },
            timestamp: new Date().toISOString(),
        };
    }
}
