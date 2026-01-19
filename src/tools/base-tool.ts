/**
 * Base Tool Class
 * Abstract class that all MCP tools extend
 */

import { ZodSchema } from 'zod';
import { ValidationError, AuthorizationError } from '../utils/errors.js';
import { InputValidator } from '../validators/input-validator.js';
import { logToolExecution } from '../utils/logger.js';
import { randomUUID } from 'crypto';

export interface ToolResult {
    content: Array<{ type: 'text'; text: string }>;
    isError?: boolean;
}

/**
 * Abstract base class for all MCP tools
 * Provides validation, capability checking, and error handling
 */
export abstract class BaseTool {
    abstract name: string;
    abstract description: string;
    abstract inputSchema: Record<string, unknown>;
    protected abstract zodSchema: ZodSchema;
    protected requiredCapability?: string;

    /**
     * Execute the tool with full validation pipeline
     */
    async execute(input: unknown, capabilities: string[]): Promise<ToolResult> {
        const executionId = randomUUID();
        const startTime = Date.now();

        logToolExecution(this.name, executionId, 'start');

        try {
            // 1. Validate input with Zod schema
            const validated = this.validateInput(input);

            // 2. Check WordPress capability
            if (this.requiredCapability && !capabilities.includes(this.requiredCapability)) {
                throw new AuthorizationError(
                    `Missing required capability '${this.requiredCapability}' for tool '${this.name}'`
                );
            }

            // 3. Execute tool-specific logic
            const result = await this.run(validated);

            const duration = Date.now() - startTime;
            logToolExecution(this.name, executionId, 'success', { duration });

            return {
                content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
            };
        } catch (error) {
            const duration = Date.now() - startTime;
            logToolExecution(this.name, executionId, 'error', {
                duration,
                error: error instanceof Error ? error.message : 'Unknown error',
            });

            return {
                content: [
                    {
                        type: 'text',
                        text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
                    },
                ],
                isError: true,
            };
        }
    }

    /**
     * Validate input against Zod schema and security checks
     */
    protected validateInput(input: unknown): unknown {
        // Parse with Zod
        const result = this.zodSchema.safeParse(input);
        if (!result.success) {
            const issues = result.error.issues
                .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
                .join('; ');
            throw new ValidationError(`Invalid input: ${issues}`);
        }

        // Additional security validation for all strings
        this.validateStringsRecursively(result.data);

        return result.data;
    }

    /**
     * Recursively validate all string fields for security issues
     */
    private validateStringsRecursively(obj: unknown): void {
        if (typeof obj === 'string') {
            const securityResult = InputValidator.validateInput(obj);
            if (!securityResult.valid) {
                throw new ValidationError(securityResult.reason ?? 'Invalid input detected');
            }
        } else if (Array.isArray(obj)) {
            for (const item of obj) {
                this.validateStringsRecursively(item);
            }
        } else if (typeof obj === 'object' && obj !== null) {
            for (const value of Object.values(obj)) {
                this.validateStringsRecursively(value);
            }
        }
    }

    /**
     * Abstract method to be implemented by each tool
     * Contains the actual tool logic
     */
    protected abstract run(input: unknown): Promise<unknown>;

    /**
     * Get JSON Schema for the tool (for MCP protocol)
     */
    getToolDefinition(): {
        name: string;
        description: string;
        inputSchema: Record<string, unknown>;
    } {
        return {
            name: this.name,
            description: this.description,
            inputSchema: this.inputSchema,
        };
    }
}
