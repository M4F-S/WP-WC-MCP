/**
 * List Products Tool
 * Lists WooCommerce products with filtering and pagination
 */

import { BaseTool } from '../../base-tool.js';
import { listProductsSchema, ListProductsInput } from '../../../validators/schemas/product.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';

export class ListProductsTool extends BaseTool {
    name = 'list_products';
    description = 'List WooCommerce products with optional filtering by status, category, search term, and pagination';

    inputSchema = {
        type: 'object',
        properties: {
            page: { type: 'number', description: 'Page number (default: 1)' },
            per_page: { type: 'number', description: 'Items per page (max: 100, default: 20)' },
            search: { type: 'string', description: 'Search term to filter products' },
            status: {
                type: 'string',
                enum: ['draft', 'pending', 'private', 'publish', 'any'],
                description: 'Filter by product status'
            },
            category: { type: 'number', description: 'Filter by category ID' },
            orderby: {
                type: 'string',
                enum: ['date', 'id', 'title', 'price', 'popularity'],
                description: 'Sort by field (default: date)'
            },
            order: { type: 'string', enum: ['asc', 'desc'], description: 'Sort order (default: desc)' },
        },
    };

    protected zodSchema = listProductsSchema;
    protected requiredCapability = 'read';
    private wcClient: WooCommerceAPIClient;

    constructor(wcClient: WooCommerceAPIClient) {
        super();
        this.wcClient = wcClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const params = input as ListProductsInput;
        const products = await this.wcClient.getProducts(params);

        return {
            products,
            count: Array.isArray(products) ? products.length : 0,
            page: params.page ?? 1,
            per_page: params.per_page ?? 20,
        };
    }
}
