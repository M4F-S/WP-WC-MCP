# 🤖 PROMPT FOR ANTIGRAVITY AI IDE

## Project Context

You are about to build a production-grade **WordPress/WooCommerce MCP (Model Context Protocol) Server** that enables LLMs like Claude to control WordPress sites via natural language.

**Project Location:** `/Users/mohamedfathy/Desktop/WP MCP Plugin/wordpress-woocommerce-mcp/`

---

## 🎯 YOUR MISSION

Build a complete, production-ready MCP server following the architecture and implementation guides in the `docs/` folder. You have **6 comprehensive documentation files** that provide exact specifications, security requirements, and step-by-step implementation instructions.

---

## 📋 PREREQUISITES - VERIFY BEFORE STARTING

### 1. Analyze Project Documentation

**READ THESE FILES IN THIS ORDER:**

1. **`docs/QUICK_START.md`** (5 min read)
   - Quick overview and setup steps
   - Understand the project structure

2. **`docs/ARCHITECTURE.md`** (20 min read)
   - Complete system architecture
   - Technology stack and justification
   - Security architecture
   - Error handling strategy
   - File structure (60+ files to create)

3. **`docs/IMPLEMENTATION_GUIDE.md`** (30 min read)
   - Phase-by-phase implementation prompts
   - Exact code specifications
   - Validation steps for each phase

4. **`docs/SECURITY_AUDIT_REPORT.md`** (20 min read)
   - Security vulnerabilities and fixes
   - OWASP compliance requirements
   - Security patterns to implement

5. **`docs/DEFECT_CATALOG.md`** (15 min read)
   - Complete list of issues to avoid
   - Anti-patterns with corrections

6. **`docs/AUDIT_SUMMARY.md`** (10 min read)
   - Before/after comparison
   - Final checklist

### 2. Environment Requirements

Verify the following are available:
- ✅ Node.js 20+ is installed
- ✅ npm 9+ is installed
- ✅ TypeScript is available
- ✅ Project has been initialized (via `initialize-project.sh`)

---

## 🏗️ BUILD INSTRUCTIONS

### Phase 1: Core Infrastructure (Priority: CRITICAL)

**Goal:** Set up the foundational architecture with security-first approach.

#### Task 1.1: Environment Configuration (`src/config/`)

Create these files with **EXACT specifications from IMPLEMENTATION_GUIDE.md Prompt 1.2**:

1. **`src/config/environment.ts`**
   - Implement `EnvironmentConfig` class
   - Use Zod schema validation for ALL environment variables
   - Validate: WORDPRESS_URL (HTTPS only), WORDPRESS_USERNAME, WORDPRESS_APP_PASSWORD
   - Fail fast with clear error messages
   - Export singleton instance

2. **`src/config/security.config.ts`**
   - Define security constants:
     - Forbidden patterns (SQL injection, XSS, path traversal)
     - Allowed HTTP methods
     - Maximum request sizes
     - Rate limit defaults
   - Export as typed constants

3. **`src/config/wordpress.config.ts`**
   - Define WordPress API endpoints (wp/v2, wc/v3)
   - Define capability requirements per operation
   - Define supported post types, statuses, order statuses
   - Export configuration objects

**Validation:**
```bash
npm run build
npm run type-check
# Should compile with no errors
```

---

#### Task 1.2: Authentication System (`src/auth/`)

Create these files with **EXACT specifications from IMPLEMENTATION_GUIDE.md Prompt 1.3**:

1. **`src/auth/wordpress-auth.ts`**
   - Implement `WordPressAuthenticator` class with:
     - `authenticateWithAppPassword()` - Validates credentials
     - `generateBasicAuthHeader()` - Creates Authorization header
     - `validateConnection()` - Tests WordPress REST API
     - `getUserCapabilities()` - Fetches user's WordPress capabilities
   - Circuit breaker pattern (close after 5 failures)
   - Exponential backoff for retries
   - **NEVER log credentials**

2. **`src/auth/capability-checker.ts`**
   - Implement `CapabilityChecker` class
   - Map tools to required WordPress capabilities
   - `checkCapability(tool: string, capabilities: UserCapabilities): boolean`
   - Throw `AuthorizationError` if capability missing

3. **`src/auth/auth.types.ts`**
   - Define TypeScript interfaces:
     - `AuthConfig`
     - `UserCapabilities`
     - `AuthenticationState`
     - `CircuitBreakerState`

