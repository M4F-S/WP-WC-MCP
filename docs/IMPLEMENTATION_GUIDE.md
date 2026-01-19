# WordPress/WooCommerce MCP Server - Implementation Guide

## 🎯 Phased Implementation Strategy

This guide provides step-by-step builder prompts for implementing the MCP server in a structured, testable manner.

---

## Phase 0: Pre-Implementation Checklist

### WordPress Site Requirements

✅ **Verify your WordPress installation meets these requirements:**

- WordPress 5.6+ (for Application Passwords)
- WooCommerce 8.0+ (for REST API v3)
- HTTPS enabled (required for Application Passwords)
- Pretty permalinks enabled (not `?p=123` format)
- REST API accessible (test: `curl https://yoursite.com/wp-json/`)

### Set Up Application Password

1. Log into WordPress admin
2. Navigate to Users → Profile
3. Scroll to "Application Passwords" section
4. Enter name: "MCP Server"
5. Click "Add New Application Password"
6. **Save the password immediately** (shown only once)

### Test API Access

```bash
# Test WordPress API
curl -u 'username:xxxx xxxx xxxx xxxx xxxx xxxx' \
  https://yoursite.com/wp-json/wp/v2/posts

# Test WooCommerce API
curl -u 'username:xxxx xxxx xxxx xxxx xxxx xxxx' \
  https://yoursite.com/wp-json/wc/v3/products
```

---

## Phase 1: Project Scaffolding & Core Infrastructure

### 🛠️ Prompt 1.1: Initialize TypeScript Project with MCP SDK

Create a production-grade TypeScript project for an MCP server following these steps:

```bash
# Create project directory
mkdir wordpress-woocommerce-mcp
cd wordpress-woocommerce-mcp

# Initialize package.json
npm init -y

# Set to ESM
npm pkg set type="module"
npm pkg set engines.node=">=20.0.0"

# Install core dependencies
npm install @modelcontextprotocol/sdk zod axios winston dotenv

# Install dev dependencies
npm install -D typescript @types/node vitest tsx eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin prettier

# Create directory structure
mkdir -p src/{config,auth,transport,validators/schemas,tools/{woocommerce/{products,orders,customers,analytics},wordpress/{posts,settings,health}},services,middleware,utils,types}
mkdir -p tests/{unit,integration,e2e,security,fixtures}
mkdir -p docker docs scripts logs

# Create configuration files
touch src/index.ts src/server.ts
touch .env .env.example .gitignore .dockerignore
touch tsconfig.json vitest.config.ts eslint.config.js prettier.config.js
```

Create `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

Create `.env.example`:
```bash
# WordPress Configuration
WORDPRESS_URL=https://your-site.com
WORDPRESS_USERNAME=admin
WORDPRESS_APP_PASSWORD=xxxx xxxx xxxx xxxx xxxx xxxx

# Environment
NODE_ENV=development
LOG_LEVEL=debug

# MCP Configuration
MCP_TRANSPORT=stdio

# Rate Limiting
RATE_LIMIT_GLOBAL=100
RATE_LIMIT_WINDOW_MS=60000

# API Configuration
REQUEST_TIMEOUT=30000
MAX_RETRIES=3
RETRY_DELAY=1000
```

Add scripts to `package.json`:
```json
{
  "scripts": {
    "build": "tsc",
    "dev": "tsx watch src/index.ts",
    "start": "node dist/index.js",
    "test": "vitest",
    "test:coverage": "vitest --coverage",
    "lint": "eslint src --ext .ts",
    "lint:fix": "eslint src --ext .ts --fix",
    "format": "prettier --write \"src/**/*.ts\"",
    "type-check": "tsc --noEmit",
    "clean": "rm -rf dist"
  }
}
```

Create `.gitignore`:
```
node_modules/
dist/
.env
.env.local
*.log
logs/
coverage/
.DS_Store
.vscode/
.idea/
```

**Validation:** Run `npm install && npm run build` - should complete with no errors.

---

## Phase 2: Input Validation & Security

### 🛠️ Prompt 2.1: Create Zod Schemas

Create comprehensive validation schemas for all data types.

**`src/validators/schemas/product.schema.ts`:**
```typescript
import { z } from 'zod';

