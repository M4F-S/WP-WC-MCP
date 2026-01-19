/**
 * Get Site Settings Tool
 * Retrieves WordPress site settings
 */

import { BaseTool } from '../../base-tool.js';
import { z } from 'zod';
import { WordPressAPIClient } from '../../../services/wordpress-api.service.js';

const getSiteSettingsSchema = z.object({});

export class GetSiteSettingsTool extends BaseTool {
    name = 'get_site_settings';
    description = 'Get WordPress site settings including title, tagline, URL, timezone, and other configuration';

    inputSchema = {
        type: 'object',
        properties: {},
    };

    protected zodSchema = getSiteSettingsSchema;
    protected requiredCapability = 'manage_options';
    private wpClient: WordPressAPIClient;

    constructor(wpClient: WordPressAPIClient) {
        super();
        this.wpClient = wpClient;
    }

    protected async run(_input: unknown): Promise<unknown> {
        return await this.wpClient.getSettings();
    }
}
