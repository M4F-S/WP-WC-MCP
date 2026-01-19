/**
 * Rate Limiter Tests
 * Tests for token bucket rate limiting implementation
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { RateLimiter } from '../../../src/services/rate-limiter.service.js';

describe('RateLimiter', () => {
    let limiter: RateLimiter;

    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        limiter?.destroy();
        vi.useRealTimers();
    });

    describe('Token Bucket', () => {
        it('should allow requests within limit', async () => {
            limiter = new RateLimiter({ maxTokens: 10, refillRate: 1, refillInterval: 1000 });

            for (let i = 0; i < 10; i++) {
                const result = await limiter.checkLimit('test');
                expect(result.allowed).toBe(true);
            }
        });

        it('should block requests when tokens exhausted', async () => {
            limiter = new RateLimiter({ maxTokens: 3, refillRate: 1, refillInterval: 1000 });

            // Use all tokens
            for (let i = 0; i < 3; i++) {
                await limiter.checkLimit('test');
            }

            // Next request should be blocked
            const result = await limiter.checkLimit('test');
            expect(result.allowed).toBe(false);
            expect(result.retryAfter).toBeGreaterThan(0);
        });

        it('should refill tokens over time', async () => {
            limiter = new RateLimiter({ maxTokens: 2, refillRate: 1, refillInterval: 1000 });

            // Use all tokens
            await limiter.checkLimit('test');
            await limiter.checkLimit('test');

            // Should be blocked
            let result = await limiter.checkLimit('test');
            expect(result.allowed).toBe(false);

            // Advance time by 1 second
            vi.advanceTimersByTime(1000);

            // Should have 1 token now
            result = await limiter.checkLimit('test');
            expect(result.allowed).toBe(true);
        });

        it('should not exceed maxTokens when refilling', async () => {
            limiter = new RateLimiter({ maxTokens: 5, refillRate: 10, refillInterval: 1000 });

            // Wait a long time
            vi.advanceTimersByTime(10000);

            // Should still only have maxTokens available
            let count = 0;
            while ((await limiter.checkLimit('test')).allowed) {
                count++;
                if (count > 10) break; // Safety limit
            }
            expect(count).toBe(5);
        });
    });

    describe('Multiple Identifiers', () => {
        it('should track different identifiers separately', async () => {
            limiter = new RateLimiter({ maxTokens: 2, refillRate: 1, refillInterval: 1000 });

            // Use tokens for user1
            await limiter.checkLimit('user1');
            await limiter.checkLimit('user1');
            const user1Result = await limiter.checkLimit('user1');
            expect(user1Result.allowed).toBe(false);

            // user2 should still have full quota
            const user2Result = await limiter.checkLimit('user2');
            expect(user2Result.allowed).toBe(true);
        });
    });

    describe('Stats', () => {
        it('should return correct stats', async () => {
            limiter = new RateLimiter({ maxTokens: 100, refillRate: 1, refillInterval: 600 });

            await limiter.checkLimit('user1');
            await limiter.checkLimit('user2');

            const stats = limiter.getStats();
            expect(stats.bucketCount).toBe(2);
            expect(stats.config.maxTokens).toBe(100);
        });
    });

    describe('Reset Bucket', () => {
        it('should reset a specific bucket', async () => {
            limiter = new RateLimiter({ maxTokens: 2, refillRate: 1, refillInterval: 1000 });

            // Exhaust tokens
            await limiter.checkLimit('test');
            await limiter.checkLimit('test');
            expect((await limiter.checkLimit('test')).allowed).toBe(false);

            // Reset the bucket
            limiter.resetBucket('test');

            // Should have full tokens again
            expect((await limiter.checkLimit('test')).allowed).toBe(true);
        });
    });

    describe('Remaining Tokens', () => {
        it('should report remaining tokens correctly', async () => {
            limiter = new RateLimiter({ maxTokens: 5, refillRate: 1, refillInterval: 1000 });

            let result = await limiter.checkLimit('test');
            expect(result.remainingTokens).toBe(4);

            result = await limiter.checkLimit('test');
            expect(result.remainingTokens).toBe(3);

            result = await limiter.checkLimit('test');
            expect(result.remainingTokens).toBe(2);
        });
    });

    describe('Retry After', () => {
        it('should provide retry-after when blocked', async () => {
            limiter = new RateLimiter({ maxTokens: 1, refillRate: 1, refillInterval: 1000 });

            await limiter.checkLimit('test');
            const result = await limiter.checkLimit('test');

            expect(result.allowed).toBe(false);
            expect(result.retryAfter).toBeDefined();
            expect(result.retryAfter).toBeGreaterThan(0);
        });
    });
});
