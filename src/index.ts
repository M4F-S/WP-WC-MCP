/**
 * WordPress/WooCommerce MCP Server
 * Entry point with full tool registration
 */

import { config } from 'dotenv';
import { environment } from './config/environment.js';
import { WordPressAuthenticator } from './auth/wordpress-auth.js';
import { CapabilityChecker } from './auth/capability-checker.js';
import { WordPressAPIClient } from './services/wordpress-api.service.js';
import { WooCommerceAPIClient } from './services/woocommerce-api.service.js';
import { ToolRegistry } from './tools/registry.js';
import { MCPServer } from './server.js';
import { logger } from './utils/logger.js';

// WooCommerce Product Tools
import {
    ListProductsTool,
    GetProductTool,
    CreateProductTool,
    UpdateProductTool,
    DeleteProductTool,
    BulkUpdateProductsTool,
} from './tools/woocommerce/products/index.js';

// WooCommerce Order Tools
import {
    ListOrdersTool,
    GetOrderTool,
    UpdateOrderStatusTool,
    CreateRefundTool,
    AddOrderNoteTool,
} from './tools/woocommerce/orders/index.js';

// WooCommerce Customer Tools
import {
    ListCustomersTool,
    GetCustomerTool,
    CreateCustomerTool,
    UpdateCustomerTool,
} from './tools/woocommerce/customers/index.js';

// WordPress Post Tools
import {
    ListPostsTool,
    CreatePostTool,
    UpdatePostTool,
    DeletePostTool,
} from './tools/wordpress/posts/index.js';

// WordPress Settings Tools
import {
    GetSiteSettingsTool,
    UpdateSiteTitleTool,
    GetSiteStatusTool,
} from './tools/wordpress/settings/index.js';

// Load environment variables
config();

/**
 * Register all MCP tools
 */
function registerTools(
    registry: ToolRegistry,
    wpClient: WordPressAPIClient,
    wcClient: WooCommerceAPIClient
): void {
    // WooCommerce Product Tools (6)
    registry.register(new ListProductsTool(wcClient));
    registry.register(new GetProductTool(wcClient));
    registry.register(new CreateProductTool(wcClient));
    registry.register(new UpdateProductTool(wcClient));
    registry.register(new DeleteProductTool(wcClient));
    registry.register(new BulkUpdateProductsTool(wcClient));

    // WooCommerce Order Tools (5)
    registry.register(new ListOrdersTool(wcClient));
    registry.register(new GetOrderTool(wcClient));
    registry.register(new UpdateOrderStatusTool(wcClient));
    registry.register(new CreateRefundTool(wcClient));
    registry.register(new AddOrderNoteTool(wcClient));

    // WooCommerce Customer Tools (4)
    registry.register(new ListCustomersTool(wcClient));
    registry.register(new GetCustomerTool(wcClient));
    registry.register(new CreateCustomerTool(wcClient));
    registry.register(new UpdateCustomerTool(wcClient));

    // WordPress Post Tools (4)
    registry.register(new ListPostsTool(wpClient));
    registry.register(new CreatePostTool(wpClient));
    registry.register(new UpdatePostTool(wpClient));
    registry.register(new DeletePostTool(wpClient));

    // WordPress Settings Tools (3)
    registry.register(new GetSiteSettingsTool(wpClient));
    registry.register(new UpdateSiteTitleTool(wpClient));
    registry.register(new GetSiteStatusTool(wpClient, wcClient));
}

/**
 * Main entry point
 */
async function main(): Promise<void> {
    logger.info('Starting WordPress/WooCommerce MCP Server');

    try {
        // 1. Validate environment configuration
        logger.info('Validating environment configuration');
        const envConfig = environment.initialize();
        logger.info('Environment configuration validated');

        // 2. Initialize WordPress authentication
        logger.info('Initializing WordPress authentication');
        const authenticator = new WordPressAuthenticator({
            url: envConfig.WORDPRESS_URL,
            username: envConfig.WORDPRESS_USERNAME,
            appPassword: envConfig.WORDPRESS_APP_PASSWORD,
            timeout: envConfig.REQUEST_TIMEOUT,
        });

        const authState = await authenticator.initialize();
        logger.info('WordPress authentication successful', {
            userId: authState.userId,
            capabilityCount: authState.capabilities.length,
        });

        // 3. Initialize capability checker
        const _capabilityChecker = new CapabilityChecker(authState.capabilities);

        // 4. Initialize API clients
        logger.info('Initializing API clients');
        const wpClient = new WordPressAPIClient({
            baseUrl: envConfig.WORDPRESS_URL,
            username: envConfig.WORDPRESS_USERNAME,
            appPassword: envConfig.WORDPRESS_APP_PASSWORD,
            timeout: envConfig.REQUEST_TIMEOUT,
        });

        const wcClient = new WooCommerceAPIClient({
            baseUrl: envConfig.WORDPRESS_URL,
            username: envConfig.WORDPRESS_USERNAME,
            appPassword: envConfig.WORDPRESS_APP_PASSWORD,
            timeout: envConfig.REQUEST_TIMEOUT,
        });

        // 5. Initialize tool registry and register all tools
        logger.info('Initializing tool registry');
        const registry = new ToolRegistry();
        registerTools(registry, wpClient, wcClient);
        logger.info(`Registered ${registry.size()} tools`);

        // 6. Start MCP server
        logger.info('Starting MCP server');
        const server = new MCPServer(registry, authState.capabilities);

        // Handle graceful shutdown
        const shutdown = async (): Promise<void> => {
            logger.info('Shutting down MCP server');
            await server.stop();
            process.exit(0);
        };

        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);

        await server.start();
        logger.info('MCP server is running');
    } catch (error) {
        logger.error('Failed to start MCP server', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        process.exit(1);
    }
}

// Run the server
main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
