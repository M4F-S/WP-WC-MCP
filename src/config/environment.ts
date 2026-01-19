/**
 * Environment Configuration with Zod Validation
 * Validates all environment variables on startup
 */

import { z } from 'zod';
import { config } from 'dotenv';

// Load .env file
// Load .env file silently
config({ path: '.env', debug: false } as any); // Type assertion in case types don't match v17
// If using dotenv-expanded or similar, might need check. 
// Standard dotenv doesn't print unless debug: true.
// The user output showed '[dotenv@17.2.3] injecting env...'. This suggests it IS printing.
// Maybe it's dotenv-vault or something?
// I will try to pass empty object or check if we can just rely on preloading.


// Environment validation schema
const environmentSchema = z.object({
  // WordPress Configuration
  WORDPRESS_URL: z
    .string()
    .url('WORDPRESS_URL must be a valid URL')
    .refine(
      (url) => url.startsWith('https://') || process.env.NODE_ENV !== 'production',
      'WORDPRESS_URL must use HTTPS in production'
    ),
  WORDPRESS_USERNAME: z
    .string()
    .min(1, 'WORDPRESS_USERNAME is required')
    .max(60, 'WORDPRESS_USERNAME must be less than 60 characters'),
  WORDPRESS_APP_PASSWORD: z
    .string()
    .min(1, 'WORDPRESS_APP_PASSWORD is required')
    .transform((val) => val.replace(/\s/g, '')), // Remove spaces from app password

  // Environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),

  // MCP Configuration
  MCP_TRANSPORT: z.enum(['stdio', 'sse']).default('stdio'),

  // Rate Limiting
  RATE_LIMIT_GLOBAL: z.coerce.number().int().min(1).max(1000).default(100),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60000),

  // API Configuration
  REQUEST_TIMEOUT: z.coerce.number().int().min(1000).max(120000).default(60000),
  MAX_RETRIES: z.coerce.number().int().min(0).max(10).default(3),
  RETRY_DELAY: z.coerce.number().int().min(100).max(10000).default(1000),
});

export type EnvironmentConfig = z.infer<typeof environmentSchema>;

class Environment {
  private config: EnvironmentConfig | null = null;

  /**
   * Initialize and validate environment configuration
   * Throws if validation fails - fail fast approach
   */
  initialize(): EnvironmentConfig {
    try {
      this.config = environmentSchema.parse({
        WORDPRESS_URL: process.env.WORDPRESS_URL,
        WORDPRESS_USERNAME: process.env.WORDPRESS_USERNAME,
        WORDPRESS_APP_PASSWORD: process.env.WORDPRESS_APP_PASSWORD,
        NODE_ENV: process.env.NODE_ENV,
        LOG_LEVEL: process.env.LOG_LEVEL,
        MCP_TRANSPORT: process.env.MCP_TRANSPORT,
        RATE_LIMIT_GLOBAL: process.env.RATE_LIMIT_GLOBAL,
        RATE_LIMIT_WINDOW_MS: process.env.RATE_LIMIT_WINDOW_MS,
        REQUEST_TIMEOUT: process.env.REQUEST_TIMEOUT,
        MAX_RETRIES: process.env.MAX_RETRIES,
        RETRY_DELAY: process.env.RETRY_DELAY,
      });
      return this.config;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const issues = error.issues
          .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
          .join('\n');
        throw new Error(`Environment validation failed:\n${issues}`);
      }
      throw error;
    }
  }

  /**
   * Get the validated configuration
   * Throws if not initialized
   */
  get(): EnvironmentConfig {
    if (!this.config) {
      throw new Error('Environment not initialized. Call initialize() first.');
    }
    return this.config;
  }

  /**
   * Check if running in production mode
   */
  isProduction(): boolean {
    return this.get().NODE_ENV === 'production';
  }

  /**
   * Check if running in development mode
   */
  isDevelopment(): boolean {
    return this.get().NODE_ENV === 'development';
  }

  /**
   * Check if running in test mode
   */
  isTest(): boolean {
    return this.get().NODE_ENV === 'test';
  }
}

// Export singleton instance
export const environment = new Environment();
