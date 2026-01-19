# WordPress/WooCommerce MCP Server

A secure Model Context Protocol (MCP) server that enables LLMs like Claude to interact with WordPress and WooCommerce sites via natural language.

## Features

- 🔐 Secure WordPress authentication via Application Passwords
- 🛍️ Complete WooCommerce management (products, orders, customers)
- 📝 WordPress content management (posts, pages, settings)
- ✅ Production-ready with comprehensive validation and error handling
- 🚀 Built with TypeScript and the official MCP SDK

## Prerequisites

- Node.js 20+
- WordPress 5.6+ with HTTPS
- WooCommerce 8.0+ (for e-commerce features)
- WordPress Application Password configured

## Quick Start

1. **Set up WordPress Application Password:**
   - Log into WordPress admin
   - Go to Users → Profile
   - Scroll to "Application Passwords"
   - Create a new password named "MCP Server"
   - Save the password (shown only once)

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your WordPress credentials
   ```

3. **Build and run:**
   ```bash
   npm run build
   npm start
   ```

4. **Test the connection:**
   ```bash
   # In development mode
   npm run dev
   ```

## Development

- `npm run dev` - Start development server with auto-reload
- `npm run build` - Build for production
- `npm test` - Run tests
- `npm run lint` - Lint code
- `npm run type-check` - Check TypeScript types

## Documentation

- [Architecture](docs/ARCHITECTURE.md) - System architecture and design
- [Security](docs/SECURITY_AUDIT_REPORT.md) - Security audit and compliance
- [Implementation Guide](docs/IMPLEMENTATION_GUIDE.md) - Step-by-step build guide

## Security

This project implements security best practices including:
- Input validation with Zod schemas
- Rate limiting (100 req/min default)
- WordPress capability checking
- PII redaction in logs
- SSRF protection
- Circuit breaker pattern

See [SECURITY_AUDIT_REPORT.md](docs/SECURITY_AUDIT_REPORT.md) for details.

## License

MIT
