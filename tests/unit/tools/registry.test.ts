/**
 * Tool Registry Tests
 * Tests for the MCP tool registration system
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ToolRegistry } from '../../../src/tools/registry.js';
import { BaseTool, ToolResult } from '../../../src/tools/base-tool.js';
import { z } from 'zod';

// Mock tool for testing
class MockTool extends BaseTool {
    name = 'mock_tool';
    description = 'A mock tool for testing';
    inputSchema = {
        type: 'object',
        properties: {
            value: { type: 'string' },
        },
    };

    protected zodSchema = z.object({
        value: z.string().optional(),
    });

    protected async run(input: unknown): Promise<unknown> {
        return { success: true, input };
    }
}

class AnotherMockTool extends BaseTool {
    name = 'another_tool';
    description = 'Another mock tool';
    inputSchema = { type: 'object', properties: {} };
    protected zodSchema = z.object({});

    protected async run(): Promise<unknown> {
        return { result: 'done' };
    }
}

describe('ToolRegistry', () => {
    let registry: ToolRegistry;

    beforeEach(() => {
        registry = new ToolRegistry();
    });

    describe('register', () => {
        it('should register a tool', () => {
            const tool = new MockTool();
            registry.register(tool);
            expect(registry.has('mock_tool')).toBe(true);
        });

        it('should allow overwriting an existing tool', () => {
            const tool1 = new MockTool();
            const tool2 = new MockTool();
            registry.register(tool1);
            registry.register(tool2);
            expect(registry.size()).toBe(1);
        });
    });

    describe('registerAll', () => {
        it('should register multiple tools', () => {
            registry.registerAll([new MockTool(), new AnotherMockTool()]);
            expect(registry.size()).toBe(2);
        });
    });

    describe('get', () => {
        it('should return registered tool', () => {
            const tool = new MockTool();
            registry.register(tool);
            expect(registry.get('mock_tool')).toBe(tool);
        });

        it('should return undefined for unknown tool', () => {
            expect(registry.get('unknown')).toBeUndefined();
        });
    });

    describe('has', () => {
        it('should return true for registered tool', () => {
            registry.register(new MockTool());
            expect(registry.has('mock_tool')).toBe(true);
        });

        it('should return false for unknown tool', () => {
            expect(registry.has('unknown')).toBe(false);
        });
    });

    describe('getAll', () => {
        it('should return all registered tools', () => {
            registry.registerAll([new MockTool(), new AnotherMockTool()]);
            const tools = registry.getAll();
            expect(tools).toHaveLength(2);
        });
    });

    describe('getToolNames', () => {
        it('should return all tool names', () => {
            registry.registerAll([new MockTool(), new AnotherMockTool()]);
            const names = registry.getToolNames();
            expect(names).toContain('mock_tool');
            expect(names).toContain('another_tool');
        });
    });

    describe('getToolDefinitions', () => {
        it('should return tool definitions for MCP protocol', () => {
            registry.register(new MockTool());
            const definitions = registry.getToolDefinitions();
            expect(definitions).toHaveLength(1);
            expect(definitions[0].name).toBe('mock_tool');
            expect(definitions[0].description).toBe('A mock tool for testing');
            expect(definitions[0].inputSchema).toBeDefined();
        });
    });

    describe('executeTool', () => {
        it('should execute registered tool', async () => {
            registry.register(new MockTool());
            const result = await registry.executeTool('mock_tool', { value: 'test' }, []);
            expect(result.isError).toBeFalsy();
            expect(result.content[0].text).toContain('success');
        });

        it('should return error for unknown tool', async () => {
            const result = await registry.executeTool('unknown', {}, []);
            expect(result.isError).toBe(true);
            expect(result.content[0].text).toContain('Unknown tool');
        });
    });

    describe('size', () => {
        it('should return correct count', () => {
            expect(registry.size()).toBe(0);
            registry.register(new MockTool());
            expect(registry.size()).toBe(1);
        });
    });

    describe('clear', () => {
        it('should remove all tools', () => {
            registry.registerAll([new MockTool(), new AnotherMockTool()]);
            registry.clear();
            expect(registry.size()).toBe(0);
        });
    });
});