**Validation:**
```bash
# Create test file
cat > test-auth.ts << 'EOF'
import { WordPressAuthenticator } from './src/auth/wordpress-auth.js';
const auth = new WordPressAuthenticator({
  url: process.env.WORDPRESS_URL!,
  username: process.env.WORDPRESS_USERNAME!,
  appPassword: process.env.WORDPRESS_APP_PASSWORD!,
  timeout: 30000,
});
await auth.initialize();
console.log('Capabilities:', auth.getUserCapabilities());
EOF

npx tsx test-auth.ts
# Should connect to WordPress and show capabilities
```

---

#### Task 1.3: Logging & Error Handling (`src/utils/`)

Create these files with **EXACT specifications from IMPLEMENTATION_GUIDE.md Prompt 1.4**:

1. **`src/utils/logger.ts`**
   - Winston-based structured logger
   - JSON format for production, colorized for development
   - **Automatic PII redaction** (passwords, tokens, emails, billing, shipping)
   - Context injection (tool name, execution ID, timestamp)
   - Log levels: error, warn, info, debug

2. **`src/utils/errors.ts`**
   - Custom error classes:
     - `MCPError` (base class)
     - `ValidationError` (-32602)
     - `AuthenticationError` (-32000)
     - `AuthorizationError` (-32001)
     - `NotFoundError` (-32002)
     - `RateLimitError` (-32004)
     - `WordPressAPIError` (-32603)
   - All errors must include JSON-RPC 2.0 error codes

3. **`src/middleware/error-handler.ts`**
   - Centralized error handler
   - Catch all errors, log with context
   - Transform to MCP error format
   - **Never expose sensitive information to client**

**Validation:**
```bash
cat > test-logger.ts << 'EOF'
import { logger } from './src/utils/logger.js';
logger.info('Test message', { user: 'admin', password: 'secret123' });
logger.error('Test error', { email: 'user@example.com', token: 'abc123' });
EOF

npx tsx test-logger.ts
# Check logs - should show [REDACTED] for sensitive fields
```

---

### Phase 2: Input Validation System (Priority: CRITICAL)

**Goal:** Implement multi-layer validation to prevent all injection attacks.

#### Task 2.1: Zod Schemas (`src/validators/schemas/`)

Create these files with **EXACT specifications from IMPLEMENTATION_GUIDE.md Prompt 2.1**:

1. **`src/validators/schemas/product.schema.ts`**
   - `createProductSchema` - All product creation fields
   - `updateProductSchema` - Partial update fields
   - `listProductsSchema` - Query parameters
   - Validate: prices (positive decimals), stock (non-negative ints), SKU (unique)

2. **`src/validators/schemas/order.schema.ts`**
   - `listOrdersSchema` - Query with status filters
   - `updateOrderStatusSchema` - Status transitions
   - `createRefundSchema` - Amount validation (≤ order total)
   - `addOrderNoteSchema` - Note content

3. **`src/validators/schemas/customer.schema.ts`**
   - `createCustomerSchema` - Email, username, addresses
   - `updateCustomerSchema` - Partial customer updates
   - `listCustomersSchema` - Query parameters
   - Validate: email (RFC 5322), unique constraints

4. **`src/validators/schemas/post.schema.ts`**
   - `createPostSchema` - Title, content, status
   - `updatePostSchema` - Partial post updates
   - `listPostsSchema` - Query with filters
   - Validate: HTML content (safe tags only)

5. **`src/validators/input-validator.ts`**
   - Implement `InputValidator` class with security methods:
     - `sanitizeString()` - Remove dangerous characters
     - `validateEmail()` - RFC 5322 compliant
     - `validateUrl()` - **SSRF protection** (block internal IPs)
     - `detectSQLInjection()` - Check for SQL patterns
     - `detectXSS()` - Check for script tags, event handlers
     - `detectPathTraversal()` - Block ../, /etc/, c:\
     - `sanitizeHTML()` - Allow only safe tags

**CRITICAL SECURITY REQUIREMENTS:**
- Allowlist approach (only permitted values allowed)
- Block internal IPs: localhost, 127.0.0.1, 169.254.x.x, 10.x.x.x, 192.168.x.x
- Block dangerous protocols: file://, javascript://, data://
- Validate ALL inputs before WordPress API calls

