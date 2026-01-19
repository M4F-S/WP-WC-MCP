/**
 * WordPress REST API Client
 * Axios-based HTTP client with retry logic and circuit breaker
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { logger } from '../utils/logger.js';
import {
    WordPressAPIError,
    NotFoundError,
    AuthenticationError,
    AuthorizationError,
} from '../utils/errors.js';
import { WP_API_PATHS } from '../config/wordpress.config.js';
import { CIRCUIT_BREAKER_CONFIG } from '../config/security.config.js';

export interface WordPressAPIConfig {
    baseUrl: string;
    username: string;
    appPassword: string;
    timeout: number;
}

/**
 * WordPress REST API Client with circuit breaker and retry logic
 */
export class WordPressAPIClient {
    private client: AxiosInstance;
    private circuitOpen = false;
    private failureCount = 0;
    private readonly maxFailures = CIRCUIT_BREAKER_CONFIG.failureThreshold;
    private _lastFailureTime?: number;

    constructor(config: WordPressAPIConfig) {
        const auth = Buffer.from(`${config.username}:${config.appPassword}`).toString('base64');

        this.client = axios.create({
            baseURL: `${config.baseUrl}${WP_API_PATHS.wp}`,
            timeout: config.timeout,
            headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/json',
            },
        });

        this.setupInterceptors();
    }

    private setupInterceptors(): void {
        // Response interceptor for error handling
        this.client.interceptors.response.use(
            (response) => {
                this.onSuccess();
                return response;
            },
            async (error: AxiosError) => {
                this.onFailure();
                throw this.transformError(error);
            }
        );
    }

    private transformError(error: AxiosError): Error {
        if (!error.response) {
            return new WordPressAPIError('Network error: Unable to connect to WordPress');
        }

        const status = error.response.status;
        const data = error.response.data as Record<string, unknown> | undefined;
        const message = (data?.message as string) || error.message;
        const code = data?.code as string | undefined;

        switch (status) {
            case 401:
                return new AuthenticationError(message);
            case 403:
                return new AuthorizationError(message);
            case 404:
                return new NotFoundError(message);
            default:
                return new WordPressAPIError(message, code, status);
        }
    }

    private onSuccess(): void {
        this.failureCount = 0;
        this.circuitOpen = false;
    }

    private onFailure(): void {
        this.failureCount++;
        this._lastFailureTime = Date.now();

        if (this.failureCount >= this.maxFailures) {
            this.circuitOpen = true;
            logger.error('WordPress API circuit breaker opened');

            // Auto-reset after timeout
            setTimeout(() => {
                this.circuitOpen = false;
                this.failureCount = 0;
                logger.info('WordPress API circuit breaker reset');
            }, CIRCUIT_BREAKER_CONFIG.resetTimeout);
        }
    }

    private checkCircuit(): void {
        if (this.circuitOpen) {
            throw new WordPressAPIError('Service temporarily unavailable (circuit breaker open)');
        }
    }

    // Post Methods

    async getPosts(params: Record<string, unknown> = {}): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get('/posts', { params });
        return response.data;
    }

    async getPost(id: number): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.get(`/posts/${id}`);
        return response.data;
    }

    async createPost(data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.post('/posts', data);
        return response.data;
    }

    async updatePost(id: number, data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.patch(`/posts/${id}`, data);
        return response.data;
    }

    async deletePost(id: number, force = false): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.delete(`/posts/${id}`, { params: { force } });
        return response.data;
    }

    // Page Methods

    async getPages(params: Record<string, unknown> = {}): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get('/pages', { params });
        return response.data;
    }

    async getPage(id: number): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.get(`/pages/${id}`);
        return response.data;
    }

    async createPage(data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.post('/pages', data);
        return response.data;
    }

    async updatePage(id: number, data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.patch(`/pages/${id}`, data);
        return response.data;
    }

    async deletePage(id: number, force = false): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.delete(`/pages/${id}`, { params: { force } });
        return response.data;
    }

    // User Methods

    async getCurrentUser(): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.get('/users/me?context=edit');
        return response.data;
    }

    async getUsers(params: Record<string, unknown> = {}): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get('/users', { params });
        return response.data;
    }

    // Settings Methods

    async getSettings(): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.get('/settings');
        return response.data;
    }

    async updateSettings(data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.post('/settings', data);
        return response.data;
    }

    // Category & Tag Methods

    async getCategories(params: Record<string, unknown> = {}): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get('/categories', { params });
        return response.data;
    }

    async getTags(params: Record<string, unknown> = {}): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get('/tags', { params });
        return response.data;
    }

    // Media Methods

    async getMedia(params: Record<string, unknown> = {}): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get('/media', { params });
        return response.data;
    }

    // Health check

    async healthCheck(): Promise<boolean> {
        try {
            await this.client.get('/');
            return true;
        } catch {
            return false;
        }
    }

    // Get circuit breaker state

    isCircuitOpen(): boolean {
        return this.circuitOpen;
    }
}
