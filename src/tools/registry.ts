/**
 * Tool Registry
 * Manages registration and discovery of MCP tools
 */

import { BaseTool, ToolResult } from './base-tool.js';
import { logger } from '../utils/logger.js';

/**
 * Registry for managing MCP tools
 */
export class ToolRegistry {
    private tools = new Map<string, BaseTool>();

    /**
     * Register a tool with the registry
     */
    register(tool: BaseTool): void {
        if (this.tools.has(tool.name)) {
            logger.warn(`Tool ${tool.name} already registered, overwriting`);
        }
        this.tools.set(tool.name, tool);
        logger.debug(`Registered tool: ${tool.name}`);
    }

    /**
     * Register multiple tools at once
     */
    registerAll(tools: BaseTool[]): void {
        for (const tool of tools) {
            this.register(tool);
        }
    }

    /**
     * Get a tool by name
     */
    get(name: string): BaseTool | undefined {
        return this.tools.get(name);
    }

    /**
     * Check if a tool exists
     */
    has(name: string): boolean {
        return this.tools.has(name);
    }

    /**
     * Get all registered tools
     */
    getAll(): BaseTool[] {
        return Array.from(this.tools.values());
    }

    /**
     * Get all tool names
     */
    getToolNames(): string[] {
        return Array.from(this.tools.keys());
    }

    /**
     * Get tool definitions for MCP protocol
     */
    getToolDefinitions(): Array<{
        name: string;
        description: string;
        inputSchema: Record<string, unknown>;
    }> {
        return this.getAll().map((tool) => tool.getToolDefinition());
    }

    /**
     * Execute a tool by name
     */
    async executeTool(
        name: string,
        input: unknown,
        capabilities: string[]
    ): Promise<ToolResult> {
        const tool = this.get(name);

        if (!tool) {
            return {
                content: [{ type: 'text', text: `Unknown tool: ${name}` }],
                isError: true,
            };
        }

        return tool.execute(input, capabilities);
    }

    /**
     * Get number of registered tools
     */
    size(): number {
        return this.tools.size;
    }

    /**
     * Clear all registered tools
     */
    clear(): void {
        this.tools.clear();
    }
}
