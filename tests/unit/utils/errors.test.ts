/**
 * Error Classes Tests
 * Tests for custom MCP error classes
 */

import { describe, it, expect } from 'vitest';
import {
    MCPError,
    ValidationError,
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    RateLimitError,
    TimeoutError,
    WordPressAPIError,
    CircuitBreakerOpenError,
    ERROR_CODES,
    httpStatusToMCPError,
    isMCPError,
    getSafeErrorMessage,
} from '../../../src/utils/errors.js';

describe('Error Classes', () => {
    describe('MCPError', () => {
        it('should create error with code and message', () => {
            const error = new MCPError('Test error', -32600);
            expect(error.message).toBe('Test error');
            expect(error.code).toBe(-32600);
            expect(error.name).toBe('MCPError');
        });

        it('should include optional data', () => {
            const error = new MCPError('Test', -32600, { detail: 'extra' });
            expect(error.data).toEqual({ detail: 'extra' });
        });

        it('should serialize to JSON', () => {
            const error = new MCPError('Test', -32600, { key: 'value' });
            const json = error.toJSON();
            expect(json.code).toBe(-32600);
            expect(json.message).toBe('Test');
            expect(json.data).toEqual({ key: 'value' });
        });
    });

    describe('ValidationError', () => {
        it('should use INVALID_PARAMS code', () => {
            const error = new ValidationError('Invalid input');
            expect(error.code).toBe(ERROR_CODES.INVALID_PARAMS);
            expect(error.name).toBe('ValidationError');
        });
    });

    describe('AuthenticationError', () => {
        it('should use AUTHENTICATION_ERROR code', () => {
            const error = new AuthenticationError();
            expect(error.code).toBe(ERROR_CODES.AUTHENTICATION_ERROR);
            expect(error.message).toBe('Authentication failed');
        });

        it('should accept custom message', () => {
            const error = new AuthenticationError('Invalid token');
            expect(error.message).toBe('Invalid token');
        });
    });

    describe('AuthorizationError', () => {
        it('should use AUTHORIZATION_ERROR code', () => {
            const error = new AuthorizationError();
            expect(error.code).toBe(ERROR_CODES.AUTHORIZATION_ERROR);
            expect(error.message).toBe('Insufficient permissions');
        });
    });

    describe('NotFoundError', () => {
        it('should use NOT_FOUND_ERROR code', () => {
            const error = new NotFoundError('Product not found');
            expect(error.code).toBe(ERROR_CODES.NOT_FOUND_ERROR);
        });
    });

    describe('RateLimitError', () => {
        it('should include retryAfter', () => {
            const error = new RateLimitError('Too many requests', 60);
            expect(error.retryAfter).toBe(60);
            expect(error.code).toBe(ERROR_CODES.RATE_LIMIT_ERROR);
        });
    });

    describe('TimeoutError', () => {
        it('should use TIMEOUT_ERROR code', () => {
            const error = new TimeoutError();
            expect(error.code).toBe(ERROR_CODES.TIMEOUT_ERROR);
        });
    });

    describe('WordPressAPIError', () => {
        it('should include WP-specific properties', () => {
            const error = new WordPressAPIError('WP Error', 'rest_forbidden', 403);
            expect(error.wpCode).toBe('rest_forbidden');
            expect(error.wpStatus).toBe(403);
        });
    });

    describe('CircuitBreakerOpenError', () => {
        it('should use SERVICE_UNAVAILABLE code', () => {
            const error = new CircuitBreakerOpenError();
            expect(error.code).toBe(ERROR_CODES.SERVICE_UNAVAILABLE);
        });
    });
});

describe('Error Utilities', () => {
    describe('httpStatusToMCPError', () => {
        it('should map 400 to ValidationError', () => {
            const error = httpStatusToMCPError(400, 'Bad request');
            expect(error).toBeInstanceOf(ValidationError);
        });

        it('should map 401 to AuthenticationError', () => {
            const error = httpStatusToMCPError(401, 'Unauthorized');
            expect(error).toBeInstanceOf(AuthenticationError);
        });

        it('should map 403 to AuthorizationError', () => {
            const error = httpStatusToMCPError(403, 'Forbidden');
            expect(error).toBeInstanceOf(AuthorizationError);
        });

        it('should map 404 to NotFoundError', () => {
            const error = httpStatusToMCPError(404, 'Not found');
            expect(error).toBeInstanceOf(NotFoundError);
        });

        it('should map 429 to RateLimitError', () => {
            const error = httpStatusToMCPError(429, 'Too many requests');
            expect(error).toBeInstanceOf(RateLimitError);
        });

        it('should map 504 to TimeoutError', () => {
            const error = httpStatusToMCPError(504, 'Gateway timeout');
            expect(error).toBeInstanceOf(TimeoutError);
        });

        it('should map unknown to WordPressAPIError', () => {
            const error = httpStatusToMCPError(500, 'Server error');
            expect(error).toBeInstanceOf(WordPressAPIError);
        });
    });

    describe('isMCPError', () => {
        it('should return true for MCP errors', () => {
            expect(isMCPError(new MCPError('Test', -32600))).toBe(true);
            expect(isMCPError(new ValidationError('Test'))).toBe(true);
        });

        it('should return false for regular errors', () => {
            expect(isMCPError(new Error('Test'))).toBe(false);
            expect(isMCPError('string error')).toBe(false);
        });
    });

    describe('getSafeErrorMessage', () => {
        it('should return message for MCP errors', () => {
            const error = new ValidationError('Invalid product name');
            expect(getSafeErrorMessage(error)).toBe('Invalid product name');
        });

        it('should return generic message for unknown errors', () => {
            expect(getSafeErrorMessage(new Error('Internal details'))).toBe('An internal error occurred');
            expect(getSafeErrorMessage('string error')).toBe('An internal error occurred');
        });
    });
});
