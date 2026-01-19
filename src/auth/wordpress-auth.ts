/**
 * WordPress Authentication System
 * Implements Application Password authentication with circuit breaker pattern
 */

import axios, { AxiosInstance } from 'axios';
import { logger } from '../utils/logger.js';
import { AuthenticationError, CircuitBreakerOpenError } from '../utils/errors.js';
import { CIRCUIT_BREAKER_CONFIG } from '../config/security.config.js';

export interface AuthConfig {
    url: string;
    username: string;
    appPassword: string;
    timeout: number;
}

export interface UserCapabilities {
    [capability: string]: boolean;
}

export interface AuthenticationState {
    isAuthenticated: boolean;
    userId?: number;
    username?: string;
    displayName?: string;
    capabilities: string[];
    authenticatedAt?: Date;
}

type CircuitBreakerState = 'closed' | 'open' | 'half-open';

/**
 * WordPress Authenticator with Circuit Breaker Pattern
 */
export class WordPressAuthenticator {
    private config: AuthConfig;
    private client: AxiosInstance;
    private state: AuthenticationState = {
        isAuthenticated: false,
        capabilities: [],
    };

    // Circuit breaker state
    private circuitState: CircuitBreakerState = 'closed';
    private failureCount = 0;
    private lastFailureTime?: Date;
    private readonly maxFailures = CIRCUIT_BREAKER_CONFIG.failureThreshold;
    private readonly resetTimeout = CIRCUIT_BREAKER_CONFIG.resetTimeout;

    constructor(config: AuthConfig) {
        this.config = config;

        // Create Basic Auth header (never log this!)
        const auth = Buffer.from(`${config.username}:${config.appPassword}`).toString('base64');

        this.client = axios.create({
            baseURL: `${config.url}/wp-json/wp/v2`,
            timeout: config.timeout,
            headers: {
                'Authorization': `Basic ${auth}`,
                'Content-Type': 'application/json',
            },
        });
    }

    /**
     * Initialize authentication and fetch user capabilities
     */
    async initialize(): Promise<AuthenticationState> {
        this.checkCircuitBreaker();

        try {
            logger.info('Initializing WordPress authentication');

            // Test connection and get current user
            const response = await this.client.get('/users/me?context=edit');
            const user = response.data;

            // Extract capabilities from user data
            const capabilities = this.extractCapabilities(user.capabilities || {});

            this.state = {
                isAuthenticated: true,
                userId: user.id,
                username: user.username,
                displayName: user.name,
                capabilities,
                authenticatedAt: new Date(),
            };

            // Reset circuit breaker on success
            this.onSuccess();

            logger.info('WordPress authentication successful', {
                userId: user.id,
                username: user.username,
                capabilityCount: capabilities.length,
            });

            return this.state;
        } catch (error) {
            this.onFailure();

            if (axios.isAxiosError(error)) {
                if (error.response?.status === 401) {
                    throw new AuthenticationError('Invalid WordPress credentials');
                }
                if (error.response?.status === 403) {
                    throw new AuthenticationError('User account is not authorized');
                }
                throw new AuthenticationError(`WordPress API error: ${error.message}`);
            }

            throw new AuthenticationError('Failed to connect to WordPress');
        }
    }

    /**
     * Extract capability names from WordPress capability object
     */
    private extractCapabilities(capsObject: Record<string, boolean>): string[] {
        return Object.entries(capsObject)
            .filter(([, value]) => value === true)
            .map(([key]) => key);
    }

    /**
     * Generate Basic Auth header for API requests
     * NEVER log the return value of this method
     */
    generateBasicAuthHeader(): string {
        return `Basic ${Buffer.from(`${this.config.username}:${this.config.appPassword}`).toString('base64')}`;
    }

    /**
     * Check if user has a specific WordPress capability
     */
    hasCapability(capability: string): boolean {
        return this.state.capabilities.includes(capability);
    }

    /**
     * Get all user capabilities
     */
    getCapabilities(): string[] {
        return [...this.state.capabilities];
    }

    /**
     * Get authentication state
     */
    getState(): AuthenticationState {
        return { ...this.state };
    }

    /**
     * Check if currently authenticated
     */
    isAuthenticated(): boolean {
        return this.state.isAuthenticated;
    }

    /**
     * Validate that connection to WordPress is still working
     */
    async validateConnection(): Promise<boolean> {
        this.checkCircuitBreaker();

        try {
            await this.client.get('/users/me');
            this.onSuccess();
            return true;
        } catch {
            this.onFailure();
            return false;
        }
    }

    /**
     * Re-authenticate if needed (e.g., after 401 response)
     */
    async reauthenticate(): Promise<AuthenticationState> {
        logger.info('Re-authenticating with WordPress');
        this.state = {
            isAuthenticated: false,
            capabilities: [],
        };
        return this.initialize();
    }

    // Circuit Breaker Methods

    private checkCircuitBreaker(): void {
        if (this.circuitState === 'open') {
            // Check if we should transition to half-open
            if (this.lastFailureTime) {
                const timeSinceFailure = Date.now() - this.lastFailureTime.getTime();
                if (timeSinceFailure >= this.resetTimeout) {
                    this.circuitState = 'half-open';
                    logger.info('Circuit breaker transitioning to half-open');
                    return;
                }
            }
            throw new CircuitBreakerOpenError('Authentication circuit breaker is open');
        }
    }

    private onSuccess(): void {
        this.failureCount = 0;
        if (this.circuitState === 'half-open') {
            this.circuitState = 'closed';
            logger.info('Circuit breaker closed');
        }
    }

    private onFailure(): void {
        this.failureCount++;
        this.lastFailureTime = new Date();

        if (this.failureCount >= this.maxFailures) {
            this.circuitState = 'open';
            logger.error('Circuit breaker opened due to repeated authentication failures', {
                failureCount: this.failureCount,
            });
        }
    }

    /**
     * Get circuit breaker state (for monitoring)
     */
    getCircuitBreakerState(): CircuitBreakerState {
        return this.circuitState;
    }
}
