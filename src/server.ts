/**
 * MCP Server Implementation
 * Main server class using the official MCP SDK
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
    ListToolsRequestSchema,
    CallToolRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { ToolRegistry } from './tools/registry.js';
import { logger } from './utils/logger.js';
import { RateLimiter } from './services/rate-limiter.service.js';
import { RateLimitError } from './utils/errors.js';

interface MCPServerConfig {
    name: string;
    version: string;
}

/**
 * MCP Server
 * Implements the Model Context Protocol for WordPress/WooCommerce
 */
export class MCPServer {
    private server: Server;
    private registry: ToolRegistry;
    private rateLimiter: RateLimiter;
    private userCapabilities: string[];
    private isRunning = false;

    constructor(
        registry: ToolRegistry,
        capabilities: string[],
        config: MCPServerConfig = { name: 'wordpress-woocommerce-mcp', version: '1.0.0' }
    ) {
        this.registry = registry;
        this.userCapabilities = capabilities;
        this.rateLimiter = new RateLimiter({
            maxTokens: 100,
            refillRate: 1,
            refillInterval: 600, // 100 requests per minute
        });

        this.server = new Server(
            {
                name: config.name,
                version: config.version,
            },
            {
                capabilities: {
                    tools: {},
                },
            }
        );

        this.setupHandlers();
    }

    /**
     * Set up MCP protocol handlers
     */
    private setupHandlers(): void {
        // Handle list_tools request
        this.server.setRequestHandler(ListToolsRequestSchema, async () => {
            logger.debug('Handling list_tools request');
            return {
                tools: this.registry.getToolDefinitions(),
            };
        });

        // Handle call_tool request
        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            const { name, arguments: args } = request.params;

            logger.info('Handling call_tool request', { tool: name });

            // Check rate limit
            const rateResult = await this.rateLimiter.checkLimit('global');
            if (!rateResult.allowed) {
                logger.warn('Rate limit exceeded', { retryAfter: rateResult.retryAfter });
                throw new RateLimitError(
                    `Rate limit exceeded. Please retry after ${rateResult.retryAfter} seconds.`,
                    rateResult.retryAfter
                );
            }

            // Execute the tool and return MCP-compatible result
            const result = await this.registry.executeTool(name, args, this.userCapabilities);
            return {
                content: result.content as Array<{ type: "text"; text: string }>,
                isError: result.isError,
            };
        });
    }

    /**
     * Update user capabilities (e.g., after re-authentication)
     */
    updateCapabilities(capabilities: string[]): void {
        this.userCapabilities = capabilities;
        logger.info('User capabilities updated', { count: capabilities.length });
    }

    /**
     * Start the MCP server with stdio transport
     */
    async start(): Promise<void> {
        if (this.isRunning) {
            logger.warn('Server is already running');
            return;
        }

        logger.info('Starting MCP server');
        const transport = new StdioServerTransport();
        await this.server.connect(transport);
        this.isRunning = true;
        logger.info('MCP server started successfully', {
            toolCount: this.registry.size(),
        });
    }

    /**
     * Stop the MCP server
     */
    async stop(): Promise<void> {
        if (!this.isRunning) {
            logger.warn('Server is not running');
            return;
        }

        logger.info('Stopping MCP server');
        await this.server.close();
        this.rateLimiter.destroy();
        this.isRunning = false;
        logger.info('MCP server stopped');
    }

    /**
     * Check if server is running
     */
    isServerRunning(): boolean {
        return this.isRunning;
    }

    /**
     * Get rate limiter stats
     */
    getRateLimiterStats(): { bucketCount: number } {
        return this.rateLimiter.getStats();
    }
}
