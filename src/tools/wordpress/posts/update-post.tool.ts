/**
 * Update Post Tool
 * Updates an existing WordPress post or page
 */

import { BaseTool } from '../../base-tool.js';
import { updatePostSchema, UpdatePostInput } from '../../../validators/schemas/post.schema.js';
import { WordPressAPIClient } from '../../../services/wordpress-api.service.js';
import { InputValidator } from '../../../validators/input-validator.js';

export class UpdatePostTool extends BaseTool {
    name = 'update_post';
    description = 'Update an existing WordPress post or page by ID';

    inputSchema = {
        type: 'object',
        properties: {
            post_id: { type: 'number', description: 'The post ID to update (required)' },
            title: { type: 'string', description: 'Post title' },
            content: { type: 'string', description: 'Post content' },
            excerpt: { type: 'string', description: 'Post excerpt' },
            status: {
                type: 'string',
                enum: ['draft', 'pending', 'private', 'publish'],
                description: 'Post status'
            },
            type: { type: 'string', enum: ['post', 'page'], description: 'Post type' },
            categories: { type: 'array', items: { type: 'number' }, description: 'Category IDs' },
            tags: { type: 'array', items: { type: 'number' }, description: 'Tag IDs' },
            featured_media: { type: 'number', description: 'Featured image media ID' },
        },
        required: ['post_id'],
    };

    protected zodSchema = updatePostSchema;
    protected requiredCapability = 'edit_posts';
    private wpClient: WordPressAPIClient;

    constructor(wpClient: WordPressAPIClient) {
        super();
        this.wpClient = wpClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { post_id, type, ...updateData } = input as UpdatePostInput;

        // Sanitize HTML content if provided
        const sanitizedData = {
            ...updateData,
            content: updateData.content ? InputValidator.sanitizeHTML(updateData.content) : undefined,
        };

        const post = type === 'page'
            ? await this.wpClient.updatePage(post_id, sanitizedData)
            : await this.wpClient.updatePost(post_id, sanitizedData);

        return {
            success: true,
            message: `${type === 'page' ? 'Page' : 'Post'} ${post_id} updated successfully`,
            post,
        };
    }
}
