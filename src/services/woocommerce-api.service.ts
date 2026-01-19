/**
 * WooCommerce REST API Client
 * Axios-based HTTP client with retry logic and batch support
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { logger } from '../utils/logger.js';
import {
    WordPressAPIError,
    NotFoundError,
    AuthenticationError,
    AuthorizationError,
    ValidationError,
} from '../utils/errors.js';
import { WP_API_PATHS } from '../config/wordpress.config.js';
import { CIRCUIT_BREAKER_CONFIG, MAX_REQUEST_SIZES } from '../config/security.config.js';

export interface WooCommerceAPIConfig {
    baseUrl: string;
    username: string;
    appPassword: string;
    timeout: number;
}

const MAX_BATCH_SIZE = MAX_REQUEST_SIZES.batch;

/**
 * WooCommerce REST API Client with circuit breaker and batch support
 */
export class WooCommerceAPIClient {
    private client: AxiosInstance;
    private circuitOpen = false;
    private failureCount = 0;
    private readonly maxFailures = CIRCUIT_BREAKER_CONFIG.failureThreshold;

    constructor(config: WooCommerceAPIConfig) {
        const auth = Buffer.from(`${config.username}:${config.appPassword}`).toString('base64');

        this.client = axios.create({
            baseURL: `${config.baseUrl}${WP_API_PATHS.wc}`,
            timeout: config.timeout,
            headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/json',
            },
        });

        this.setupInterceptors();
    }

    private setupInterceptors(): void {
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
            return new WordPressAPIError('Network error: Unable to connect to WooCommerce');
        }

        const status = error.response.status;
        const data = error.response.data as Record<string, unknown> | undefined;
        const message = (data?.message as string) || error.message;
        const code = data?.code as string | undefined;

        switch (status) {
            case 400:
                return new ValidationError(message);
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
        if (this.failureCount >= this.maxFailures) {
            this.circuitOpen = true;
            logger.error('WooCommerce API circuit breaker opened');
            setTimeout(() => {
                this.circuitOpen = false;
                this.failureCount = 0;
            }, CIRCUIT_BREAKER_CONFIG.resetTimeout);
        }
    }

    private checkCircuit(): void {
        if (this.circuitOpen) {
            throw new WordPressAPIError('WooCommerce service temporarily unavailable');
        }
    }

    // Product Methods

    async getProducts(params: Record<string, unknown> = {}): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get('/products', { params });
        return response.data;
    }

    async getProduct(id: number): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.get(`/products/${id}`);
        return response.data;
    }

    async createProduct(data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.post('/products', data);
        return response.data;
    }

    async updateProduct(id: number, data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.put(`/products/${id}`, data);
        return response.data;
    }

    async deleteProduct(id: number, force = false): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.delete(`/products/${id}`, { params: { force } });
        return response.data;
    }

    async batchProducts(data: {
        create?: unknown[];
        update?: unknown[];
        delete?: number[];
    }): Promise<unknown> {
        this.checkCircuit();

        const totalItems =
            (data.create?.length ?? 0) + (data.update?.length ?? 0) + (data.delete?.length ?? 0);

        if (totalItems > MAX_BATCH_SIZE) {
            throw new ValidationError(
                `Batch size ${totalItems} exceeds maximum of ${MAX_BATCH_SIZE}. ` +
                `Please split into smaller batches.`
            );
        }

        const response = await this.client.post('/products/batch', data);
        return response.data;
    }

    // Product Categories

    async getProductCategories(params: Record<string, unknown> = {}): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get('/products/categories', { params });
        return response.data;
    }

    // Order Methods

    async getOrders(params: Record<string, unknown> = {}): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get('/orders', { params });
        return response.data;
    }

    async getOrder(id: number): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.get(`/orders/${id}`);
        return response.data;
    }

    async updateOrder(id: number, data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.put(`/orders/${id}`, data);
        return response.data;
    }

    async createRefund(orderId: number, data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.post(`/orders/${orderId}/refunds`, data);
        return response.data;
    }

    async getOrderNotes(orderId: number): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get(`/orders/${orderId}/notes`);
        return response.data;
    }

    async addOrderNote(orderId: number, note: string, customerNote = false): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.post(`/orders/${orderId}/notes`, {
            note,
            customer_note: customerNote,
        });
        return response.data;
    }

    // Customer Methods

    async getCustomers(params: Record<string, unknown> = {}): Promise<unknown[]> {
        this.checkCircuit();
        const response = await this.client.get('/customers', { params });
        return response.data;
    }

    async getCustomer(id: number): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.get(`/customers/${id}`);
        return response.data;
    }

    async createCustomer(data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.post('/customers', data);
        return response.data;
    }

    async updateCustomer(id: number, data: Record<string, unknown>): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.put(`/customers/${id}`, data);
        return response.data;
    }

    // Reports

    async getSalesReport(params: Record<string, unknown> = {}): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.get('/reports/sales', { params });
        return response.data;
    }

    async getTopSellersReport(params: Record<string, unknown> = {}): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.get('/reports/top_sellers', { params });
        return response.data;
    }

    // System Status

    async getSystemStatus(): Promise<unknown> {
        this.checkCircuit();
        const response = await this.client.get('/system_status');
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

    isCircuitOpen(): boolean {
        return this.circuitOpen;
    }
}
