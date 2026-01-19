/**
 * Environment Config Tests
 * Tests for environment variable validation
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('Environment Configuration', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        vi.resetModules();
        process.env = { ...originalEnv };
    });

    afterEach(() => {
        process.env = originalEnv;
    });

    describe('Required Variables', () => {
        it('should require WORDPRESS_URL', async () => {
            process.env.NODE_ENV = 'development';
            process.env.WORDPRESS_USERNAME = 'admin';
            process.env.WORDPRESS_APP_PASSWORD = 'xxxx xxxx xxxx xxxx';
            // Missing WORDPRESS_URL

            const { environment } = await import('../../../src/config/environment.js');
            expect(() => environment.initialize()).toThrow();
        });

        it('should require WORDPRESS_USERNAME', async () => {
            process.env.NODE_ENV = 'development';
            process.env.WORDPRESS_URL = 'http://localhost';
            process.env.WORDPRESS_APP_PASSWORD = 'xxxx xxxx xxxx xxxx';
            // Missing WORDPRESS_USERNAME

            const { environment } = await import('../../../src/config/environment.js');
            expect(() => environment.initialize()).toThrow();
        });

        it('should require WORDPRESS_APP_PASSWORD', async () => {
            process.env.NODE_ENV = 'development';
            process.env.WORDPRESS_URL = 'http://localhost';
            process.env.WORDPRESS_USERNAME = 'admin';
            // Missing WORDPRESS_APP_PASSWORD

            const { environment } = await import('../../../src/config/environment.js');
            expect(() => environment.initialize()).toThrow();
        });
    });

    describe('HTTPS Enforcement', () => {
        it('should require HTTPS in production', async () => {
            process.env.NODE_ENV = 'production';
            process.env.WORDPRESS_URL = 'http://example.com'; // Not HTTPS
            process.env.WORDPRESS_USERNAME = 'admin';
            process.env.WORDPRESS_APP_PASSWORD = 'xxxx xxxx xxxx xxxx';

            const { environment } = await import('../../../src/config/environment.js');
            expect(() => environment.initialize()).toThrow();
        });

        it('should allow HTTP in development', async () => {
            process.env.NODE_ENV = 'development';
            process.env.WORDPRESS_URL = 'http://localhost';
            process.env.WORDPRESS_USERNAME = 'admin';
            process.env.WORDPRESS_APP_PASSWORD = 'xxxx xxxx xxxx xxxx';

            const { environment } = await import('../../../src/config/environment.js');
            const config = environment.initialize();
            expect(config.WORDPRESS_URL).toBe('http://localhost');
        });

        it('should accept HTTPS in production', async () => {
            process.env.NODE_ENV = 'production';
            process.env.WORDPRESS_URL = 'https://secure.example.com';
            process.env.WORDPRESS_USERNAME = 'admin';
            process.env.WORDPRESS_APP_PASSWORD = 'xxxx xxxx xxxx xxxx';

            const { environment } = await import('../../../src/config/environment.js');
            const config = environment.initialize();
            expect(config.WORDPRESS_URL).toBe('https://secure.example.com');
        });
    });

    describe('Default Values', () => {
        it('should use default values for optional config', async () => {
            process.env.NODE_ENV = 'development';
            process.env.WORDPRESS_URL = 'http://localhost';
            process.env.WORDPRESS_USERNAME = 'admin';
            process.env.WORDPRESS_APP_PASSWORD = 'xxxx xxxx xxxx xxxx';

            const { environment } = await import('../../../src/config/environment.js');
            const config = environment.initialize();

            expect(config.LOG_LEVEL).toBe('info');
            expect(config.REQUEST_TIMEOUT).toBe(30000);
            expect(config.MCP_TRANSPORT).toBe('stdio');
        });

        it('should allow overriding defaults', async () => {
            process.env.NODE_ENV = 'development';
            process.env.WORDPRESS_URL = 'http://localhost';
            process.env.WORDPRESS_USERNAME = 'admin';
            process.env.WORDPRESS_APP_PASSWORD = 'xxxx xxxx xxxx xxxx';
            process.env.LOG_LEVEL = 'debug';
            process.env.REQUEST_TIMEOUT = '60000';

            const { environment } = await import('../../../src/config/environment.js');
            const config = environment.initialize();

            expect(config.LOG_LEVEL).toBe('debug');
            expect(config.REQUEST_TIMEOUT).toBe(60000);
        });
    });

    describe('Validation', () => {
        it('should validate LOG_LEVEL enum', async () => {
            process.env.NODE_ENV = 'development';
            process.env.WORDPRESS_URL = 'http://localhost';
            process.env.WORDPRESS_USERNAME = 'admin';
            process.env.WORDPRESS_APP_PASSWORD = 'xxxx xxxx xxxx xxxx';
            process.env.LOG_LEVEL = 'invalid';

            const { environment } = await import('../../../src/config/environment.js');
            expect(() => environment.initialize()).toThrow();
        });

        it('should validate REQUEST_TIMEOUT as number', async () => {
            process.env.NODE_ENV = 'development';
            process.env.WORDPRESS_URL = 'http://localhost';
            process.env.WORDPRESS_USERNAME = 'admin';
            process.env.WORDPRESS_APP_PASSWORD = 'xxxx xxxx xxxx xxxx';
            process.env.REQUEST_TIMEOUT = 'not-a-number';

            const { environment } = await import('../../../src/config/environment.js');
            expect(() => environment.initialize()).toThrow();
        });
    });
});
