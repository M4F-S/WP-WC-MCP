# WordPress/WooCommerce MCP Server
## Complete Beginner's Guide

This guide will walk you through everything you need to install, configure, and use the WordPress/WooCommerce MCP Server, even if you've never worked with plugins or MCP before.

---

## Table of Contents

1. [What is This?](#what-is-this)
2. [Prerequisites](#prerequisites)
3. [Part 1: Setting Up WordPress](#part-1-setting-up-wordpress)
4. [Part 2: Installing the MCP Server](#part-2-installing-the-mcp-server)
5. [Part 3: Connecting to WordPress](#part-3-connecting-to-wordpress)
6. [Part 4: Running the Server](#part-4-running-the-server)
7. [Part 5: Using with Claude Desktop](#part-5-using-with-claude-desktop)
8. [Part 6: Available Commands](#part-6-available-commands)
9. [Troubleshooting](#troubleshooting)
10. [Security Notes](#security-notes)

---

## What is This?

The **WordPress/WooCommerce MCP Server** is a bridge that allows AI assistants (like Claude) to control your WordPress website. With it, an AI can:

- Create, edit, and delete blog posts
- Manage WooCommerce products, orders, and customers
- Update your website settings
- And much more!

**MCP** stands for **Model Context Protocol** - it's a standard way for AI assistants to interact with external services safely.

---

## Prerequisites

Before you begin, you need:

| Requirement | Details |
|-------------|---------|
| **A WordPress Website** | Self-hosted WordPress (wordpress.org), NOT wordpress.com free sites |
| **WooCommerce Plugin** | Installed and activated (if you want to manage products/orders) |
| **Admin Access** | You need to be an administrator on your WordPress site |
| **Node.js** | Version 20 or higher on your computer |
| **A Terminal** | Command line application (Terminal on Mac, PowerShell on Windows) |

### How to Check if You Have Node.js

Open your terminal and type:

```bash
node --version
```

You should see something like `v20.10.0`. If not, download Node.js from [nodejs.org](https://nodejs.org/).

---

## Part 1: Setting Up WordPress

### Step 1.1: Enable Application Passwords

WordPress needs to allow your computer to connect securely. Here's how:

1. Log in to your WordPress admin dashboard (your-site.com/wp-admin)
2. Go to **Users** → **Profile** (or click on your name)
3. Scroll down to **Application Passwords**
4. Enter a name like "MCP Server"
5. Click **Add New Application Password**
6. **IMPORTANT**: Copy the password that appears! It looks like: `xxxx xxxx xxxx xxxx xxxx xxxx`
7. Save this password somewhere safe - you won't see it again!

![Application Passwords are in your user profile](https://wordpress.org/documentation/files/2021/02/application-passwords.png)

### Step 1.2: Ensure REST API is Enabled

The REST API is usually enabled by default. To verify:

1. Visit: `https://your-site.com/wp-json/wp/v2/`
2. You should see a JSON response (lots of text with brackets and colons)
3. If you see an error, your site may have security plugins blocking the API

### Step 1.3: Verify WooCommerce (Optional)

If you want to manage products and orders:

1. Go to **Plugins** in WordPress admin
2. Make sure **WooCommerce** is installed and **Activated**
3. Visit: `https://your-site.com/wp-json/wc/v3/` to verify it's working

---

## Part 2: Installing the MCP Server

### Step 2.1: Download the Server

Open your terminal and run these commands one by one:

```bash
# Navigate to where you want to install (e.g., Desktop)
cd ~/Desktop

# If you have the project already, navigate into it:
cd "WP MCP Plugin/wordpress-woocommerce-mcp"
```

### Step 2.2: Install Dependencies

In the project folder, run:

```bash
npm install
```

This will download all the required packages. Wait for it to complete (usually takes 1-2 minutes).

### Step 2.3: Build the Project

```bash
npm run build
```

You should see no errors. If there are errors, check the [Troubleshooting](#troubleshooting) section.

---

## Part 3: Connecting to WordPress

### Step 3.1: Create Your Configuration File

1. In the `wordpress-woocommerce-mcp` folder, find the file named `.env.example`
2. Make a copy and rename it to `.env`

**On Mac/Linux:**
```bash
cp .env.example .env
```

**On Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

### Step 3.2: Edit the Configuration

Open the `.env` file in any text editor (Notepad, VS Code, etc.) and fill in your details:

```bash
# Your WordPress website URL (MUST use HTTPS in production!)
WORDPRESS_URL=https://your-website.com

# Your WordPress admin username
WORDPRESS_USERNAME=your-admin-username

# The Application Password you created in Step 1.1
# Include the spaces between groups!
WORDPRESS_APP_PASSWORD=xxxx xxxx xxxx xxxx xxxx xxxx

# Environment (use 'development' for testing, 'production' for live site)
NODE_ENV=development

# Log level (use 'debug' for more details, 'info' for normal use)
LOG_LEVEL=info
```

### Step 3.3: Test the Connection

Run this command to verify everything works:

```bash
npm run dev
```

If successful, you'll see:
```
info: Starting WordPress/WooCommerce MCP Server
info: WordPress authentication successful
info: Registered 22 tools
info: MCP server is running
```

Press `Ctrl+C` to stop the server.

---

## Part 4: Running the Server

### Option A: Run Directly (Development)

```bash
npm run dev
```

Keep this terminal window open while using the server.

### Option B: Run Production Build

```bash
npm run build
npm start
```

### Option C: Run with Docker (Advanced)

If you have Docker installed:

```bash
cd docker
docker-compose up -d
```

To stop:
```bash
docker-compose down
```

---

## Part 5: Using with Claude Desktop

### Step 5.1: Configure Claude Desktop

1. Find your Claude Desktop configuration file:
   - **Mac**: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

2. Open this file in a text editor and add the MCP server configuration:

```json
{
  "mcpServers": {
    "wordpress": {
      "command": "node",
      "args": ["/full/path/to/wordpress-woocommerce-mcp/dist/index.js"],
      "env": {
        "WORDPRESS_URL": "https://your-website.com",
        "WORDPRESS_USERNAME": "your-admin-username",
        "WORDPRESS_APP_PASSWORD": "xxxx xxxx xxxx xxxx xxxx xxxx",
        "NODE_ENV": "production"
      }
    }
  }
}
```

**Replace:**
- `/full/path/to/` with the actual path to your installation
- Your WordPress URL, username, and application password

### Step 5.2: Restart Claude Desktop

Completely close and restart Claude Desktop for the changes to take effect.

### Step 5.3: Start Using!

Now you can ask Claude to manage your WordPress site:

> "List all products on my WooCommerce store"

> "Create a new blog post titled 'Hello World' with the content 'This is my first AI-created post!'"

> "Show me all orders from the last week"

---

## Part 6: Available Commands

The MCP server provides 22 tools organized by category:

### Products (WooCommerce)

| Command | Description |
|---------|-------------|
| `list_products` | Show all products with filters |
| `get_product` | Get details of one product |
| `create_product` | Add a new product |
| `update_product` | Modify an existing product |
| `delete_product` | Remove a product |
| `bulk_update_products` | Update many products at once |

**Example prompts:**
- "List all products that are out of stock"
- "Create a product named 'Blue T-Shirt' priced at $29.99"
- "Update product ID 123 to have a sale price of $19.99"

### Orders (WooCommerce)

| Command | Description |
|---------|-------------|
| `list_orders` | Show all orders |
| `get_order` | Get details of one order |
| `update_order_status` | Change order status |
| `create_refund` | Process a refund |
| `add_order_note` | Add a note to an order |

**Example prompts:**
- "Show me all pending orders"
- "Change order #456 to completed"
- "Add a note to order #789 saying 'Shipped via FedEx'"

### Customers (WooCommerce)

| Command | Description |
|---------|-------------|
| `list_customers` | Show all customers |
| `get_customer` | Get customer details |
| `create_customer` | Add a new customer |
| `update_customer` | Update customer info |

**Example prompts:**
- "Search for customer with email john@example.com"
- "Create a customer named Jane Doe with email jane@example.com"

### Posts (WordPress)

| Command | Description |
|---------|-------------|
| `list_posts` | Show all posts/pages |
| `create_post` | Write a new post |
| `update_post` | Edit an existing post |
| `delete_post` | Remove a post |

**Example prompts:**
- "List all draft posts"
- "Create a new blog post about summer sales"
- "Delete the post with ID 45"

### Settings (WordPress)

| Command | Description |
|---------|-------------|
| `get_site_settings` | View site configuration |
| `update_site_title` | Change site name |
| `get_site_status` | Check site health |

**Example prompts:**
- "What's my site title and tagline?"
- "Change the site tagline to 'Your One-Stop Shop'"

---

## Troubleshooting

### "Cannot connect to WordPress"

1. **Check your URL**: Make sure `WORDPRESS_URL` starts with `https://`
2. **Verify Application Password**: Regenerate it if needed
3. **Check REST API**: Visit `https://your-site.com/wp-json/` - should show JSON
4. **Firewall/Security Plugins**: Temporarily disable security plugins to test

### "Authentication failed"

1. Your username must be your WordPress login username (not email)
2. Application password should include spaces: `xxxx xxxx xxxx xxxx`
3. The WordPress user needs Admin privileges

### "npm command not found"

Install Node.js from [nodejs.org](https://nodejs.org/)

### "Permission denied"

On Mac/Linux, you may need to prefix commands with `sudo`:
```bash
sudo npm install
```

### "ECONNREFUSED"

Your WordPress site is not reachable. Check:
- Site is online
- URL is correct
- No VPN blocking the connection

### Build Errors

Try deleting `node_modules` and reinstalling:
```bash
rm -rf node_modules
npm install
npm run build
```

---

## Security Notes

### Keep Your Application Password Safe

- Never share your `.env` file
- Never commit secrets to Git
- Use a dedicated WordPress user for the MCP server

### Use HTTPS

Always use `https://` URLs in production to encrypt your data.

### Limit Permissions

Consider creating a WordPress user with only the permissions needed, rather than using a full administrator account.

### Monitor Usage

Check your WordPress logs regularly for unusual activity.

---

## Getting Help

If you encounter issues:

1. Check the [Troubleshooting](#troubleshooting) section above
2. Review the logs (`LOG_LEVEL=debug` for more details)
3. Check WordPress error logs in `wp-content/debug.log`

---

## Summary

1. ✅ Set up Application Password in WordPress
2. ✅ Install the MCP server with `npm install`
3. ✅ Configure `.env` with your credentials
4. ✅ Build with `npm run build`
5. ✅ Add to Claude Desktop configuration
6. ✅ Start asking Claude to manage your WordPress site!

**Congratulations!** You now have AI-powered WordPress management! 🎉
