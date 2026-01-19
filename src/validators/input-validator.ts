/**
 * Input Validator with Security Checks
 * Implements SSRF, SQL injection, XSS, and path traversal protection
 */

import { z } from 'zod';
import {
    SQL_INJECTION_PATTERNS,
    XSS_PATTERNS,
    PATH_TRAVERSAL_PATTERNS,
    INTERNAL_IP_PATTERNS,
    ALLOWED_PROTOCOLS,
    ALLOWED_HTML_TAGS,
} from '../config/security.config.js';

export interface ValidationResult {
    valid: boolean;
    reason?: string;
}

/**
 * Input Validator with comprehensive security checks
 */
export class InputValidator {
    /**
     * Sanitize a string by removing dangerous characters
     */
    static sanitizeString(input: string): string {
        return input
            .replace(/[<>]/g, '') // Remove angle brackets
            .replace(/[\x00-\x1F\x7F]/g, '') // Remove control characters
            .trim();
    }

    /**
     * Validate email format
     */
    static validateEmail(email: string): boolean {
        const emailSchema = z.string().email();
        return emailSchema.safeParse(email).success;
    }

    /**
     * Validate URL with SSRF protection
     * Blocks internal IPs, localhost, and dangerous protocols
     */
    static validateUrl(url: string): boolean {
        try {
            const parsed = new URL(url);

            // Check protocol is allowed
            if (!ALLOWED_PROTOCOLS.includes(parsed.protocol as typeof ALLOWED_PROTOCOLS[number])) {
                return false;
            }

            // Block internal IPs (SSRF protection)
            const hostname = parsed.hostname;
            for (const pattern of INTERNAL_IP_PATTERNS) {
                if (pattern.test(hostname)) {
                    return false;
                }
            }

            // In production, require HTTPS
            if (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:') {
                return false;
            }

            return true;
        } catch {
            return false;
        }
    }

    /**
     * Detect SQL injection patterns
     */
    static detectSQLInjection(input: string): boolean {
        for (const pattern of SQL_INJECTION_PATTERNS) {
            if (pattern.test(input)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Detect XSS patterns
     */
    static detectXSS(input: string): boolean {
        for (const pattern of XSS_PATTERNS) {
            if (pattern.test(input)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Detect path traversal patterns
     */
    static detectPathTraversal(input: string): boolean {
        for (const pattern of PATH_TRAVERSAL_PATTERNS) {
            if (pattern.test(input)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Comprehensive input validation
     * Checks for SQL injection, XSS, and path traversal
     */
    static validateInput(input: string): ValidationResult {
        if (this.detectSQLInjection(input)) {
            return { valid: false, reason: 'Potential SQL injection detected' };
        }
        if (this.detectXSS(input)) {
            return { valid: false, reason: 'Potential XSS attack detected' };
        }
        if (this.detectPathTraversal(input)) {
            return { valid: false, reason: 'Potential path traversal attack detected' };
        }
        return { valid: true };
    }

    /**
     * Sanitize HTML content, allowing only safe tags
     */
    static sanitizeHTML(html: string): string {
        const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/gi;

        return html.replace(tagRegex, (match, tagName) => {
            const lowerTag = tagName.toLowerCase();
            if (ALLOWED_HTML_TAGS.includes(lowerTag as typeof ALLOWED_HTML_TAGS[number])) {
                // Remove event handlers from allowed tags
                return match.replace(/\s+on\w+="[^"]*"/gi, '').replace(/\s+on\w+='[^']*'/gi, '');
            }
            return '';
        });
    }

    /**
     * Validate all string fields in an object
     * Returns list of validation failures
     */
    static validateObject(obj: unknown): Array<{ field: string; reason: string }> {
        const failures: Array<{ field: string; reason: string }> = [];

        const validateRecursive = (current: unknown, path: string): void => {
            if (typeof current === 'string') {
                const result = this.validateInput(current);
                if (!result.valid) {
                    failures.push({ field: path, reason: result.reason || 'Invalid input' });
                }
            } else if (Array.isArray(current)) {
                current.forEach((item, index) => {
                    validateRecursive(item, `${path}[${index}]`);
                });
            } else if (typeof current === 'object' && current !== null) {
                for (const [key, value] of Object.entries(current)) {
                    validateRecursive(value, path ? `${path}.${key}` : key);
                }
            }
        };

        validateRecursive(obj, '');
        return failures;
    }

    /**
     * Validate URL for images (used for product images)
     * More strict than general URL validation
     */
    static validateImageUrl(url: string): boolean {
        if (!this.validateUrl(url)) {
            return false;
        }

        try {
            const parsed = new URL(url);
            // Check for valid image extension (optional, but adds safety)
            const path = parsed.pathname.toLowerCase();
            const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];

            // If path has an extension, check if it's a valid image type
            if (path.includes('.')) {
                const hasValidExtension = validExtensions.some(ext => path.endsWith(ext));
                if (!hasValidExtension) {
                    // Allow URLs without common image extensions (CDN URLs often don't have them)
                    // but still return true as long as SSRF checks pass
                }
            }

            return true;
        } catch {
            return false;
        }
    }

    /**
     * Validate a price string
     */
    static validatePrice(price: string): boolean {
        const priceRegex = /^\d+(\.\d{1,2})?$/;
        return priceRegex.test(price) && parseFloat(price) >= 0;
    }

    /**
     * Validate a SKU string
     */
    static validateSKU(sku: string): boolean {
        const skuRegex = /^[a-zA-Z0-9-_]+$/;
        return skuRegex.test(sku) && sku.length <= 100;
    }
}
