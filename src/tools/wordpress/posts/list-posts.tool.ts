/**
 * List Posts Tool
 * Lists WordPress posts with filtering and pagination
 */

import { BaseTool } from '../../base-tool.js';
import { listPostsSchema, ListPostsInput } from '../../../validators/schemas/post.schema.js';
import { WordPressAPIClient } from '../../../services/wordpress-api.service.js';

export class ListPostsTool extends BaseTool {
    name = 'list_posts';
    description = 'List WordPress posts with optional filtering by status, author, categories, and search term';

    inputSchema = {
        type: 'object',
        properties: {
            page: { type: 'number', description: 'Page number (default: 1)' },
            per_page: { type: 'number', description: 'Items per page (max: 100, default: 20)' },
            search: { type: 'string', description: 'Search term to filter posts' },
            status: {
                type: 'string',
                enum: ['draft', 'pending', 'private', 'publish', 'any'],
                description: 'Filter by post status'
            },
            type: { type: 'string', enum: ['post', 'page'], description: 'Post type (default: post)' },
            author: { type: 'number', description: 'Filter by author ID' },
            order: { type: 'string', enum: ['asc', 'desc'], description: 'Sort order (default: desc)' },
            orderby: {
                type: 'string',
                enum: ['date', 'id', 'title', 'slug', 'author', 'modified'],
                description: 'Sort by field (default: date)'
            },
        },
    };

    protected zodSchema = listPostsSchema;
    protected requiredCapability = 'read';
    private wpClient: WordPressAPIClient;

    constructor(wpClient: WordPressAPIClient) {
        super();
        this.wpClient = wpClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const params = input as ListPostsInput;
        const posts = params.type === 'page'
            ? await this.wpClient.getPages(params)
            : await this.wpClient.getPosts(params);

        return {
            posts,
            count: Array.isArray(posts) ? posts.length : 0,
            page: params.page ?? 1,
            per_page: params.per_page ?? 20,
        };
    }
}