**Validation:**
```bash
cat > test-validation.ts << 'EOF'
import { createProductSchema } from './src/validators/schemas/product.schema.js';
import { InputValidator } from './src/validators/input-validator.js';

// Test valid product
const valid = createProductSchema.parse({
  name: 'Test Product',
  regular_price: '29.99',
  type: 'simple',
});
console.log('Valid:', valid);

// Test invalid product
try {
  createProductSchema.parse({ name: '', regular_price: 'invalid' });
} catch (err) {
  console.log('Caught validation error ✓');
}

// Test SSRF protection
console.log('Localhost blocked:', !InputValidator.validateUrl('http://localhost/test'));
console.log('Internal IP blocked:', !InputValidator.validateUrl('http://169.254.169.254/metadata'));
console.log('Valid URL allowed:', InputValidator.validateUrl('https://example.com/image.jpg'));
EOF

npx tsx test-validation.ts
```

---

#### Task 2.2: Rate Limiting (`src/services/`)

Create **`src/services/rate-limiter.service.ts`** with **EXACT specifications from IMPLEMENTATION_GUIDE.md Prompt 2.2**:

- Implement token bucket algorithm
- `RateLimiter` class with:
  - `checkLimit(identifier: string): Promise<RateLimitResult>`
  - Token refill logic
  - Bucket cleanup (prevent memory leaks)
- Configuration:
  - Global: 100 requests/minute
  - Refill rate: 1 token/second
  - Max tokens: 100
- Return: `{ allowed: boolean, remainingTokens: number, retryAfter?: number }`

**Validation:**
```bash
cat > test-rate-limit.ts << 'EOF'
import { RateLimiter } from './src/services/rate-limiter.service.js';

const limiter = new RateLimiter({
  maxTokens: 5,
  refillRate: 1,
  refillInterval: 1000,
});

for (let i = 0; i < 10; i++) {
  const result = await limiter.checkLimit('test-user');
  console.log(`Request ${i + 1}:`, result);
  if (!result.allowed) {
    console.log(`Rate limited! Retry after ${result.retryAfter}s`);
  }
  await new Promise(r => setTimeout(r, 500));
}
EOF

npx tsx test-rate-limit.ts
```

---

### Phase 3: WordPress & WooCommerce API Clients (Priority: HIGH)

**Goal:** Create robust HTTP clients with retry logic and error handling.

#### Task 3.1: API Clients (`src/services/`)

Create these files with **EXACT specifications from IMPLEMENTATION_GUIDE.md Prompt 3.1**:

1. **`src/services/wordpress-api.service.ts`**
   - Implement `WordPressAPIClient` class
   - Axios-based HTTP client with:
     - Request interceptor (add auth header)
     - Response interceptor (handle errors)
     - Retry logic with exponential backoff (max 3 retries)
     - Circuit breaker integration
   - Methods for:
     - `getPosts(params)`, `getPost(id)`, `createPost(data)`, `updatePost(id, data)`, `deletePost(id, force)`
     - `getSettings()`, `updateSettings(data)`
     - `getCurrentUser()`
   - Error handling:
     - 401 → `AuthenticationError`
     - 403 → `AuthorizationError`
     - 404 → `NotFoundError`
     - Network errors → retry with backoff

2. **`src/services/woocommerce-api.service.ts`**
   - Implement `WooCommerceAPIClient` class
   - Same architecture as WordPress client
   - Methods for:
     - Products: `getProducts()`, `getProduct(id)`, `createProduct(data)`, `updateProduct(id, data)`, `deleteProduct(id)`, `batchProducts(data)`
     - Orders: `getOrders()`, `getOrder(id)`, `updateOrder(id, data)`, `createRefund(orderId, data)`, `addOrderNote(orderId, note)`
     - Customers: `getCustomers()`, `getCustomer(id)`, `createCustomer(data)`, `updateCustomer(id, data)`
   - Batch operations:
     - **Maximum 50 items per batch** (not 100!)
     - Automatic chunking for larger operations
     - Progress reporting

**CRITICAL REQUIREMENTS:**
- All API calls must go through validation first
- Implement retry with exponential backoff + jitter
- Never retry on 4xx errors (except 429)
- Always retry on 5xx errors and network issues
- Timeout: 30 seconds default

