/**
 * Post Validation Schemas
 * Zod schemas for WordPress post/page operations
 */

import { z } from 'zod';

/**
 * Schema for creating a new post
 */
export const createPostSchema = z.object({
    title: z.string().min(1, 'Title is required').max(200),
    content: z.string().max(100000).optional(),
    excerpt: z.string().max(500).optional(),
    status: z.enum(['draft', 'pending', 'private', 'publish', 'future']).default('draft'),
    type: z.enum(['post', 'page']).default('post'),
    author: z.number().int().positive().optional(),
    categories: z.array(z.number().int().positive()).optional(),
    tags: z.array(z.number().int().positive()).optional(),
    featured_media: z.number().int().min(0).optional(),
    comment_status: z.enum(['open', 'closed']).optional(),
    ping_status: z.enum(['open', 'closed']).optional(),
    format: z
        .enum(['standard', 'aside', 'chat', 'gallery', 'link', 'image', 'quote', 'status', 'video', 'audio'])
        .optional(),
    sticky: z.boolean().optional(),
    slug: z
        .string()
        .max(200)
        .regex(/^[a-z0-9-]*$/, 'Slug can only contain lowercase letters, numbers, and hyphens')
        .optional(),
    date: z.string().datetime().optional(),
    password: z.string().max(100).optional(),
});

/**
 * Schema for updating an existing post
 */
export const updatePostSchema = createPostSchema.partial().extend({
    post_id: z.number().int().positive(),
});

/**
 * Schema for listing posts
 */
export const listPostsSchema = z.object({
    page: z.number().int().min(1).default(1),
    per_page: z.number().int().min(1).max(100).default(20),
    search: z.string().max(100).optional(),
    status: z.enum(['draft', 'pending', 'private', 'publish', 'future', 'trash', 'any']).optional(),
    type: z.enum(['post', 'page']).default('post'),
    author: z.number().int().positive().optional(),
    categories: z.array(z.number().int().positive()).optional(),
    tags: z.array(z.number().int().positive()).optional(),
    order: z.enum(['asc', 'desc']).default('desc'),
    orderby: z.enum(['date', 'id', 'title', 'slug', 'author', 'modified', 'relevance']).default('date'),
    after: z.string().datetime().optional(),
    before: z.string().datetime().optional(),
});

/**
 * Schema for getting a single post
 */
export const getPostSchema = z.object({
    post_id: z.number().int().positive(),
});

/**
 * Schema for deleting a post
 */
export const deletePostSchema = z.object({
    post_id: z.number().int().positive(),
    force: z.boolean().default(false),
});

// Type exports
export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type ListPostsInput = z.infer<typeof listPostsSchema>;
export type GetPostInput = z.infer<typeof getPostSchema>;
export type DeletePostInput = z.infer<typeof deletePostSchema>;
