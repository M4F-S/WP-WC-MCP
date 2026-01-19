/**
 * Authentication Type Definitions
 */

/**
 * Configuration for WordPress authentication
 */
export interface AuthConfig {
    url: string;
    username: string;
    appPassword: string;
    timeout: number;
}

/**
 * WordPress user capabilities object
 */
export interface UserCapabilities {
    [capability: string]: boolean;
}

/**
 * Current authentication state
 */
export interface AuthenticationState {
    isAuthenticated: boolean;
    userId?: number;
    username?: string;
    displayName?: string;
    email?: string;
    capabilities: string[];
    roles?: string[];
    authenticatedAt?: Date;
    expiresAt?: Date;
}

/**
 * Circuit breaker state
 */
export type CircuitBreakerState = 'closed' | 'open' | 'half-open';

/**
 * Circuit breaker configuration
 */
export interface CircuitBreakerConfig {
    failureThreshold: number;
    resetTimeout: number;
    halfOpenRequests: number;
}

/**
 * Result of an authentication attempt
 */
export interface AuthResult {
    success: boolean;
    state: AuthenticationState;
    error?: string;
}

/**
 * WordPress user data from REST API
 */
export interface WordPressUser {
    id: number;
    username: string;
    name: string;
    email?: string;
    roles?: string[];
    capabilities?: UserCapabilities;
    extra_capabilities?: UserCapabilities;
}

/**
 * JWT token payload (for future JWT support)
 */
export interface JWTPayload {
    iss: string;
    iat: number;
    exp: number;
    user_id: number;
    username: string;
}
