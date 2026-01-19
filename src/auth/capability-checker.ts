/**
 * WordPress Capability Checker
 * Maps MCP tools to required WordPress capabilities
 */

import { AuthorizationError } from '../utils/errors.js';
import { TOOL_CAPABILITIES } from '../config/wordpress.config.js';
import { logger } from '../utils/logger.js';

/**
 * Capability Checker Service
 * Validates that users have required WordPress capabilities before tool execution
 */
export class CapabilityChecker {
    private userCapabilities: Set<string>;

    constructor(capabilities: string[]) {
        this.userCapabilities = new Set(capabilities);
    }

    /**
     * Update user capabilities (e.g., after re-authentication)
     */
    updateCapabilities(capabilities: string[]): void {
        this.userCapabilities = new Set(capabilities);
    }

    /**
     * Check if user has a specific capability
     */
    hasCapability(capability: string): boolean {
        return this.userCapabilities.has(capability);
    }

    /**
     * Get the required capability for a tool
     */
    getRequiredCapability(toolName: string): string | undefined {
        return TOOL_CAPABILITIES[toolName];
    }

    /**
     * Check if user can execute a specific tool
     * Throws AuthorizationError if capability is missing
     */
    checkToolCapability(toolName: string): void {
        const requiredCapability = this.getRequiredCapability(toolName);

        if (!requiredCapability) {
            // Tool has no capability requirement (e.g., read-only public tools)
            logger.debug('Tool has no capability requirement', { tool: toolName });
            return;
        }

        if (!this.hasCapability(requiredCapability)) {
            logger.warn('User lacks required capability for tool', {
                tool: toolName,
                requiredCapability,
                userCapabilities: Array.from(this.userCapabilities),
            });

            throw new AuthorizationError(
                `Missing required capability '${requiredCapability}' for tool '${toolName}'`,
                { tool: toolName, requiredCapability }
            );
        }

        logger.debug('Capability check passed', {
            tool: toolName,
            capability: requiredCapability,
        });
    }

    /**
     * Check multiple capabilities at once
     * Returns list of missing capabilities
     */
    checkCapabilities(capabilities: string[]): string[] {
        return capabilities.filter((cap) => !this.hasCapability(cap));
    }

    /**
     * Get all user capabilities
     */
    getAllCapabilities(): string[] {
        return Array.from(this.userCapabilities);
    }

    /**
     * Get capabilities required for a list of tools
     */
    getRequiredCapabilitiesForTools(toolNames: string[]): string[] {
        const required = new Set<string>();

        for (const toolName of toolNames) {
            const cap = this.getRequiredCapability(toolName);
            if (cap) {
                required.add(cap);
            }
        }

        return Array.from(required);
    }

    /**
     * Check if user can execute any of the given tools
     * Returns list of tools user can execute
     */
    getExecutableTools(toolNames: string[]): string[] {
        return toolNames.filter((toolName) => {
            const requiredCap = this.getRequiredCapability(toolName);
            return !requiredCap || this.hasCapability(requiredCap);
        });
    }

    /**
     * Get tools user cannot execute due to missing capabilities
     */
    getRestrictedTools(toolNames: string[]): Array<{ tool: string; missingCapability: string }> {
        const restricted: Array<{ tool: string; missingCapability: string }> = [];

        for (const toolName of toolNames) {
            const requiredCap = this.getRequiredCapability(toolName);
            if (requiredCap && !this.hasCapability(requiredCap)) {
                restricted.push({
                    tool: toolName,
                    missingCapability: requiredCap,
                });
            }
        }

        return restricted;
    }
}
