/**
 * Update Site Title Tool
 * Updates the WordPress site title
 */

import { BaseTool } from '../../base-tool.js';
import { z } from 'zod';
import { WordPressAPIClient } from '../../../services/wordpress-api.service.js';
import { InputValidator } from '../../../validators/input-validator.js';

const updateSiteTitleSchema = z.object({
    title: z.string().min(1).max(200),
    tagline: z.string().max(500).optional(),
});

type UpdateSiteTitleInput = z.infer<typeof updateSiteTitleSchema>;

export class UpdateSiteTitleTool extends BaseTool {
    name = 'update_site_title';
    description = 'Update the WordPress site title and optional tagline';

    inputSchema = {
        type: 'object',
        properties: {
            title: { type: 'string', description: 'New site title (required)' },
            tagline: { type: 'string', description: 'Site tagline/description' },
        },
        required: ['title'],
    };

    protected zodSchema = updateSiteTitleSchema;
    protected requiredCapability = 'manage_options';
    private wpClient: WordPressAPIClient;

    constructor(wpClient: WordPressAPIClient) {
        super();
        this.wpClient = wpClient;
    }

    protected async run(input: unknown): Promise<unknown> {
        const { title, tagline } = input as UpdateSiteTitleInput;

        const updateData: Record<string, string> = {
            title: InputValidator.sanitizeString(title),
        };

        if (tagline) {
            updateData.description = InputValidator.sanitizeString(tagline);
        }

        const settings = await this.wpClient.updateSettings(updateData);

        return {
            success: true,
            message: 'Site title updated successfully',
            settings,
        };
    }
}