// Base product fields
const productBaseSchema = z.object({
  name: z.string().min(1).max(200),
  type: z.enum(['simple', 'grouped', 'external', 'variable']).default('simple'),
  status: z.enum(['draft', 'pending', 'private', 'publish']).default('publish'),
  description: z.string().max(10000).optional(),
  short_description: z.string().max(500).optional(),
  sku: z.string().max(100).regex(/^[a-zA-Z0-9-_]*$/).optional(),
  regular_price: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Must be a valid price').optional(),
  sale_price: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  manage_stock: z.boolean().default(false),
  stock_quantity: z.number().int().min(0).optional(),
  stock_status: z.enum(['instock', 'outofstock', 'onbackorder']).optional(),
  categories: z.array(z.object({ id: z.number().int().positive() })).optional(),
  images: z.array(z.object({ 
    src: z.string().url(),
    alt: z.string().max(200).optional() 
  })).max(10).optional(),
});

export const createProductSchema = productBaseSchema.extend({
  name: z.string().min(1).max(200), // Required for creation
});

export const updateProductSchema = productBaseSchema.partial();

export const listProductsSchema = z.object({
  page: z.number().int().min(1).default(1),
  per_page: z.number().int().min(1).max(100).default(20),
  search: z.string().max(100).optional(),
  status: z.enum(['draft', 'pending', 'private', 'publish', 'any']).optional(),
  category: z.number().int().positive().optional(),
  orderby: z.enum(['date', 'id', 'title', 'price', 'popularity']).default('date'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsInput = z.infer<typeof listProductsSchema>;
```

**`src/validators/schemas/order.schema.ts`:**
```typescript
import { z } from 'zod';

export const listOrdersSchema = z.object({
  page: z.number().int().min(1).default(1),
  per_page: z.number().int().min(1).max(100).default(20),
  status: z.enum([
    'pending', 'processing', 'on-hold', 'completed', 
    'cancelled', 'refunded', 'failed', 'any'
  ]).optional(),
  customer: z.number().int().positive().optional(),
  after: z.string().datetime().optional(),
  before: z.string().datetime().optional(),
});

export const updateOrderStatusSchema = z.object({
  order_id: z.number().int().positive(),
  status: z.enum([
    'pending', 'processing', 'on-hold', 'completed',
    'cancelled', 'refunded', 'failed'
  ]),
});

export const createRefundSchema = z.object({
  order_id: z.number().int().positive(),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Must be a valid amount'),
  reason: z.string().max(500).optional(),
  refund_payment: z.boolean().default(true),
});

export const addOrderNoteSchema = z.object({
  order_id: z.number().int().positive(),
  note: z.string().min(1).max(1000),
  customer_note: z.boolean().default(false),
});

export type ListOrdersInput = z.infer<typeof listOrdersSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type CreateRefundInput = z.infer<typeof createRefundSchema>;
export type AddOrderNoteInput = z.infer<typeof addOrderNoteSchema>;
```

**`src/validators/schemas/customer.schema.ts`:**
```typescript
import { z } from 'zod';

const addressSchema = z.object({
  first_name: z.string().max(100).optional(),
  last_name: z.string().max(100).optional(),
  company: z.string().max(200).optional(),
  address_1: z.string().max(200).optional(),
  address_2: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  postcode: z.string().max(20).optional(),
  country: z.string().length(2).optional(), // ISO 3166-1 alpha-2
  phone: z.string().max(20).optional(),
});

export const createCustomerSchema = z.object({
  email: z.string().email().max(100),
  first_name: z.string().max(100).optional(),
  last_name: z.string().max(100).optional(),
  username: z.string().min(3).max(60).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  billing: addressSchema.optional(),
  shipping: addressSchema.optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const listCustomersSchema = z.object({
  page: z.number().int().min(1).default(1),
  per_page: z.number().int().min(1).max(100).default(20),
  search: z.string().max(100).optional(),
  email: z.string().email().optional(),
  role: z.enum(['all', 'customer', 'subscriber']).default('all'),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type ListCustomersInput = z.infer<typeof listCustomersSchema>;
```

**`src/validators/schemas/post.schema.ts`:**
```typescript
import { z } from 'zod';

export const createPostSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().max(100000).optional(),
  excerpt: z.string().max(500).optional(),
  status: z.enum(['draft', 'pending', 'private', 'publish']).default('draft'),
  type: z.enum(['post', 'page']).default('post'),
  categories: z.array(z.number().int().positive()).optional(),
  tags: z.array(z.number().int().positive()).optional(),
  featured_media: z.number().int().min(0).optional(),
});

export const updatePostSchema = createPostSchema.partial();

export const listPostsSchema = z.object({
  page: z.number().int().min(1).default(1),
  per_page: z.number().int().min(1).max(100).default(20),
  search: z.string().max(100).optional(),
  status: z.enum(['draft', 'pending', 'private', 'publish', 'any']).optional(),
  type: z.enum(['post', 'page']).default('post'),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type ListPostsInput = z.infer<typeof listPostsSchema>;
```

**Validation:** Run `npm run type-check` - should pass with no errors.

---

### 🛠️ Prompt 2.2: Input Validator with Security Checks

Create `src/validators/input-validator.ts`:

```typescript
import { z } from 'zod';

export class InputValidator {
  // Blocked patterns for SQL injection
  private static readonly SQL_PATTERNS = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|FETCH|DECLARE|TRUNCATE)\b)/i,
    /(--|\/\*|\*\/|;)/,
    /(\bOR\b|\bAND\b)[\s]+[\d\w]+=[\d\w]+/i,
  ];

  // Blocked patterns for XSS
  private static readonly XSS_PATTERNS = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<iframe/gi,
    /<object/gi,
    /<embed/gi,
  ];

  // Blocked patterns for path traversal
  private static readonly PATH_TRAVERSAL_PATTERNS = [
    /\.\.\//,
    /\.\.\\/, 
    /\/etc\//i,
    /\/proc\//i,
    /c:\\/i,
  ];

  // Internal IP ranges to block (SSRF protection)
  private static readonly INTERNAL_IP_PATTERNS = [
    /^localhost$/i,
    /^127\./,
    /^0\./,
    /^10\./,
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
    /^192\.168\./,
    /^169\.254\./, // AWS metadata
    /^fc00:/i,     // IPv6 private
    /^fe80:/i,     // IPv6 link-local
  ];

  static sanitizeString(input: string): string {
    return input
      .replace(/[<>]/g, '') // Remove angle brackets
      .replace(/[\x00-\x1F\x7F]/g, '') // Remove control characters
      .trim();
  }

  static validateEmail(email: string): boolean {
    const emailSchema = z.string().email();
    return emailSchema.safeParse(email).success;
  }

  static validateUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      
      // Block dangerous protocols
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        return false;
      }
      
      // Block internal IPs (SSRF protection)
      const hostname = parsed.hostname;
      for (const pattern of this.INTERNAL_IP_PATTERNS) {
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

  static detectSQLInjection(input: string): boolean {
    for (const pattern of this.SQL_PATTERNS) {
      if (pattern.test(input)) {
        return true;
      }
    }
    return false;
  }

  static detectXSS(input: string): boolean {
    for (const pattern of this.XSS_PATTERNS) {
      if (pattern.test(input)) {
        return true;
      }
    }
    return false;
  }

  static detectPathTraversal(input: string): boolean {
    for (const pattern of this.PATH_TRAVERSAL_PATTERNS) {
      if (pattern.test(input)) {
        return true;
      }
    }
    return false;
  }

  static validateInput(input: string): { valid: boolean; reason?: string } {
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

  static sanitizeHTML(html: string): string {
    // Allow only safe tags
    const allowedTags = ['p', 'br', 'b', 'i', 'strong', 'em', 'ul', 'ol', 'li', 'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
    const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/gi;
    
    return html.replace(tagRegex, (match, tagName) => {
      if (allowedTags.includes(tagName.toLowerCase())) {
        // Remove event handlers from allowed tags
        return match.replace(/\s+on\w+="[^"]*"/gi, '');
      }
      return '';
    });
  }
}
```

**Validation:** Create and run a test:
```bash
npx tsx -e "
import { InputValidator } from './src/validators/input-validator.js';
console.log('SQL blocked:', InputValidator.detectSQLInjection('SELECT * FROM users'));
console.log('SSRF blocked:', !InputValidator.validateUrl('http://169.254.169.254/'));
console.log('Valid URL allowed:', InputValidator.validateUrl('https://example.com'));
"
```

---

### 🛠️ Prompt 2.3: Rate Limiter Service

Create `src/services/rate-limiter.service.ts`:

```typescript
interface TokenBucket {
  tokens: number;
  lastRefill: number;
}

interface RateLimitResult {
  allowed: boolean;
  remainingTokens: number;
  retryAfter?: number;
}

interface RateLimiterConfig {
  maxTokens: number;
  refillRate: number; // tokens per second
  refillInterval: number; // milliseconds
}

export class RateLimiter {
  private buckets = new Map<string, TokenBucket>();
  private config: RateLimiterConfig;
  private cleanupInterval: NodeJS.Timeout;

  constructor(config: Partial<RateLimiterConfig> = {}) {
    this.config = {
      maxTokens: config.maxTokens ?? 100,
      refillRate: config.refillRate ?? 1,
      refillInterval: config.refillInterval ?? 1000,
    };

    // Cleanup old buckets every hour to prevent memory leaks
    this.cleanupInterval = setInterval(() => this.cleanup(), 3600000);
  }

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

    const retryAfter = Math.ceil(
      (1 - bucket.tokens) / this.config.refillRate
    );

    return {
      allowed: false,
      remainingTokens: 0,
      retryAfter,
    };
  }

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

  private refillTokens(bucket: TokenBucket): void {
    const now = Date.now();
    const elapsed = now - bucket.lastRefill;
    const tokensToAdd = (elapsed / this.config.refillInterval) * this.config.refillRate;
    
    bucket.tokens = Math.min(this.config.maxTokens, bucket.tokens + tokensToAdd);
    bucket.lastRefill = now;
  }

  private cleanup(): void {
    const cutoff = Date.now() - 3600000; // 1 hour
    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.lastRefill < cutoff) {
        this.buckets.delete(key);
      }
    }
  }

  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.buckets.clear();
  }
}
```

**Validation:**
```bash
npx tsx -e "
import { RateLimiter } from './src/services/rate-limiter.service.js';
const limiter = new RateLimiter({ maxTokens: 3, refillRate: 1, refillInterval: 1000 });
for (let i = 0; i < 5; i++) {
  const result = await limiter.checkLimit('test');
  console.log(\`Request \${i+1}: \${result.allowed ? 'allowed' : 'blocked'}\`);
}
limiter.destroy();
"
```

---

## Phase 3: API Clients

### 🛠️ Prompt 3.1: WordPress & WooCommerce API Clients

Create `src/services/wordpress-api.service.ts`:

```typescript
import axios, { AxiosInstance, AxiosError } from 'axios';
import { logger } from '../utils/logger.js';
import { WordPressAPIError, NotFoundError, AuthenticationError } from '../utils/errors.js';

interface WordPressAPIConfig {
  baseUrl: string;
  username: string;
  appPassword: string;
  timeout: number;
}

export class WordPressAPIClient {
  private client: AxiosInstance;
  private circuitOpen = false;
  private failureCount = 0;
  private readonly MAX_FAILURES = 5;

  constructor(config: WordPressAPIConfig) {
    const auth = Buffer.from(`${config.username}:${config.appPassword}`).toString('base64');
    
    this.client = axios.create({
      baseURL: `${config.baseUrl}/wp-json/wp/v2`,
      timeout: config.timeout,
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.client.interceptors.response.use(
      (response) => {
        this.failureCount = 0;
        this.circuitOpen = false;
        return response;
      },
      async (error: AxiosError) => {
        this.handleError(error);
        throw error;
      }
    );
  }

  private handleError(error: AxiosError): void {
    this.failureCount++;
    
    if (this.failureCount >= this.MAX_FAILURES) {
      this.circuitOpen = true;
      logger.error('Circuit breaker opened due to repeated failures');
      setTimeout(() => {
        this.circuitOpen = false;
        this.failureCount = 0;
      }, 60000);
    }
  }

  private checkCircuit(): void {
    if (this.circuitOpen) {
      throw new WordPressAPIError('Service temporarily unavailable (circuit breaker open)');
    }
  }

  async getPosts(params: Record<string, unknown> = {}): Promise<unknown[]> {
    this.checkCircuit();
    const response = await this.client.get('/posts', { params });
    return response.data;
  }

  async getPost(id: number): Promise<unknown> {
    this.checkCircuit();
    try {
      const response = await this.client.get(`/posts/${id}`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new NotFoundError(`Post ${id} not found`);
      }
      throw error;
    }
  }

  async createPost(data: Record<string, unknown>): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.post('/posts', data);
    return response.data;
  }

  async updatePost(id: number, data: Record<string, unknown>): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.patch(`/posts/${id}`, data);
    return response.data;
  }

  async deletePost(id: number, force = false): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.delete(`/posts/${id}`, { params: { force } });
    return response.data;
  }

  async getCurrentUser(): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.get('/users/me?context=edit');
    return response.data;
  }
}
```

Create `src/services/woocommerce-api.service.ts`:

```typescript
import axios, { AxiosInstance, AxiosError } from 'axios';
import { logger } from '../utils/logger.js';
import { WordPressAPIError, NotFoundError } from '../utils/errors.js';

interface WooCommerceAPIConfig {
  baseUrl: string;
  username: string;
  appPassword: string;
  timeout: number;
}

const MAX_BATCH_SIZE = 50;

export class WooCommerceAPIClient {
  private client: AxiosInstance;
  private circuitOpen = false;
  private failureCount = 0;
  private readonly MAX_FAILURES = 5;

  constructor(config: WooCommerceAPIConfig) {
    const auth = Buffer.from(`${config.username}:${config.appPassword}`).toString('base64');
    
    this.client = axios.create({
      baseURL: `${config.baseUrl}/wp-json/wc/v3`,
      timeout: config.timeout,
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.client.interceptors.response.use(
      (response) => {
        this.failureCount = 0;
        this.circuitOpen = false;
        return response;
      },
      async (error: AxiosError) => {
        this.failureCount++;
        if (this.failureCount >= this.MAX_FAILURES) {
          this.circuitOpen = true;
          setTimeout(() => { this.circuitOpen = false; this.failureCount = 0; }, 60000);
        }
        throw error;
      }
    );
  }

  private checkCircuit(): void {
    if (this.circuitOpen) {
      throw new WordPressAPIError('Service temporarily unavailable');
    }
  }

  // Products
  async getProducts(params: Record<string, unknown> = {}): Promise<unknown[]> {
    this.checkCircuit();
    const response = await this.client.get('/products', { params });
    return response.data;
  }

  async getProduct(id: number): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.get(`/products/${id}`);
    return response.data;
  }

  async createProduct(data: Record<string, unknown>): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.post('/products', data);
    return response.data;
  }

  async updateProduct(id: number, data: Record<string, unknown>): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.put(`/products/${id}`, data);
    return response.data;
  }

  async deleteProduct(id: number, force = false): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.delete(`/products/${id}`, { params: { force } });
    return response.data;
  }

  async batchProducts(data: { create?: unknown[]; update?: unknown[]; delete?: number[] }): Promise<unknown> {
    this.checkCircuit();
    
    // Enforce batch size limit
    const totalItems = (data.create?.length ?? 0) + (data.update?.length ?? 0) + (data.delete?.length ?? 0);
    if (totalItems > MAX_BATCH_SIZE) {
      throw new Error(`Batch size ${totalItems} exceeds maximum of ${MAX_BATCH_SIZE}`);
    }
    
    const response = await this.client.post('/products/batch', data);
    return response.data;
  }

  // Orders
  async getOrders(params: Record<string, unknown> = {}): Promise<unknown[]> {
    this.checkCircuit();
    const response = await this.client.get('/orders', { params });
    return response.data;
  }

  async getOrder(id: number): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.get(`/orders/${id}`);
    return response.data;
  }

  async updateOrder(id: number, data: Record<string, unknown>): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.put(`/orders/${id}`, data);
    return response.data;
  }

  async createRefund(orderId: number, data: Record<string, unknown>): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.post(`/orders/${orderId}/refunds`, data);
    return response.data;
  }

  async addOrderNote(orderId: number, note: string, customerNote = false): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.post(`/orders/${orderId}/notes`, {
      note,
      customer_note: customerNote,
    });
    return response.data;
  }

  // Customers
  async getCustomers(params: Record<string, unknown> = {}): Promise<unknown[]> {
    this.checkCircuit();
    const response = await this.client.get('/customers', { params });
    return response.data;
  }

  async getCustomer(id: number): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.get(`/customers/${id}`);
    return response.data;
  }

  async createCustomer(data: Record<string, unknown>): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.post('/customers', data);
    return response.data;
  }

  async updateCustomer(id: number, data: Record<string, unknown>): Promise<unknown> {
    this.checkCircuit();
    const response = await this.client.put(`/customers/${id}`, data);
    return response.data;
  }
}
```

**Validation:**
```bash
npm run build
npm run type-check
```

---

## Phase 4: MCP Server Core

### 🛠️ Prompt 4.1: Base Tool & Registry

Create `src/tools/base-tool.ts`:

```typescript
import { z, ZodSchema } from 'zod';
import { ValidationError, AuthorizationError } from '../utils/errors.js';
import { InputValidator } from '../validators/input-validator.js';
import { logger } from '../utils/logger.js';

export interface ToolResult {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

export abstract class BaseTool {
  abstract name: string;
  abstract description: string;
  abstract inputSchema: Record<string, unknown>;
  protected abstract zodSchema: ZodSchema;
  protected requiredCapability?: string;

  async execute(input: unknown, capabilities: string[]): Promise<ToolResult> {
    const startTime = Date.now();
    
    try {
      // 1. Validate input with Zod
      const validated = this.validateInput(input);
      
      // 2. Check capability
      if (this.requiredCapability && !capabilities.includes(this.requiredCapability)) {
        throw new AuthorizationError(`Missing capability: ${this.requiredCapability}`);
      }
      
      // 3. Execute tool logic
      const result = await this.run(validated);
      
      logger.info('Tool executed successfully', {
        tool: this.name,
        duration: Date.now() - startTime,
      });
      
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      logger.error('Tool execution failed', { tool: this.name, error });
      return {
        content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
        isError: true,
      };
    }
  }

  protected validateInput(input: unknown): unknown {
    const result = this.zodSchema.safeParse(input);
    if (!result.success) {
      throw new ValidationError(`Invalid input: ${result.error.message}`);
    }
    
    // Additional security validation for string fields
    this.validateStrings(result.data);
    
    return result.data;
  }

  private validateStrings(obj: unknown): void {
    if (typeof obj === 'string') {
      const securityResult = InputValidator.validateInput(obj);
      if (!securityResult.valid) {
        throw new ValidationError(securityResult.reason ?? 'Invalid input');
      }
    } else if (typeof obj === 'object' && obj !== null) {
      for (const value of Object.values(obj)) {
        this.validateStrings(value);
      }
    }
  }

  protected abstract run(input: unknown): Promise<unknown>;
}
```

Create `src/tools/registry.ts`:

```typescript
import { BaseTool } from './base-tool.js';

export class ToolRegistry {
  private tools = new Map<string, BaseTool>();

  register(tool: BaseTool): void {
    this.tools.set(tool.name, tool);
  }

  get(name: string): BaseTool | undefined {
    return this.tools.get(name);
  }

  getAll(): BaseTool[] {
    return Array.from(this.tools.values());
  }

  getToolDefinitions(): Array<{ name: string; description: string; inputSchema: Record<string, unknown> }> {
    return this.getAll().map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    }));
  }
}
```

---

### 🛠️ Prompt 4.2: MCP Server Implementation

Create `src/server.ts`:

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { ToolRegistry } from './tools/registry.js';
import { logger } from './utils/logger.js';
import { RateLimiter } from './services/rate-limiter.service.js';
import { RateLimitError } from './utils/errors.js';

export class MCPServer {
  private server: Server;
  private registry: ToolRegistry;
  private rateLimiter: RateLimiter;
  private userCapabilities: string[] = [];

  constructor(registry: ToolRegistry, capabilities: string[]) {
    this.registry = registry;
    this.userCapabilities = capabilities;
    this.rateLimiter = new RateLimiter({ maxTokens: 100, refillRate: 1, refillInterval: 600 });
    
    this.server = new Server(
      {
        name: 'wordpress-woocommerce-mcp',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
  }

  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: this.registry.getToolDefinitions(),
      };
    });

    // Execute a tool
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      
      // Rate limiting
      const rateResult = await this.rateLimiter.checkLimit('global');
      if (!rateResult.allowed) {
        throw new RateLimitError(`Rate limit exceeded. Retry after ${rateResult.retryAfter}s`);
      }
      
      const tool = this.registry.get(name);
      if (!tool) {
        return {
          content: [{ type: 'text', text: `Unknown tool: ${name}` }],
          isError: true,
        };
      }

      return await tool.execute(args, this.userCapabilities);
    });
  }

  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    logger.info('MCP Server started');
  }

  async stop(): Promise<void> {
    await this.server.close();
    this.rateLimiter.destroy();
    logger.info('MCP Server stopped');
  }
}
```

---

## Phase 5: MCP Tools Implementation

### Example Tool: Create Product

Create `src/tools/woocommerce/products/create-product.tool.ts`:

```typescript
import { BaseTool, ToolResult } from '../../base-tool.js';
import { createProductSchema, CreateProductInput } from '../../../validators/schemas/product.schema.js';
import { WooCommerceAPIClient } from '../../../services/woocommerce-api.service.js';
import { InputValidator } from '../../../validators/input-validator.js';

