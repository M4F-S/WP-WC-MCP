/**
 * Input Validator Tests
 * Tests for SSRF, SQL injection, XSS, and path traversal protection
 */

import { describe, it, expect } from 'vitest';
import { InputValidator } from '../../../src/validators/input-validator.js';

describe('InputValidator', () => {
    describe('SSRF Protection - validateUrl', () => {
        it('should block localhost', () => {
            expect(InputValidator.validateUrl('http://localhost/test')).toBe(false);
            expect(InputValidator.validateUrl('http://localhost:8080/api')).toBe(false);
        });

        it('should block 127.0.0.1', () => {
            expect(InputValidator.validateUrl('http://127.0.0.1/test')).toBe(false);
            expect(InputValidator.validateUrl('http://127.0.0.1:3000/')).toBe(false);
        });

        it('should block private IP ranges', () => {
            expect(InputValidator.validateUrl('http://10.0.0.1/admin')).toBe(false);
            expect(InputValidator.validateUrl('http://192.168.1.1/config')).toBe(false);
            expect(InputValidator.validateUrl('http://172.16.0.1/internal')).toBe(false);
        });

        it('should block AWS metadata endpoint', () => {
            expect(InputValidator.validateUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
        });

        it('should allow external HTTPS URLs', () => {
            expect(InputValidator.validateUrl('https://example.com/image.jpg')).toBe(true);
            expect(InputValidator.validateUrl('https://cdn.example.com/assets/logo.png')).toBe(true);
        });

        it('should allow external HTTP URLs in development', () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';
            expect(InputValidator.validateUrl('http://example.com/image.jpg')).toBe(true);
            process.env.NODE_ENV = originalEnv;
        });

        it('should reject invalid URLs', () => {
            expect(InputValidator.validateUrl('not-a-url')).toBe(false);
            expect(InputValidator.validateUrl('')).toBe(false);
        });

        it('should block file:// protocol', () => {
            expect(InputValidator.validateUrl('file:///etc/passwd')).toBe(false);
        });

        it('should block javascript: protocol', () => {
            expect(InputValidator.validateUrl('javascript:alert(1)')).toBe(false);
        });
    });

    describe('SQL Injection Detection', () => {
        it('should detect SELECT statements', () => {
            expect(InputValidator.detectSQLInjection('SELECT * FROM users')).toBe(true);
            expect(InputValidator.detectSQLInjection('select id from products')).toBe(true);
        });

        it('should detect DROP statements', () => {
            expect(InputValidator.detectSQLInjection('DROP TABLE users')).toBe(true);
        });

        it('should detect UNION attacks', () => {
            expect(InputValidator.detectSQLInjection("' UNION SELECT * FROM passwords--")).toBe(true);
        });

        it('should detect comment injection', () => {
            expect(InputValidator.detectSQLInjection("admin'--")).toBe(true);
            expect(InputValidator.detectSQLInjection('admin/*comment*/')).toBe(true);
        });

        it('should detect OR 1=1 attacks', () => {
            expect(InputValidator.detectSQLInjection("' OR 1=1")).toBe(true);
        });

        it('should allow normal text', () => {
            expect(InputValidator.detectSQLInjection('Hello World')).toBe(false);
            expect(InputValidator.detectSQLInjection('Product Name 123')).toBe(false);
            expect(InputValidator.detectSQLInjection('user@example.com')).toBe(false);
        });
    });

    describe('XSS Detection', () => {
        it('should detect script tags', () => {
            expect(InputValidator.detectXSS('<script>alert(1)</script>')).toBe(true);
            expect(InputValidator.detectXSS('<SCRIPT>document.cookie</SCRIPT>')).toBe(true);
        });

        it('should detect javascript: protocol', () => {
            expect(InputValidator.detectXSS('javascript:alert(1)')).toBe(true);
        });

        it('should detect event handlers', () => {
            expect(InputValidator.detectXSS('<img onerror=alert(1)>')).toBe(true);
            expect(InputValidator.detectXSS('<div onclick="malicious()">')).toBe(true);
        });

        it('should detect iframe injection', () => {
            expect(InputValidator.detectXSS('<iframe src="evil.com">')).toBe(true);
        });

        it('should allow normal HTML content', () => {
            expect(InputValidator.detectXSS('<p>Hello World</p>')).toBe(false);
            expect(InputValidator.detectXSS('<strong>Bold text</strong>')).toBe(false);
        });
    });

    describe('Path Traversal Detection', () => {
        it('should detect ../ patterns', () => {
            expect(InputValidator.detectPathTraversal('../../../etc/passwd')).toBe(true);
            expect(InputValidator.detectPathTraversal('file/../../../secret')).toBe(true);
        });

        it('should detect /etc/ access', () => {
            expect(InputValidator.detectPathTraversal('/etc/passwd')).toBe(true);
            expect(InputValidator.detectPathTraversal('/etc/shadow')).toBe(true);
        });

        it('should detect Windows paths', () => {
            expect(InputValidator.detectPathTraversal('c:\\windows\\system32')).toBe(true);
        });

        it('should allow normal paths', () => {
            expect(InputValidator.detectPathTraversal('images/photo.jpg')).toBe(false);
            expect(InputValidator.detectPathTraversal('uploads/2024/file.pdf')).toBe(false);
        });
    });

    describe('validateInput - Combined Security Checks', () => {
        it('should reject SQL injection', () => {
            const result = InputValidator.validateInput("'; DROP TABLE users--");
            expect(result.valid).toBe(false);
            expect(result.reason).toContain('SQL injection');
        });

        it('should reject XSS', () => {
            const result = InputValidator.validateInput('<script>alert(1)</script>');
            expect(result.valid).toBe(false);
            expect(result.reason).toContain('XSS');
        });

        it('should reject path traversal', () => {
            const result = InputValidator.validateInput('../../../etc/passwd');
            expect(result.valid).toBe(false);
            expect(result.reason).toContain('path traversal');
        });

        it('should accept valid input', () => {
            const result = InputValidator.validateInput('Normal product name');
            expect(result.valid).toBe(true);
        });
    });

    describe('sanitizeString', () => {
        it('should remove angle brackets', () => {
            expect(InputValidator.sanitizeString('<script>test</script>')).toBe('scripttest/script');
        });

        it('should trim whitespace', () => {
            expect(InputValidator.sanitizeString('  hello  ')).toBe('hello');
        });

        it('should remove control characters', () => {
            expect(InputValidator.sanitizeString('hello\x00world')).toBe('helloworld');
        });
    });

    describe('sanitizeHTML', () => {
        it('should allow safe tags', () => {
            const html = '<p>Hello</p><strong>World</strong>';
            expect(InputValidator.sanitizeHTML(html)).toBe(html);
        });

        it('should remove script tags', () => {
            const html = '<script>evil()</script><p>Safe</p>';
            expect(InputValidator.sanitizeHTML(html)).toBe('<p>Safe</p>');
        });

        it('should remove event handlers from allowed tags', () => {
            const html = '<p onclick="evil()">Text</p>';
            expect(InputValidator.sanitizeHTML(html)).toBe('<p>Text</p>');
        });
    });

    describe('validateEmail', () => {
        it('should accept valid emails', () => {
            expect(InputValidator.validateEmail('user@example.com')).toBe(true);
            expect(InputValidator.validateEmail('test.user@domain.org')).toBe(true);
        });

        it('should reject invalid emails', () => {
            expect(InputValidator.validateEmail('not-an-email')).toBe(false);
            expect(InputValidator.validateEmail('user@')).toBe(false);
            expect(InputValidator.validateEmail('@domain.com')).toBe(false);
        });
    });

    describe('validatePrice', () => {
        it('should accept valid prices', () => {
            expect(InputValidator.validatePrice('29.99')).toBe(true);
            expect(InputValidator.validatePrice('100')).toBe(true);
            expect(InputValidator.validatePrice('0.01')).toBe(true);
        });

        it('should reject invalid prices', () => {
            expect(InputValidator.validatePrice('abc')).toBe(false);
            expect(InputValidator.validatePrice('-10')).toBe(false);
            expect(InputValidator.validatePrice('10.999')).toBe(false);
        });
    });

    describe('validateSKU', () => {
        it('should accept valid SKUs', () => {
            expect(InputValidator.validateSKU('SKU-123')).toBe(true);
            expect(InputValidator.validateSKU('product_001')).toBe(true);
        });

        it('should reject invalid SKUs', () => {
            expect(InputValidator.validateSKU('SKU 123')).toBe(false); // no spaces
            expect(InputValidator.validateSKU('SKU@123')).toBe(false); // no special chars
        });
    });
});
