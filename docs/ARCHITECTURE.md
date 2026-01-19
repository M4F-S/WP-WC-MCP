# WordPress/WooCommerce MCP Server - Production Architecture v2.0

## Executive Summary

This MCP server provides secure, LLM-controlled access to WordPress and WooCommerce via the Model Context Protocol. Built with TypeScript and designed for containerized deployment in Anthropic's sandbox environment.

## System Architecture

### High-Level Flow

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────────┐
│                 │  stdio  │                  │  HTTPS  │                     │
│  Claude/LLM     │────────▶│  MCP Server      │────────▶│  WordPress/WC Site  │
│  (MCP Client)   │◀────────│  (Node.js/TS)    │◀────────│  (REST API)         │
│                 │ JSON-RPC│                  │  JSON   │                     │
└─────────────────┘         └──────────────────┘         └─────────────────────┘
                                     │
                                     ├─ Input Validation (Zod)
                                     ├─ Authentication (App Passwords/JWT)
                                     ├─ Rate Limiting (Token Bucket)
                                     ├─ Audit Logging (Winston)
                                     └─ Error Handling (Custom Errors)
```

### Technology Stack

| Component | Technology | Version | Justification |
|-----------|-----------|---------|---------------|
| Runtime | Node.js | 20.x LTS | Stability, security updates |
| Language | TypeScript | ^5.3.0 | Type safety, IDE support |
| MCP SDK | @modelcontextprotocol/sdk | ^1.0.0 | Official protocol implementation |
| Validation | Zod | ^3.22.0 | Runtime type validation, schema inference |
| HTTP Client | Axios | ^1.6.0 | Interceptors, retry logic, timeout handling |
| Logging | Winston | ^3.11.0 | Structured logging, multiple transports |
| Testing | Vitest | ^1.0.0 | Fast, TypeScript-native, ESM support |
| Container | Docker | Latest | Sandbox isolation, reproducible builds |

### Directory Structure

```
wordpress-woocommerce-mcp/
├── src/
│   ├── index.ts                      # Entry point
│   ├── server.ts                     # MCP server initialization
│   │
│   ├── config/
│   │   ├── environment.ts            # Environment variable validation
│   │   ├── wordpress.config.ts       # WordPress connection settings
│   │   └── security.config.ts        # Security constants & policies
│   │
│   ├── auth/
│   │   ├── wordpress-auth.ts         # Application Password handler
│   │   ├── jwt-handler.ts            # JWT authentication (optional)
│   │   ├── capability-checker.ts     # WordPress capability validation
│   │   └── auth.types.ts             # Authentication type definitions
│   │
│   ├── transport/
│   │   ├── stdio-transport.ts        # Stdio MCP transport
│   │   ├── message-validator.ts      # MCP message validation
│   │   └── transport.types.ts        # Transport type definitions
│   │
│   ├── validators/
│   │   ├── input-validator.ts        # Input sanitization
│   │   ├── schema-validator.ts       # Zod schema validation
│   │   ├── wordpress-validator.ts    # WP-specific validation
│   │   └── schemas/                  # Zod schema definitions
│   │       ├── product.schema.ts
│   │       ├── order.schema.ts
│   │       ├── customer.schema.ts
│   │       ├── post.schema.ts
│   │       └── plugin.schema.ts
│   │
│   ├── tools/
│   │   ├── registry.ts               # Tool registration system
│   │   ├── base-tool.ts              # Abstract base tool class
│   │   │
│   │   ├── woocommerce/
│   │   │   ├── products/
│   │   │   │   ├── create-product.tool.ts
│   │   │   │   ├── update-product.tool.ts
│   │   │   │   ├── list-products.tool.ts
│   │   │   │   ├── get-product.tool.ts
│   │   │   │   ├── delete-product.tool.ts
│   │   │   │   └── bulk-update-products.tool.ts
│   │   │   │
│   │   │   ├── orders/
│   │   │   │   ├── list-orders.tool.ts
│   │   │   │   ├── get-order.tool.ts
│   │   │   │   ├── update-order-status.tool.ts
│   │   │   │   ├── create-refund.tool.ts
│   │   │   │   └── add-order-note.tool.ts
│   │   │   │
│   │   │   ├── customers/
│   │   │   │   ├── list-customers.tool.ts
│   │   │   │   ├── get-customer.tool.ts
│   │   │   │   ├── update-customer.tool.ts
│   │   │   │   └── create-customer.tool.ts
│   │   │   │
│   │   │   └── analytics/
│   │   │       ├── get-sales-report.tool.ts
│   │   │       ├── get-top-products.tool.ts
│   │   │       └── get-low-stock.tool.ts
│   │   │
│   │   └── wordpress/
│   │       ├── posts/
│   │       │   ├── create-post.tool.ts
│   │       │   ├── update-post.tool.ts
│   │       │   ├── list-posts.tool.ts
│   │       │   └── delete-post.tool.ts
│   │       │
│   │       ├── settings/
│   │       │   ├── get-site-settings.tool.ts
│   │       │   ├── update-site-title.tool.ts
│   │       │   └── update-site-description.tool.ts
│   │       │
│   │       └── health/
│   │           └── get-site-status.tool.ts
│   │
│   ├── services/
│   │   ├── wordpress-api.service.ts  # WordPress REST API client
│   │   ├── woocommerce-api.service.ts # WooCommerce REST API client
│   │   ├── rate-limiter.service.ts   # Token bucket rate limiter
│   │   └── cache.service.ts          # Response caching (optional)
│   │
│   ├── middleware/
│   │   ├── error-handler.ts          # Centralized error handling
│   │   ├── request-logger.ts         # Request/response logging
│   │   ├── rate-limiter.ts           # Rate limiting middleware
│   │   └── sanitizer.ts              # Response sanitization
│   │
│   ├── utils/
│   │   ├── logger.ts                 # Winston logger configuration
│   │   ├── errors.ts                 # Custom error classes
│   │   ├── retry.ts                  # Exponential backoff retry
│   │   ├── crypto.ts                 # Cryptographic utilities
│   │   └── validators.ts             # Shared validation utilities
│   │
│   └── types/
│       ├── mcp.types.ts              # MCP protocol types
│       ├── wordpress.types.ts        # WordPress API types
│       ├── woocommerce.types.ts      # WooCommerce API types
│       └── global.types.ts           # Shared type definitions
│
├── tests/
│   ├── unit/                         # Unit tests
│   │   ├── validators/
│   │   ├── tools/
│   │   └── services/
│   │
│   ├── integration/                  # Integration tests
│   │   ├── wordpress-api.test.ts
│   │   ├── woocommerce-api.test.ts
│   │   └── mcp-protocol.test.ts
│   │
│   ├── e2e/                          # End-to-end tests
│   │   └── full-workflow.test.ts
│   │
│   ├── security/                     # Security tests
│   │   ├── injection.test.ts
│   │   ├── auth.test.ts
│   │   └── rate-limit.test.ts
│   │
│   └── fixtures/                     # Test data
│       ├── products.json
│       ├── orders.json
│       └── responses.json
│
├── scripts/
│   ├── setup.sh                      # Initial setup script
│   ├── test.sh                       # Run all tests
│   ├── build.sh                      # Production build
│   └── docker-build.sh               # Container build
│
├── docker/
│   ├── Dockerfile                    # Production container
│   ├── Dockerfile.dev                # Development container
│   └── docker-compose.yml            # Orchestration
│
├── docs/
│   ├── ARCHITECTURE.md               # This file
│   ├── API_REFERENCE.md              # Complete API documentation
│   ├── SECURITY.md                   # Security guidelines
│   ├── DEPLOYMENT.md                 # Deployment guide
│   ├── TROUBLESHOOTING.md            # Common issues
│   ├── EXAMPLES.md                   # Usage examples
│   └── CONTRIBUTING.md               # Contribution guidelines
│
├── .env.example                      # Environment variable template
├── .gitignore
├── .dockerignore
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── eslint.config.js
├── prettier.config.js
└── README.md
```

## Core Design Principles

### 1. Security-First Architecture

- **Zero Trust**: All inputs are untrusted until validated
- **Principle of Least Privilege**: Minimal WordPress user permissions
- **Defense in Depth**: Multiple layers of validation and sanitization
- **Audit Everything**: All operations logged with full context

### 2. Fail-Safe Defaults

- Operations default to dry-run mode for destructive actions
- Unknown inputs are rejected (allowlist, not blocklist)
- Errors fail closed (deny access on auth failure)
- Timeout all external requests (default: 30s)

### 3. MCP Protocol Compliance

- Strict adherence to JSON-RPC 2.0 specification
- Proper tool schema definitions with complete JSON Schema
- Graceful error handling with actionable messages
- Support for stdio transport (SSE for future)

### 4. WordPress/WooCommerce Best Practices

- Use official REST API v2 (WordPress) and v3 (WooCommerce)
- Application Passwords for authentication (WordPress 5.6+)
- Capability checks before all operations
- Respect WordPress nonces where required
- Handle multisite installations correctly

## Security Architecture

### Authentication Flow

```
1. Client provides credentials via environment variables
2. Server validates credentials on startup
3. Server obtains WordPress user capabilities
4. Each tool execution verifies required capability
5. Authentication header added to each API request
6. Server handles 401/403 responses with re-authentication
```

### Input Validation Pipeline

```
LLM Input → Zod Schema Validation → Sanitization → WordPress Validator → API Call
            ↓ FAIL                  ↓ FAIL         ↓ FAIL
            Error Response          Error Response  Error Response
