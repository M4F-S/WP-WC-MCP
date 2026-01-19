/**
 * Custom Error Classes with JSON-RPC 2.0 Error Codes
 * All errors include proper MCP-compatible error codes
 */

/**
 * Base MCP Error class
 * Extends Error with JSON-RPC 2.0 error code support
 */
export class MCPError extends Error {
    public readonly code: number;
    public readonly data?: Record<string, unknown>;

    constructor(message: string, code: number, data?: Record<string, unknown>) {
        super(message);
        this.name = 'MCPError';
        this.code = code;
        this.data = data;
        Error.captureStackTrace(this, this.constructor);
    }

    toJSON(): Record<string, unknown> {
        return {
            code: this.code,
            message: this.message,
            data: this.data,
        };
    }
}

/**
 * Validation Error (-32602: Invalid params)
 * Used when input validation fails
 */
export class ValidationError extends MCPError {
    constructor(message: string, data?: Record<string, unknown>) {
        super(message, -32602, data);
        this.name = 'ValidationError';
    }
}

/**
 * Authentication Error (-32000: Server error - Authentication)
 * Used when authentication fails
 */
export class AuthenticationError extends MCPError {
    constructor(message = 'Authentication failed', data?: Record<string, unknown>) {
        super(message, -32000, data);
        this.name = 'AuthenticationError';
    }
}

/**
 * Authorization Error (-32001: Server error - Authorization)
 * Used when user lacks required capabilities
 */
export class AuthorizationError extends MCPError {
    constructor(message = 'Insufficient permissions', data?: Record<string, unknown>) {
        super(message, -32001, data);
        this.name = 'AuthorizationError';
    }
}

/**
 * Not Found Error (-32002: Server error - Not Found)
 * Used when a resource doesn't exist
 */
export class NotFoundError extends MCPError {
    constructor(message = 'Resource not found', data?: Record<string, unknown>) {
        super(message, -32002, data);
        this.name = 'NotFoundError';
    }
}

/**
 * Conflict Error (-32003: Server error - Conflict)
 * Used when there's a resource conflict (e.g., duplicate SKU)
 */
export class ConflictError extends MCPError {
    constructor(message = 'Resource conflict', data?: Record<string, unknown>) {
        super(message, -32003, data);
        this.name = 'ConflictError';
    }
}

/**
 * Rate Limit Error (-32004: Server error - Rate Limit)
 * Used when rate limit is exceeded
 */
export class RateLimitError extends MCPError {
    public readonly retryAfter?: number;

    constructor(message = 'Rate limit exceeded', retryAfter?: number, data?: Record<string, unknown>) {
        super(message, -32004, { ...data, retryAfter });
        this.name = 'RateLimitError';
        this.retryAfter = retryAfter;
    }
}

/**
 * Timeout Error (-32005: Server error - Timeout)
 * Used when a request times out
 */
export class TimeoutError extends MCPError {
    constructor(message = 'Request timed out', data?: Record<string, unknown>) {
        super(message, -32005, data);
        this.name = 'TimeoutError';
    }
}

/**
 * WordPress API Error (-32603: Internal error)
 * Used for WordPress/WooCommerce API errors
 */
export class WordPressAPIError extends MCPError {
    public readonly wpCode?: string;
    public readonly wpStatus?: number;

    constructor(
        message: string,
        wpCode?: string,
        wpStatus?: number,
        data?: Record<string, unknown>
    ) {
        super(message, -32603, { ...data, wpCode, wpStatus });
        this.name = 'WordPressAPIError';
        this.wpCode = wpCode;
        this.wpStatus = wpStatus;
    }
}

/**
 * Circuit Breaker Open Error (-32006: Server error - Service Unavailable)
 * Used when circuit breaker is open
 */
export class CircuitBreakerOpenError extends MCPError {
    constructor(message = 'Service temporarily unavailable', data?: Record<string, unknown>) {
        super(message, -32006, data);
        this.name = 'CircuitBreakerOpenError';
    }
}

/**
 * JSON-RPC 2.0 Standard Error Codes
 */
export const ERROR_CODES = {
    PARSE_ERROR: -32700,
    INVALID_REQUEST: -32600,
    METHOD_NOT_FOUND: -32601,
    INVALID_PARAMS: -32602,
    INTERNAL_ERROR: -32603,
    // Custom server errors
    AUTHENTICATION_ERROR: -32000,
    AUTHORIZATION_ERROR: -32001,
    NOT_FOUND_ERROR: -32002,
    CONFLICT_ERROR: -32003,
    RATE_LIMIT_ERROR: -32004,
    TIMEOUT_ERROR: -32005,
    SERVICE_UNAVAILABLE: -32006,
} as const;

/**
 * Map HTTP status codes to MCP errors
 */
export function httpStatusToMCPError(status: number, message: string): MCPError {
    switch (status) {
        case 400:
            return new ValidationError(message);
        case 401:
            return new AuthenticationError(message);
        case 403:
            return new AuthorizationError(message);
        case 404:
            return new NotFoundError(message);
        case 409:
            return new ConflictError(message);
        case 429:
            return new RateLimitError(message);
        case 504:
            return new TimeoutError(message);
        default:
            return new WordPressAPIError(message, undefined, status);
    }
}

/**
 * Check if an error is an MCP error
 */
export function isMCPError(error: unknown): error is MCPError {
    return error instanceof MCPError;
}

/**
 * Create a safe error message for client responses
 * Hides internal details from external clients
 */
export function getSafeErrorMessage(error: unknown): string {
    if (error instanceof MCPError) {
        // For known errors, return their message
        return error.message;
    }
    // For unknown errors, return generic message
    return 'An internal error occurred';
}
