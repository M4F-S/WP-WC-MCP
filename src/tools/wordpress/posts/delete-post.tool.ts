/**
 * Delete Post Tool
 * Deletes a WordPress post or page by ID
 */

import { BaseTool } from '../../base-tool.js';
import { deletePostSchema, DeletePostInput } from '../../../validators/schemas/post.schema.js';
import { WordPressAPIClient } from '../../../services/wordpress-api.service.js';

export class DeletePostTool extends BaseTool {
    name = 'delete_post';
    description = 'Delete a WordPress post or page by ID. Use force=true to permanently delete instead of moving to trash.';

    inputSchema = {
        type: 'object',
        properties: {
            post_id: { type: 'number', description: 'The post ID to delete (required)' },
            force: { type: 'boolean', description: 'Force delete (bypass trash, default: false)' },
        },
        required: ['post_id'],
    };

    protected zodSchema = deletePostSchema;
    protected requiredCapability = 'delete_posts';
    private wpClient: WordPressAPIClient;

    constructor(wpClient: WordPressAPIClient) {
        super();
        this.wpClient = wpClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { post_id, force } = input as DeletePostInput;

        await this.wpClient.deletePost(post_id, force ?? false);

        return {
            success: true,
            message: force
                ? `Post ${post_id} permanently deleted`
                : `Post ${post_id} moved to trash`,
            post_id,
        };
    }
}
