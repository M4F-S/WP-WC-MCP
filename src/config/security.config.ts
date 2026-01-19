/**
 * Security Configuration
 * Defines security constants, forbidden patterns, and policies
 */

// SQL injection patterns to block
export const SQL_INJECTION_PATTERNS: RegExp[] = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|FETCH|DECLARE|TRUNCATE)\b)/i,
    /(--|\/\*|\*\/|;)/,
    /(\bOR\b|\bAND\b)[\s]+[\d\w]+=[\d\w]+/i,
    /'[\s]*1[\s]*=[\s]*1/i,
    /\bEXEC\s*\(/i,
    /\bXP_\w+/i,
];

// XSS patterns to block
export const XSS_PATTERNS: RegExp[] = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<iframe/gi,
    /<object/gi,
    /<embed/gi,
    /<svg\s+onload/gi,
    /expression\s*\(/gi,
    /url\s*\(\s*['"]?\s*javascript:/gi,
];

// Path traversal patterns to block
export const PATH_TRAVERSAL_PATTERNS: RegExp[] = [
    /\.\.\//g,
    /\.\.\\/,
    /\/etc\//i,
    /\/proc\//i,
    /\/var\/log/i,
    /c:\\/i,
    /\.\.%2f/gi,
    /\.\.%5c/gi,
];

// Internal IP patterns for SSRF protection
export const INTERNAL_IP_PATTERNS: RegExp[] = [
    /^localhost$/i,
    /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,
    /^0\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/,
    /^192\.168\.\d{1,3}\.\d{1,3}$/,
    /^169\.254\.\d{1,3}\.\d{1,3}$/,  // AWS metadata
    /^fc00:/i,                       // IPv6 private
    /^fe80:/i,                       // IPv6 link-local
    /^\[::1\]$/,                     // IPv6 localhost
];

// Allowed protocols for URLs
export const ALLOWED_PROTOCOLS = ['http:', 'https:'] as const;

// Blocked protocols for URLs
export const BLOCKED_PROTOCOLS = ['file:', 'javascript:', 'data:', 'vbscript:'] as const;

// Allowed HTTP methods
export const ALLOWED_HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

// Maximum request sizes
export const MAX_REQUEST_SIZES = {
    json: 1024 * 1024,          // 1MB
    text: 10 * 1024 * 1024,     // 10MB for content
    batch: 50,                   // Max items in batch operations
} as const;

// Rate limiting defaults
export const RATE_LIMIT_DEFAULTS = {
    global: {
        maxTokens: 100,
        refillRate: 1,
        refillInterval: 600, // 100 requests per minute
    },
    perTool: {
        maxTokens: 20,
        refillRate: 1,
        refillInterval: 3000, // 20 requests per minute per tool
    },
} as const;

// Circuit breaker settings
export const CIRCUIT_BREAKER_CONFIG = {
    failureThreshold: 5,
    resetTimeout: 60000, // 1 minute
    halfOpenRequests: 3,
} as const;

// PII fields to redact in logs
export const PII_FIELDS = [
    'password',
    'app_password',
    'appPassword',
    'token',
    'access_token',
    'refresh_token',
    'api_key',
    'apiKey',
    'secret',
    'email',
    'billing',
    'shipping',
    'payment_method',
    'card_number',
    'cvv',
    'ssn',
    'phone',
    'address',
    'sensitive',
] as const;

// Allowed HTML tags for sanitization
export const ALLOWED_HTML_TAGS = [
    'p', 'br', 'b', 'i', 'strong', 'em',
    'ul', 'ol', 'li', 'a',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'blockquote', 'code', 'pre',
] as const;

// Security headers
export const SECURITY_HEADERS = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
} as const;