```

### Rate Limiting Strategy

- **Global**: 100 requests/minute across all tools
- **Per-Tool**: Configurable limits per tool type
- **Per-Endpoint**: WordPress API-specific limits
- **Algorithm**: Token bucket with refill rate
- **Response**: HTTP 429 with Retry-After header

### Audit Logging

All operations logged with:
- Timestamp (ISO 8601)
- Tool name
- Input parameters (sanitized)
- WordPress user context
- Result (success/failure)
- Error details (if applicable)
- Execution time

**Never logged**: Passwords, tokens, PII, full customer data

## Error Handling Strategy

### Error Taxonomy

| Error Type | HTTP Code | MCP Error Code | Retry? | Example |
|-----------|-----------|----------------|--------|---------|
| ValidationError | 400 | -32602 | No | Invalid product price |
| AuthenticationError | 401 | -32000 | Yes | Invalid credentials |
| AuthorizationError | 403 | -32001 | No | Insufficient permissions |
| NotFoundError | 404 | -32002 | No | Product ID doesn't exist |
| ConflictError | 409 | -32003 | No | Duplicate SKU |
| RateLimitError | 429 | -32004 | Yes | Too many requests |
| ServerError | 500 | -32603 | Yes | WordPress API error |
| TimeoutError | 504 | -32005 | Yes | Request timeout |

### Retry Strategy

- **Exponential Backoff**: Initial delay 1s, max delay 30s
- **Jitter**: Random 0-500ms to prevent thundering herd
- **Max Retries**: 3 attempts for transient errors
- **Circuit Breaker**: Stop retrying after 5 consecutive failures

## Performance Optimization

### Caching Strategy

- **WordPress Settings**: Cache for 5 minutes
- **Product Categories**: Cache for 10 minutes
- **Customer Data**: No caching (privacy)
- **Order Data**: No caching (real-time critical)

### Batch Operations

- **Maximum Batch Size**: 50 items (not 100, to prevent timeouts)
- **Parallel Requests**: Max 5 concurrent API calls
- **Chunking**: Automatically chunk large operations
- **Progress Reporting**: Report progress for batches >10 items

## MCP Tool Design Pattern

Every tool follows this structure:

```typescript
export class ExampleTool extends BaseTool {
  name = 'example_tool';
  description = 'Clear, concise description for LLM';
  
