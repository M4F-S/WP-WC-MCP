# 🚀 QUICK START GUIDE - WordPress/WooCommerce MCP Server

## ⚡ 5-Minute Setup

### Prerequisites Check
```bash
# Check Node.js version (need 20+)
node -v

# Check npm version
npm -v
```

### Initialize Project
```bash
cd "/Users/mohamedfathy/Desktop/WP MCP Plugin"
chmod +x initialize-project.sh
./initialize-project.sh
```

### Configure WordPress
```bash
cd wordpress-woocommerce-mcp
cp .env.example .env
nano .env  # Add your WordPress credentials
```

Required .env values:
```
WORDPRESS_URL=https://your-site.com
WORDPRESS_USERNAME=your-admin-username
WORDPRESS_APP_PASSWORD=xxxx xxxx xxxx xxxx xxxx xxxx
```

### Verify Connection
```bash
# Test WordPress API
curl -u 'username:password' https://your-site.com/wp-json/wp/v2/posts

# Test WooCommerce API
curl -u 'username:password' https://your-site.com/wp-json/wc/v3/products
```

### Start Development
```bash
npm run dev
```

---

## 📁 Project Structure

```
wordpress-woocommerce-mcp/
├── src/                    # Source code
│   ├── config/            # Configuration
│   ├── auth/              # Authentication
│   ├── validators/        # Input validation
│   ├── tools/             # MCP tools
│   ├── services/          # API clients
│   └── utils/             # Utilities
├── tests/                 # Test suites
├── docs/                  # Documentation
├── .env                   # Your credentials (DON'T COMMIT!)
└── package.json
```

---

## 🛠️ Common Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with auto-reload |
| `npm run build` | Build for production |
| `npm test` | Run all tests |
| `npm run lint` | Check code quality |
| `npm run type-check` | Verify TypeScript types |

---

## 📖 Documentation

1. **AUDIT_SUMMARY.md** - Start here! Overview of everything
2. **ARCHITECTURE.md** - System design and architecture
3. **IMPLEMENTATION_GUIDE.md** - Step-by-step build instructions
4. **SECURITY_AUDIT_REPORT.md** - Security analysis and fixes

---

## 🔐 Get WordPress Application Password

1. Log into WordPress admin
2. Go to: **Users → Profile**
3. Scroll to: **Application Passwords**
4. Name: `MCP Server`
5. Click: **Add New Application Password**
6. **Copy the password** (shown only once!)
7. Paste into `.env` file

---

## ⚠️ Troubleshooting

### "401 Unauthorized"
- Check Application Password is correct
- Verify username matches WordPress user
- Ensure HTTPS is enabled on WordPress

### "403 Forbidden"
- Check user has required capabilities
- Verify WooCommerce is installed (for shop features)
- Check WordPress REST API is enabled

### "Build Failed"
- Ensure Node.js 20+ is installed
- Run `npm install` again
- Check for TypeScript errors: `npm run type-check`

### "Rate Limit Exceeded"
- Increase `RATE_LIMIT_GLOBAL` in .env
- Wait 60 seconds for rate limit reset
- Check for infinite loops in code

---

## 🎯 Implementation Order

1. **Week 1:** Core infrastructure
   - Environment validation
   - Authentication
   - Logging

2. **Week 2:** Validation & API clients
   - Zod schemas
   - WordPress/WooCommerce clients
   - Rate limiting

3. **Week 3:** MCP Server & Tools
   - Server initialization
   - Tool registry
   - Product/Order/Customer tools

4. **Week 4:** Testing
   - Unit tests
   - Integration tests
   - Security tests

5. **Week 5:** Deployment
   - Docker setup
   - Production config
   - Launch! 🚀

---

## ✅ Pre-Launch Checklist

Before deploying to production:

- [ ] All tests passing (85%+ coverage)
- [ ] Security audit checklist complete
- [ ] No credentials in code
- [ ] PII redaction working
- [ ] Rate limiting tested
- [ ] Error handling tested
- [ ] Container runs as non-root
- [ ] Logs don't contain sensitive data
- [ ] WordPress connection stable
- [ ] Backup and recovery plan ready

---

## 🆘 Need Help?

1. Check documentation in `docs/` folder
2. Review code examples in IMPLEMENTATION_GUIDE.md
3. Check logs in `logs/` directory
4. Set `LOG_LEVEL=debug` for verbose output

---

## 📊 Success Metrics

Your server is working when:

- ✅ Can list products via MCP
- ✅ Can create an order
- ✅ Can create a blog post
- ✅ Rate limiting prevents abuse
- ✅ Errors are clear and actionable
- ✅ No sensitive data in logs

---

## 🎉 You're Ready!

Run the initialization script and start building:

```bash
./initialize-project.sh
```

Then follow **docs/IMPLEMENTATION_GUIDE.md** for detailed step-by-step instructions.

**Good luck! 🚀**
