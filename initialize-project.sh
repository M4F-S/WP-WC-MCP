#!/bin/bash

# WordPress/WooCommerce MCP Server - Quick Start Script
# This script initializes the project with correct structure and dependencies

set -e  # Exit on error

echo "🚀 Initializing WordPress/WooCommerce MCP Server..."
echo ""

# Check Node.js version
echo "📦 Checking Node.js version..."
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
    echo "❌ Error: Node.js 20+ required. Current version: $(node -v)"
    exit 1
fi
echo "✅ Node.js version: $(node -v)"
echo ""

# Create project directory
PROJECT_NAME="wordpress-woocommerce-mcp"
echo "📁 Creating project directory: $PROJECT_NAME"
mkdir -p "$PROJECT_NAME"
cd "$PROJECT_NAME"

# Initialize package.json
echo "📝 Initializing package.json..."
cat > package.json << 'EOF'
{
  "name": "wordpress-woocommerce-mcp",
  "version": "1.0.0",
  "description": "Model Context Protocol server for WordPress and WooCommerce",
  "type": "module",
  "main": "dist/index.js",
  "engines": {
    "node": ">=20.0.0"
  },
  "scripts": {
    "build": "tsc",
    "dev": "tsx watch src/index.ts",
    "start": "node dist/index.js",
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest --coverage",
    "lint": "eslint src --ext .ts",
    "lint:fix": "eslint src --ext .ts --fix",
    "format": "prettier --write \"src/**/*.ts\"",
    "type-check": "tsc --noEmit",
    "clean": "rm -rf dist",
    "security:audit": "npm audit && node scripts/security-check.js"
  },
  "keywords": ["mcp", "wordpress", "woocommerce", "llm", "claude"],
  "author": "",
  "license": "MIT"
}
EOF

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
echo "   This may take a few minutes..."
npm install --save \
    @modelcontextprotocol/sdk \
    zod \
    axios \
    winston \
    dotenv

npm install --save-dev \
    typescript \
    @types/node \
    vitest \
    @vitest/coverage-v8 \
    tsx \
    eslint \
    @eslint/js \
    @typescript-eslint/parser \
    @typescript-eslint/eslint-plugin \
    prettier

# Create directory structure
echo ""
echo "📂 Creating directory structure..."
mkdir -p src/config
mkdir -p src/auth
mkdir -p src/transport
mkdir -p src/validators/schemas
mkdir -p src/tools/woocommerce/products
mkdir -p src/tools/woocommerce/orders
mkdir -p src/tools/woocommerce/customers
mkdir -p src/tools/woocommerce/analytics
mkdir -p src/tools/wordpress/posts
mkdir -p src/tools/wordpress/settings
mkdir -p src/tools/wordpress/health
mkdir -p src/services
mkdir -p src/middleware
mkdir -p src/utils
mkdir -p src/types
mkdir -p tests/unit
mkdir -p tests/integration
mkdir -p tests/e2e
mkdir -p tests/security
mkdir -p tests/fixtures
mkdir -p docker
mkdir -p docs
mkdir -p scripts
mkdir -p logs

# Create tsconfig.json
echo "⚙️  Creating tsconfig.json..."
cat > tsconfig.json << 'EOF'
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
EOF

# Create vitest.config.ts
echo "⚙️  Creating vitest.config.ts..."
cat > vitest.config.ts << 'EOF'
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'dist/', 'tests/'],
    },
  },
});
EOF

# Create .env.example
echo "⚙️  Creating .env.example..."
cat > .env.example << 'EOF'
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
EOF

# Create .gitignore
echo "⚙️  Creating .gitignore..."
cat > .gitignore << 'EOF'
# Dependencies
node_modules/

# Build output
dist/

# Environment
.env
.env.local
.env.*.local

# Logs
*.log
logs/

# Testing
coverage/

# IDE
.DS_Store
.vscode/
.idea/
*.swp
*.swo

# OS
Thumbs.db
EOF

# Create .dockerignore
cat > .dockerignore << 'EOF'
node_modules
dist
.env
.env.local
*.log
logs
coverage
.git
.gitignore
README.md
.vscode
.idea
EOF

# Create ESLint config
echo "⚙️  Creating ESLint config..."
cat > eslint.config.js << 'EOF'
import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';

export default [
  js.configs.recommended,
  {
    files: ['src/**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-console': 'warn',
    },
  },
];
EOF

# Create Prettier config
cat > prettier.config.js << 'EOF'
export default {
  semi: true,
  trailingComma: 'es5',
  singleQuote: true,
  printWidth: 100,
  tabWidth: 2,
};
EOF

# Create placeholder README.md
echo "📄 Creating README.md..."
cat > README.md << 'EOF'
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
EOF

# Create minimal index.ts placeholder
echo "📄 Creating src/index.ts..."
cat > src/index.ts << 'EOF'
/**
 * WordPress/WooCommerce MCP Server
 * Entry point
 */

import { config } from 'dotenv';

// Load environment variables
config();

console.log('🚀 WordPress/WooCommerce MCP Server');
console.log('📝 This is a placeholder. Follow the implementation guide to build the server.');
console.log('📖 See docs/IMPLEMENTATION_GUIDE.md');

// TODO: Implement according to IMPLEMENTATION_GUIDE.md
EOF

# Create logs directory with .gitkeep
touch logs/.gitkeep

# Move documentation files to docs/
echo ""
echo "📚 Organizing documentation..."
mv ../ARCHITECTURE.md docs/ 2>/dev/null || true
mv ../IMPLEMENTATION_GUIDE.md docs/ 2>/dev/null || true
mv ../SECURITY_AUDIT_REPORT.md docs/ 2>/dev/null || true
mv ../QUICK_START.md docs/ 2>/dev/null || true
mv ../AUDIT_SUMMARY.md docs/ 2>/dev/null || true
mv ../DEFECT_CATALOG.md docs/ 2>/dev/null || true
mv ../PROMPT_FOR_ANTIGRAVITY.md docs/ 2>/dev/null || true
cp ../README.md docs/PROJECT_README.md 2>/dev/null || true

# Test build
echo ""
echo "🧪 Testing build..."
npm run build

# Final summary
echo ""
echo "✅ Project initialized successfully!"
echo ""
echo "📍 Project location: $(pwd)"
echo ""
echo "🎯 Next steps:"
echo "   1. Copy .env.example to .env and add your WordPress credentials"
echo "   2. Review docs/ARCHITECTURE.md for system overview"
echo "   3. Follow docs/IMPLEMENTATION_GUIDE.md to build the server"
echo "   4. Review docs/SECURITY_AUDIT_REPORT.md for security compliance"
echo ""
echo "🛠️  Development commands:"
echo "   npm run dev          - Start development server"
echo "   npm run build        - Build for production"
echo "   npm test             - Run tests"
echo "   npm run lint         - Lint code"
echo ""
echo "🔐 Remember to set up WordPress Application Password!"
echo "   WordPress Admin → Users → Profile → Application Passwords"
echo ""
echo "Happy coding! 🚀"