export class CreateProductTool extends BaseTool {
  name = 'create_product';
  description = 'Create a new WooCommerce product';
  
  inputSchema = {
    type: 'object',
    properties: {
      name: { type: 'string', description: 'Product name' },
      type: { type: 'string', enum: ['simple', 'grouped', 'external', 'variable'], default: 'simple' },
      regular_price: { type: 'string', description: 'Regular price' },
      description: { type: 'string', description: 'Product description' },
      sku: { type: 'string', description: 'SKU' },
    },
    required: ['name'],
  };
  
  protected zodSchema = createProductSchema;
  protected requiredCapability = 'edit_products';
  private wcClient: WooCommerceAPIClient;

  constructor(wcClient: WooCommerceAPIClient) {
    super();
    this.wcClient = wcClient;
  }

  protected async run(input: unknown): Promise<unknown> {
    const data = input as CreateProductInput;
    
    // Validate image URLs for SSRF
    if (data.images) {
      for (const img of data.images) {
        if (!InputValidator.validateUrl(img.src)) {
          throw new Error(`Invalid image URL: ${img.src}`);
        }
      }
    }
    
    return await this.wcClient.createProduct(data);
  }
}
```

(Similar patterns for all other tools - see ARCHITECTURE.md for complete list)

---

## Phase 6: Testing

### 🛠️ Prompt 6.1: Test Setup

Create `tests/unit/validators/input-validator.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { InputValidator } from '../../../src/validators/input-validator.js';

