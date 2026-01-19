/**
 * WordPress and WooCommerce Configuration
 * Defines API endpoints, capabilities, and supported types
 */

// WordPress REST API base paths
export const WP_API_PATHS = {
    base: '/wp-json',
    wp: '/wp-json/wp/v2',
    wc: '/wp-json/wc/v3',
} as const;

// WordPress REST API endpoints
export const WP_ENDPOINTS = {
    posts: '/posts',
    pages: '/pages',
    users: '/users',
    media: '/media',
    categories: '/categories',
    tags: '/tags',
    comments: '/comments',
    settings: '/settings',
} as const;

// WooCommerce REST API endpoints
export const WC_ENDPOINTS = {
    products: '/products',
    productCategories: '/products/categories',
    productTags: '/products/tags',
    productAttributes: '/products/attributes',
    productVariations: '/products/{id}/variations',
    orders: '/orders',
    orderNotes: '/orders/{id}/notes',
    refunds: '/orders/{id}/refunds',
    customers: '/customers',
    coupons: '/coupons',
    reports: '/reports',
    settings: '/settings',
    systemStatus: '/system_status',
    shippingZones: '/shipping/zones',
    paymentGateways: '/payment_gateways',
    taxes: '/taxes',
} as const;

// WordPress capability requirements for tools
export const TOOL_CAPABILITIES: Record<string, string> = {
    // WooCommerce Products
    create_product: 'edit_products',
    update_product: 'edit_products',
    delete_product: 'delete_products',
    list_products: 'read',
    get_product: 'read',
    bulk_update_products: 'edit_products',

    // WooCommerce Orders
    list_orders: 'edit_shop_orders',
    get_order: 'edit_shop_orders',
    update_order_status: 'edit_shop_orders',
    create_refund: 'edit_shop_orders',
    add_order_note: 'edit_shop_orders',

    // WooCommerce Customers
    list_customers: 'list_users',
    get_customer: 'list_users',
    create_customer: 'create_users',
    update_customer: 'edit_users',

    // WordPress Posts
    create_post: 'edit_posts',
    update_post: 'edit_posts',
    delete_post: 'delete_posts',
    list_posts: 'read',
    publish_post: 'publish_posts',

    // WordPress Settings
    get_site_settings: 'manage_options',
    update_site_title: 'manage_options',
    get_site_status: 'read',
} as const;

// Supported WordPress post types
export const SUPPORTED_POST_TYPES = [
    'post',
    'page',
] as const;

// Supported WordPress post statuses
export const POST_STATUSES = [
    'draft',
    'pending',
    'private',
    'publish',
    'future',
    'trash',
] as const;

// Supported WooCommerce product types
export const PRODUCT_TYPES = [
    'simple',
    'grouped',
    'external',
    'variable',
] as const;

// Supported WooCommerce product statuses
export const PRODUCT_STATUSES = [
    'draft',
    'pending',
    'private',
    'publish',
] as const;

// Supported WooCommerce order statuses
export const ORDER_STATUSES = [
    'pending',
    'processing',
    'on-hold',
    'completed',
    'cancelled',
    'refunded',
    'failed',
] as const;

// Supported WooCommerce stock statuses
export const STOCK_STATUSES = [
    'instock',
    'outofstock',
    'onbackorder',
] as const;

// Default pagination settings
export const PAGINATION_DEFAULTS = {
    page: 1,
    perPage: 20,
    maxPerPage: 100,
} as const;

// WordPress user roles and their typical capabilities
export const WP_USER_ROLES = {
    administrator: [
        'manage_options', 'edit_posts', 'delete_posts', 'publish_posts',
        'edit_others_posts', 'delete_others_posts', 'manage_woocommerce',
        'edit_products', 'delete_products', 'edit_shop_orders',
        'list_users', 'create_users', 'edit_users',
    ],
    editor: [
        'edit_posts', 'delete_posts', 'publish_posts',
        'edit_others_posts', 'delete_others_posts', 'read',
    ],
    shop_manager: [
        'read', 'manage_woocommerce', 'edit_products', 'delete_products',
        'edit_shop_orders', 'list_users',
    ],
    author: ['edit_posts', 'delete_posts', 'publish_posts', 'read'],
    contributor: ['edit_posts', 'read'],
    subscriber: ['read'],
} as const;

// WordPress minimum version requirement
export const WP_MIN_VERSION = '5.6.0';

// WooCommerce minimum version requirement
export const WC_MIN_VERSION = '8.0.0';
