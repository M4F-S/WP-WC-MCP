/**
 * Create Post Tool
 * Creates a new WordPress post or page
 */

import { BaseTool } from '../../base-tool.js';
import { createPostSchema, CreatePostInput } from '../../../validators/schemas/post.schema.js';
import { WordPressAPIClient } from '../../../services/wordpress-api.service.js';
import { InputValidator } from '../../../validators/input-validator.js';

export class CreatePostTool extends BaseTool {
    name = 'create_post';
    description = 'Create a new WordPress post or page with title, content, and optional categories/tags';

    inputSchema = {
        type: 'object',
        properties: {
            title: { type: 'string', description: 'Post title (required)' },
            content: { type: 'string', description: 'Post content (HTML supported)' },
            excerpt: { type: 'string', description: 'Post excerpt/summary' },
            status: {
                type: 'string',
                enum: ['draft', 'pending', 'private', 'publish'],
                description: 'Post status (default: draft)'
            },
            type: { type: 'string', enum: ['post', 'page'], description: 'Post type (default: post)' },
            categories: {
                type: 'array',
                items: { type: 'number' },
                description: 'Array of category IDs'
            },
            tags: {
                type: 'array',
                items: { type: 'number' },
                description: 'Array of tag IDs'
            },
            featured_media: { type: 'number', description: 'Featured image media ID' },
        },
        required: ['title'],
    };

    protected zodSchema = createPostSchema;
    protected requiredCapability = 'edit_posts';
    private wpClient: WordPressAPIClient;

    constructor(wpClient: WordPressAPIClient) {
        super();
        this.wpClient = wpClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const data = input as CreatePostInput;

        // Sanitize HTML content if provided
        const sanitizedData = {
            ...data,
            content: data.content ? InputValidator.sanitizeHTML(data.content) : undefined,
        };

        const post = data.type === 'page'
            ? await this.wpClient.createPage(sanitizedData)
            : await this.wpClient.createPost(sanitizedData);

        return {
            success: true,
            message: `${data.type === 'page' ? 'Page' : 'Post'} created successfully`,
            post,
        };
    }
}
