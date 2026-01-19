/**
 * Vitest Setup File
 * Global test configuration
 */

import { beforeAll, afterAll, vi } from 'vitest';

// Mock Winston logger to avoid colorize issues in tests
vi.mock('../src/utils/logger.js', () => ({
    logger: {
        info: vi.fn(),
        debug: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        child: vi.fn(() => ({
            info: vi.fn(),
            debug: vi.fn(),
            warn: vi.fn(),
            error: vi.fn(),
        })),
    },
    logToolExecution: vi.fn(),
}));

// Mock console to reduce noise in tests
beforeAll(() => {
    vi.spyOn(console, 'log').mockImplementation(() => { });
    vi.spyOn(console, 'debug').mockImplementation(() => { });
    vi.spyOn(console, 'info').mockImplementation(() => { });
    // Keep error and warn for debugging
});

afterAll(() => {
    vi.restoreAllMocks();
});

// Set test environment
process.env.NODE_ENV = 'test';