describe('InputValidator', () => {
  describe('SSRF Protection', () => {
    it('should block localhost', () => {
      expect(InputValidator.validateUrl('http://localhost/test')).toBe(false);
    });
    
    it('should block AWS metadata endpoint', () => {
      expect(InputValidator.validateUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
    });
    
    it('should allow external HTTPS URLs', () => {
      expect(InputValidator.validateUrl('https://example.com/image.jpg')).toBe(true);
    });
  });

  describe('SQL Injection Detection', () => {
    it('should detect SELECT statement', () => {
      expect(InputValidator.detectSQLInjection('SELECT * FROM users')).toBe(true);
    });
    
    it('should allow normal text', () => {
      expect(InputValidator.detectSQLInjection('Hello World')).toBe(false);
    });
  });

  describe('XSS Detection', () => {
    it('should detect script tags', () => {
      expect(InputValidator.detectXSS('<script>alert(1)</script>')).toBe(true);
    });
    
    it('should detect javascript: protocol', () => {
      expect(InputValidator.detectXSS('javascript:alert(1)')).toBe(true);
    });
  });
});
```

**Run tests:**
```bash
npm test
npm run test:coverage
# Target: 85% overall coverage
```

---

## Phase 7: Deployment

### 🛠️ Prompt 7.1: Docker Configuration

Create `docker/Dockerfile`:

```dockerfile
# Stage 1: Build
FROM node:20.11-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Stage 2: Runtime
FROM node:20.11-alpine
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001
USER nodejs
WORKDIR /app
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --chown=nodejs:nodejs dist ./dist

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "console.log('healthy')"

CMD ["node", "dist/index.js"]
```

Create `docker/docker-compose.yml`:

```yaml
version: '3.8'
services:
  mcp-server:
    build:
      context: ..
      dockerfile: docker/Dockerfile
    environment:
      - WORDPRESS_URL=${WORDPRESS_URL}
      - WORDPRESS_USERNAME=${WORDPRESS_USERNAME}
      - WORDPRESS_APP_PASSWORD=${WORDPRESS_APP_PASSWORD}
      - NODE_ENV=production
      - LOG_LEVEL=info
    volumes:
      - ../logs:/app/logs
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '0.5'
```

---

## Final Validation Checklist

Before deploying:

- [ ] `npm run build` passes with 0 errors
- [ ] `npm run type-check` passes
- [ ] `npm run lint` passes
- [ ] `npm test` passes with 85%+ coverage
- [ ] WordPress connection tested successfully
- [ ] Security checklist from SECURITY_AUDIT_REPORT.md completed
- [ ] Container runs as non-root user
- [ ] PII redaction verified in logs

