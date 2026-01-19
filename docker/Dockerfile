# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production=false

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Prune dev dependencies
RUN npm prune --production

# Production stage
FROM node:20-alpine AS production

# Security: Run as non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S mcp -u 1001

WORKDIR /app

# Copy built files and production dependencies
COPY --from=builder --chown=mcp:nodejs /app/dist ./dist
COPY --from=builder --chown=mcp:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=mcp:nodejs /app/package.json ./

# Security: Set restrictive permissions
RUN chmod -R 755 /app && \
    chown -R mcp:nodejs /app

# Switch to non-root user
USER mcp

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD node -e "console.log('healthy')" || exit 1

# Environment variables (these should be overridden at runtime)
ENV NODE_ENV=production \
    LOG_LEVEL=info \
    MCP_TRANSPORT=stdio

# Labels
LABEL org.opencontainers.image.title="WordPress/WooCommerce MCP Server" \
      org.opencontainers.image.description="MCP server for controlling WordPress and WooCommerce via AI" \
      org.opencontainers.image.version="1.0.0" \
      org.opencontainers.image.authors="WP MCP Team"

# Entry point
CMD ["node", "dist/index.js"]
