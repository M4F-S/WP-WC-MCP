/**
 * Base Tool Tests
 * Tests for the abstract base tool class
 */

import { describe, it, expect, vi } from 'vitest';
import { BaseTool, ToolResult } from '../../../src/tools/base-tool.js';
import { z } from 'zod';

// Concrete implementation for testing
class TestTool extends BaseTool {
    name = 'test_tool';
    description = 'A test tool';
    inputSchema = {
        type: 'object',
        properties: {
            name: { type: 'string' },
            count: { type: 'number' },
        },
        required: ['name'],
    };

    protected zodSchema = z.object({
        name: z.string().min(1),
        count: z.number().optional(),
    });

    constructor(private shouldFail = false) {
        super();
    }

    protected async run(input: unknown): Promise<unknown> {
        if (this.shouldFail) {
            throw new Error('Tool execution failed');
        }
        return { processed: input };
    }
}

class CapabilityTool extends BaseTool {
    name = 'capability_tool';
    description = 'Tool requiring capability';
    inputSchema = { type: 'object', properties: {} };
    protected zodSchema = z.object({});
    protected requiredCapability = 'edit_posts';

    protected async run(): Promise<unknown> {
        return { success: true };
    }
}

describe('BaseTool', () => {
    describe('execute', () => {
        it('should execute with valid input', async () => {
            const tool = new TestTool();
            const result = await tool.execute({ name: 'test' }, []);

            expect(result.isError).toBeFalsy();
            expect(result.content[0].text).toContain('processed');
        });

        it('should return error for invalid input', async () => {
            const tool = new TestTool();
            const result = await tool.execute({ name: '' }, []); // empty name fails min(1)

            expect(result.isError).toBe(true);
            expect(result.content[0].text).toContain('Error');
        });

        it('should return error for missing required field', async () => {
            const tool = new TestTool();
            const result = await tool.execute({}, []); // missing name

            expect(result.isError).toBe(true);
        });

        it('should catch and return execution errors', async () => {
            const tool = new TestTool(true); // shouldFail = true
            const result = await tool.execute({ name: 'test' }, []);

            expect(result.isError).toBe(true);
            expect(result.content[0].text).toContain('Tool execution failed');
        });
    });

    describe('capability checking', () => {
        it('should allow execution with required capability', async () => {
            const tool = new CapabilityTool();
            const result = await tool.execute({}, ['edit_posts', 'read']);

            expect(result.isError).toBeFalsy();
        });

        it('should deny execution without required capability', async () => {
            const tool = new CapabilityTool();
            const result = await tool.execute({}, ['read']);

            expect(result.isError).toBe(true);
            expect(result.content[0].text).toContain('Missing required capability');
        });
    });

    describe('security validation', () => {
        it('should detect SQL injection in inputs', async () => {
            const tool = new TestTool();
            const result = await tool.execute(
                { name: "'; DROP TABLE users--" },
                []
            );

            expect(result.isError).toBe(true);
        });

        it('should detect XSS in inputs', async () => {
            const tool = new TestTool();
            const result = await tool.execute(
                { name: '<script>alert(1)</script>' },
                []
            );

            expect(result.isError).toBe(true);
        });
    });

    describe('getToolDefinition', () => {
        it('should return MCP-compatible definition', () => {
            const tool = new TestTool();
            const def = tool.getToolDefinition();

            expect(def.name).toBe('test_tool');
            expect(def.description).toBe('A test tool');
            expect(def.inputSchema).toEqual({
                type: 'object',
                properties: {
                    name: { type: 'string' },
                    count: { type: 'number' },
                },
                required: ['name'],
            });
        });
    });
});