**Validation:**
```bash
cat > test-api-client.ts << 'EOF'
import { WordPressAPIClient } from './src/services/wordpress-api.service.js';
import { WooCommerceAPIClient } from './src/services/woocommerce-api.service.js';
import { auth } from './src/auth/wordpress-auth.js';

const wpClient = new WordPressAPIClient(auth, process.env.WORDPRESS_URL!, 30000);
const wcClient = new WooCommerceAPIClient(auth, process.env.WORDPRESS_URL!, 30000);

// Test WordPress API
const posts = await wpClient.getPosts({ per_page: 5 });
console.log(`WordPress: Found ${posts.length} posts`);

// Test WooCommerce API
const products = await wcClient.getProducts({ per_page: 5 });
console.log(`WooCommerce: Found ${products.length} products`);
EOF

npx tsx test-api-client.ts
```

---

### Phase 4: MCP Server Core (Priority: CRITICAL)

**Goal:** Implement the MCP protocol server using official SDK.

#### Task 4.1: MCP Server (`src/server.ts` and `src/index.ts`)

Create these files following **MCP SDK best practices**:

1. **`src/tools/registry.ts`**
   - Implement `ToolRegistry` class
   - Auto-discover tools from `src/tools/` directories
   - Register tools with MCP server
   - Provide tool metadata (name, description, inputSchema)

2. **`src/tools/base-tool.ts`**
   - Abstract `BaseTool` class
   - All tools extend this
   - Provides:
     - `validateInput(input: unknown)` - Uses Zod schema
     - `checkCapability(required: string)` - Checks WordPress capability
     - `sanitize(data: any)` - Sanitizes inputs
     - `execute(input: unknown)` - Abstract method
     - Error handling wrapper

3. **`src/server.ts`**
   - Implement `MCPServer` class using `@modelcontextprotocol/sdk`
   - Initialize with:
     ```typescript
     import { Server } from '@modelcontextprotocol/sdk/server/index.js';
     import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
     ```
   - Set up handlers:
     - `ListToolsRequestSchema` → Return all registered tools
     - `CallToolRequestSchema` → Execute tool with validation
   - Connect stdio transport
   - Graceful shutdown handling

4. **`src/index.ts`**
   - Entry point
   - Load environment variables
   - Initialize authentication
   - Start MCP server
   - Handle process signals (SIGINT, SIGTERM)

**CRITICAL REQUIREMENTS:**
- Use correct ESM imports with `.js` extensions
- Validate ALL inputs before execution
- Check capabilities before tool execution
- Rate limit all tool calls
- Log all operations (with PII redaction)

---

### Phase 5: MCP Tools Implementation (Priority: HIGH)

**Goal:** Implement all WooCommerce and WordPress management tools.

#### Task 5.1: WooCommerce Product Tools (`src/tools/woocommerce/products/`)

Create these tools extending `BaseTool`:

1. **`create-product.tool.ts`**
   - Schema: name, type, regular_price, sale_price, description, sku, stock, categories, images
   - Capability: `edit_products`
   - Validate: price (positive), SKU (unique), images (valid URLs, SSRF check)

2. **`update-product.tool.ts`**
   - Schema: product_id + partial fields
   - Capability: `edit_products`
   - Validate: product exists, fields valid

3. **`list-products.tool.ts`**
   - Schema: per_page, page, status, category, search, orderby, order
   - Capability: `read`
   - Return: Summaries, not full objects

4. **`get-product.tool.ts`**
   - Schema: product_id
   - Capability: `read`
   - Return: Complete product details

5. **`delete-product.tool.ts`**
   - Schema: product_id, force
   - Capability: `delete_products`
   - Default: Move to trash (force=false)

6. **`bulk-update-products.tool.ts`**
   - Schema: Array of {product_id, fields}
   - Capability: `edit_products`
   - **Limit: 50 items maximum**
   - Chunk if needed, report progress

#### Task 5.2: WooCommerce Order Tools (`src/tools/woocommerce/orders/`)

Create these tools:

1. **`list-orders.tool.ts`** - Query orders with filters
2. **`get-order.tool.ts`** - Get complete order details
3. **`update-order-status.tool.ts`** - Change order status (validate transitions)
4. **`create-refund.tool.ts`** - Process refund (validate amount ≤ total)
5. **`add-order-note.tool.ts`** - Add note to order

#### Task 5.3: WooCommerce Customer Tools (`src/tools/woocommerce/customers/`)

Create these tools:

1. **`list-customers.tool.ts`** - Query customers
2. **`get-customer.tool.ts`** - Get customer details
3. **`create-customer.tool.ts`** - Create new customer (validate email unique)
4. **`update-customer.tool.ts`** - Update customer info

#### Task 5.4: WordPress Post Tools (`src/tools/wordpress/posts/`)

Create these tools:

1. **`create-post.tool.ts`** - Create blog post/page
2. **`update-post.tool.ts`** - Update post
3. **`list-posts.tool.ts`** - Query posts
4. **`delete-post.tool.ts`** - Delete post

#### Task 5.5: WordPress Settings Tools (`src/tools/wordpress/settings/`)

Create these tools:

1. **`get-site-settings.tool.ts`** - Get site settings
2. **`update-site-title.tool.ts`** - Update site title/description
3. **`get-site-status.tool.ts`** - Get WordPress version, status

---

### Phase 6: Testing (Priority: CRITICAL)

**Goal:** Achieve 85% code coverage with comprehensive tests.

#### Task 6.1: Unit Tests (`tests/unit/`)

Create test files for:
- All validators (`validators/*.test.ts`)
- All tools (`tools/**/*.test.ts`)
- All services (`services/*.test.ts`)
- Authentication (`auth/*.test.ts`)

Use Vitest:
```typescript
import { describe, it, expect } from 'vitest';
import { createProductSchema } from '../src/validators/schemas/product.schema.js';

describe('Product Schema', () => {
  it('validates correct product', () => {
    const product = { name: 'Test', regular_price: '29.99' };
    expect(() => createProductSchema.parse(product)).not.toThrow();
  });
  
  it('rejects invalid price', () => {
    const product = { name: 'Test', regular_price: 'invalid' };
    expect(() => createProductSchema.parse(product)).toThrow();
  });
});
```

#### Task 6.2: Integration Tests (`tests/integration/`)

Create tests that call real WordPress API:
- `wordpress-api.test.ts` - Test all WordPress API methods
- `woocommerce-api.test.ts` - Test all WooCommerce API methods
- `mcp-protocol.test.ts` - Test MCP protocol compliance

#### Task 6.3: Security Tests (`tests/security/`)

Create security-focused tests:
- `injection.test.ts` - Test SQL injection, XSS, path traversal prevention
- `auth.test.ts` - Test authentication, circuit breaker, re-auth
- `rate-limit.test.ts` - Test rate limiting works correctly
- `ssrf.test.ts` - Test SSRF protection blocks internal IPs

**Coverage Requirements:**
- Overall: 85% minimum
- Critical paths: 100% (auth, validation, refunds)
- Tools: 90% minimum
- Services: 95% minimum

---

### Phase 7: Deployment Configuration (Priority: MEDIUM)

#### Task 7.1: Docker Setup

Create **`docker/Dockerfile`**:
```dockerfile
FROM node:20.11-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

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

Create **`docker/docker-compose.yml`**:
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
    resources:
      limits:
        memory: 512M
        cpus: '0.5'
```

---

## 🔒 SECURITY REQUIREMENTS (NON-NEGOTIABLE)

You **MUST** implement these security controls:

### 1. Input Validation
- ✅ All inputs validated with Zod schemas
- ✅ Allowlist approach (not blocklist)
- ✅ Multi-layer validation pipeline
- ✅ SSRF protection (block internal IPs)
- ✅ SQL injection prevention
- ✅ XSS prevention
- ✅ Path traversal prevention

### 2. Authentication & Authorization
- ✅ WordPress Application Passwords (not admin password)
- ✅ Circuit breaker (stop after 5 failures)
- ✅ Automatic re-authentication on 401
- ✅ Capability checking before all operations
- ✅ Credentials never logged

### 3. Rate Limiting
- ✅ Token bucket algorithm
- ✅ 100 requests/minute global limit
- ✅ Per-tool limits
- ✅ Graceful degradation with Retry-After

### 4. Logging & Monitoring
- ✅ Structured JSON logging
- ✅ Automatic PII redaction
- ✅ Audit trail for all operations
- ✅ No sensitive data in logs

### 5. Error Handling
- ✅ Generic errors to clients
- ✅ Detailed errors in logs only
- ✅ JSON-RPC 2.0 error codes
- ✅ No stack traces to clients