  inputSchema = {
    type: 'object',
    properties: {
      param1: { type: 'string', description: 'What this param does' }
    },
    required: ['param1']
  };
  
  async execute(input: unknown): Promise<ToolResult> {
    // 1. Validate input with Zod
    const validated = this.validateInput(input);
    
    // 2. Check WordPress capabilities
    await this.checkCapability('edit_posts');
    
    // 3. Sanitize inputs
    const sanitized = this.sanitize(validated);
    
    // 4. Execute API call with retry
    const result = await this.apiClient.call(sanitized);
    
    // 5. Format response
    return this.formatResponse(result);
  }
}
```

## Deployment Architecture

### Container Requirements

- **Base Image**: node:20-alpine
- **User**: Non-root (node:node)
- **Health Check**: HTTP endpoint at /health
- **Resource Limits**: 512MB RAM, 0.5 CPU
- **Restart Policy**: unless-stopped
- **Log Driver**: json-file with rotation

### Environment Variables

Required:
- `WORDPRESS_URL`: Full URL to WordPress site (https://example.com)
- `WORDPRESS_USERNAME`: WordPress username
- `WORDPRESS_APP_PASSWORD`: Application password
- `NODE_ENV`: production | development | test
- `LOG_LEVEL`: error | warn | info | debug

Optional:
- `MCP_TRANSPORT`: stdio (default) | sse
- `RATE_LIMIT_GLOBAL`: Default 100/minute
- `REQUEST_TIMEOUT`: Default 30000ms
- `ENABLE_CACHE`: Default false
- `AUDIT_LOG_PATH`: Default ./logs/audit.log

### Health Checks

The server exposes a `/health` endpoint (when using SSE transport) that returns:

```json
{
  "status": "healthy",
  "timestamp": "2025-01-18T12:00:00Z",
  "wordpress": {
    "connected": true,
    "version": "6.4.2",
    "capabilities": ["edit_posts", "manage_woocommerce"]
  },
  "woocommerce": {
    "active": true,
    "version": "8.5.0"
  },
  "uptime": 86400
}
```

## Testing Strategy

### Test Pyramid

```
        /\
       /  \      E2E Tests (5%)
      /    \     - Full workflows
     /------\    - MCP protocol compliance
    /        \   
   /  Integration Tests (15%)
  /    - WordPress API
 /     - WooCommerce API
