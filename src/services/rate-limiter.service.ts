/**
 * Rate Limiter Service
 * Implements token bucket algorithm for request throttling
 */

interface TokenBucket {
    tokens: number;
    lastRefill: number;
}

export interface RateLimitResult {
    allowed: boolean;
    remainingTokens: number;
    retryAfter?: number;
}

export interface RateLimiterConfig {
    maxTokens: number;
    refillRate: number; // tokens per second
    refillInterval: number; // milliseconds per refill
}

/**
 * Token Bucket Rate Limiter
 * Provides smooth rate limiting with automatic token refill
 */
export class RateLimiter {
    private buckets = new Map<string, TokenBucket>();
    private config: RateLimiterConfig;
    private cleanupInterval: NodeJS.Timeout;

    constructor(config: Partial<RateLimiterConfig> = {}) {
        this.config = {
            maxTokens: config.maxTokens ?? 100,
            refillRate: config.refillRate ?? 1,
            refillInterval: config.refillInterval ?? 600, // 100 req/min = 1 token per 600ms
        };

        // Cleanup old buckets every hour to prevent memory leaks
        this.cleanupInterval = setInterval(() => this.cleanup(), 3600000);
    }

    /**
     * Check if a request is allowed for the given identifier
     */
    async checkLimit(identifier: string): Promise<RateLimitResult> {
        const bucket = this.getBucket(identifier);
        this.refillTokens(bucket);

        if (bucket.tokens >= 1) {
            bucket.tokens -= 1;
            return {
                allowed: true,
                remainingTokens: Math.floor(bucket.tokens),
            };
        }

        // Calculate retry-after in seconds
        const tokensNeeded = 1 - bucket.tokens;
        const retryAfter = Math.ceil((tokensNeeded * this.config.refillInterval) / 1000);

        return {
            allowed: false,
            remainingTokens: 0,
            retryAfter,
        };
    }

    /**
     * Get or create a bucket for an identifier
     */
    private getBucket(identifier: string): TokenBucket {
        let bucket = this.buckets.get(identifier);

        if (!bucket) {
            bucket = {
                tokens: this.config.maxTokens,
                lastRefill: Date.now(),
            };
            this.buckets.set(identifier, bucket);
        }

        return bucket;
    }

    /**
     * Refill tokens based on elapsed time
     */
    private refillTokens(bucket: TokenBucket): void {
        const now = Date.now();
        const elapsed = now - bucket.lastRefill;
        const tokensToAdd = (elapsed / this.config.refillInterval) * this.config.refillRate;

        bucket.tokens = Math.min(this.config.maxTokens, bucket.tokens + tokensToAdd);
        bucket.lastRefill = now;
    }

    /**
     * Cleanup old buckets to prevent memory leaks
     * Removes buckets that haven't been used in the last hour
     */
    private cleanup(): void {
        const cutoff = Date.now() - 3600000; // 1 hour
        for (const [key, bucket] of this.buckets.entries()) {
            if (bucket.lastRefill < cutoff) {
                this.buckets.delete(key);
            }
        }
    }

    /**
     * Get current stats for monitoring
     */
    getStats(): { bucketCount: number; config: RateLimiterConfig } {
        return {
            bucketCount: this.buckets.size,
            config: { ...this.config },
        };
    }

    /**
     * Reset a specific bucket (e.g., after successful re-auth)
     */
    resetBucket(identifier: string): void {
        this.buckets.delete(identifier);
    }

    /**
     * Destroy the rate limiter, cleaning up resources
     */
    destroy(): void {
        clearInterval(this.cleanupInterval);
        this.buckets.clear();
    }
}

/**
 * Create a rate limiter with default global settings
 */
export function createGlobalRateLimiter(): RateLimiter {
    return new RateLimiter({
        maxTokens: 100,
        refillRate: 1,
        refillInterval: 600, // 100 requests per minute
    });
}

/**
 * Create a rate limiter for per-tool limits
 */
export function createToolRateLimiter(): RateLimiter {
    return new RateLimiter({
        maxTokens: 20,
        refillRate: 1,
        refillInterval: 3000, // 20 requests per minute
    });
}