### 6. Container Security
- ✅ Run as non-root user
- ✅ Multi-stage build
- ✅ Resource limits
- ✅ Health checks

---

## ✅ VALIDATION REQUIREMENTS

After each phase, you MUST:

1. **Run TypeScript Compiler:**
   ```bash
   npm run build
   # Must complete with 0 errors
   ```

2. **Run Type Checker:**
   ```bash
   npm run type-check
   # Must pass with 0 errors
   ```

3. **Run Tests:**
   ```bash
   npm test
   # Must achieve 85% coverage
   ```

4. **Run Linter:**
   ```bash
   npm run lint
   # Must pass with 0 errors
   ```

5. **Test WordPress Connection:**
   ```bash
   # Create and run test scripts
   # Must connect successfully to WordPress
   ```

---

## 📊 FINAL DELIVERABLES

When complete, provide:

### 1. Code Metrics Report
```
Total Files Created: ___
Total Lines of Code: ___
TypeScript Errors: 0
Lint Errors: 0
Test Coverage: ___%
Tests Passing: ___/___
```

### 2. Security Checklist
```
✅ Input validation implemented
✅ SSRF protection working
✅ Rate limiting functional
✅ PII redaction verified
✅ Capability checking working
✅ Circuit breaker tested
✅ No credentials in code
✅ Container runs as non-root
```

### 3. Functionality Report
```
✅ Can connect to WordPress
✅ Can authenticate with App Password
✅ Can list products
✅ Can create product
✅ Can update product
✅ Can delete product
✅ Can list orders
✅ Can update order status
✅ Can create refund
✅ Can list customers
✅ Can create post
✅ Can update settings
✅ Rate limiting prevents abuse
✅ Errors handled gracefully
```

### 4. Known Issues
List any issues, limitations, or warnings:
```
- [Issue 1 if any]
- [Issue 2 if any]
```

### 5. Next Steps
```
- [ ] Configure .env with real WordPress credentials
- [ ] Test with real WordPress site
- [ ] Run security audit: npm run security:audit
- [ ] Deploy to staging environment
- [ ] Perform penetration testing
- [ ] Deploy to production
```

---

## 🚨 CRITICAL REMINDERS

1. **NEVER hardcode credentials** - Always use environment variables
2. **NEVER log sensitive data** - Always redact PII
3. **ALWAYS validate inputs** - Multi-layer validation required
4. **ALWAYS check capabilities** - Before WordPress operations
5. **ALWAYS use .js extensions** - In ESM imports
6. **ALWAYS limit batch size** - Maximum 50 items
7. **ALWAYS implement retry logic** - With exponential backoff
8. **ALWAYS run tests** - Before marking phase complete

---

## 🎯 SUCCESS CRITERIA

Your implementation is successful when:

- ✅ All 85+ files created following architecture
- ✅ Zero TypeScript compilation errors
- ✅ 85%+ test coverage achieved
- ✅ All security controls implemented
- ✅ Can perform all 22+ MCP tools via LLM
- ✅ Rate limiting prevents abuse
- ✅ Errors are clear and actionable
- ✅ No PII in logs verified
- ✅ Container runs securely as non-root
- ✅ WordPress connection stable

---

## 📞 IF YOU ENCOUNTER ISSUES

If you hit any blockers:

1. **Check Documentation:**
   - Re-read relevant section in ARCHITECTURE.md
   - Review IMPLEMENTATION_GUIDE.md prompts
   - Check SECURITY_AUDIT_REPORT.md for security patterns

2. **Common Issues:**
   - Import errors → Check .js extensions in imports
   - Type errors → Review type definitions in docs
   - API errors → Verify WordPress is accessible
   - Auth errors → Check Application Password format

3. **Debugging:**
   - Set LOG_LEVEL=debug
   - Check logs/ directory
   - Use npm run type-check
   - Run individual test files

---

## 🎉 FINAL INSTRUCTION

**START HERE:**

1. Read all documentation files in order (90 minutes)
2. Understand the complete architecture
3. Begin Phase 1: Core Infrastructure
4. Implement phase by phase
5. Validate after each phase
6. Provide comprehensive report when complete

**REMEMBER:** This is a production system handling e-commerce. Security and correctness are paramount. Follow the architecture exactly as specified.

**You have everything you need. The documentation is complete, comprehensive, and production-grade. Build with confidence!**

🚀 **BEGIN IMPLEMENTATION NOW!**