/------\     
        \    Unit Tests (80%)
         \   - Validators
          \  - Tools
           \ - Services
```

### Coverage Requirements

- **Overall**: 85% minimum
- **Critical Paths**: 100% (auth, validation, payments)
- **Tools**: 90% minimum
- **Services**: 95% minimum

## Monitoring & Observability

### Structured Logging

All logs in JSON format:

```json
{
  "timestamp": "2025-01-18T12:00:00Z",
  "level": "info",
  "tool": "create_product",
  "message": "Product created successfully",
  "context": {
    "product_id": 123,
    "execution_time_ms": 450,
    "wordpress_user": "admin"
  }
}
```

### Metrics to Track

- Request count per tool
- Average execution time per tool
- Error rate by error type
- Rate limit hits
- Authentication failures
- WordPress API response times

## Future Enhancements (Post-MVP)

1. **Webhook Support**: Real-time WordPress events
2. **GraphQL Support**: More efficient data fetching
3. **Multi-site Support**: Manage WordPress multisite networks
4. **Plugin Marketplace**: Install premium plugins
5. **Advanced Analytics**: Custom WooCommerce reports
6. **Backup/Restore**: Automated WordPress backups
7. **SEO Tools**: Yoast/RankMath integration
8. **Media Management**: Upload and manage media library

## Compliance & Standards

- **MCP Protocol**: v1.0 compliant
- **WordPress Coding Standards**: PSR-12 where applicable
- **Security**: OWASP API Security Top 10
- **Privacy**: GDPR-compliant data handling
- **Logging**: Syslog RFC 5424

## References

- [Model Context Protocol Specification](https://modelcontextprotocol.io/docs)
- [WordPress REST API Handbook](https://developer.wordpress.org/rest-api/)
- [WooCommerce REST API Documentation](https://woocommerce.github.io/woocommerce-rest-api-docs/)
- [WordPress Application Passwords](https://make.wordpress.org/core/2020/11/05/application-passwords-integration-guide/)
