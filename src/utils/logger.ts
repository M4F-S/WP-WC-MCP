/**
 * Winston-based Structured Logger
 * Features automatic PII redaction and JSON formatting
 */

import winston from 'winston';
import path from 'path';
import { fileURLToPath } from 'url';
import { PII_FIELDS } from '../config/security.config.js';

const { createLogger, format, transports } = winston;

// Get absolute path to logs directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logDir = path.resolve(__dirname, '../../logs');

/**
 * Recursively redact sensitive fields from objects
 */
function redactSensitiveData(obj: unknown): unknown {
    if (obj === null || obj === undefined) {
        return obj;
    }

    if (typeof obj === 'string') {
        return obj;
    }

    if (Array.isArray(obj)) {
        return obj.map(redactSensitiveData);
    }

    if (typeof obj === 'object') {
        const redacted: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
            const lowerKey = key.toLowerCase();
            if (PII_FIELDS.some((field) => lowerKey.includes(field.toLowerCase()))) {
                redacted[key] = '[REDACTED]';
            } else if (typeof value === 'object' && value !== null) {
                redacted[key] = redactSensitiveData(value);
            } else {
                redacted[key] = value;
            }
        }
        return redacted;
    }

    return obj;
}

/**
 * Custom format that redacts PII before logging
 * IMPORTANT: Must preserve Symbols (Winston metadata) to avoid breaking other formats like colorize
 */
const redactFormat = format((info) => {
    const redacted = redactSensitiveData(info) as winston.Logform.TransformableInfo;

    // Preserve Winston's internal Symbols (LEVEL, MESSAGE, SPLAT, etc.)
    if (typeof info === 'object' && info !== null) {
        const symbols = Object.getOwnPropertySymbols(info);
        for (const sym of symbols) {
            (redacted as any)[sym] = (info as any)[sym];
        }
    }

    return redacted;
});

/**
 * Determine log level from environment
 */
const getLogLevel = (): string => {
    return process.env.LOG_LEVEL || 'info';
};

/**
 * Check if running in production
 */
const isProduction = (): boolean => {
    return process.env.NODE_ENV === 'production';
};

/**
 * Create Winston logger instance
 */
export const logger = createLogger({
    level: getLogLevel(),
    format: format.combine(
        redactFormat(),
        format.timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
        format.errors({ stack: true }),
        isProduction()
            ? format.json()
            : format.combine(
                format.colorize(),
                format.printf(({ level, message, timestamp, ...meta }) => {
                    const metaStr = Object.keys(meta).length
                        ? `\n${JSON.stringify(meta, null, 2)}`
                        : '';
                    return `${timestamp} [${level}]: ${message}${metaStr}`;
                })
            )
    ),
    defaultMeta: { service: 'wp-mcp-server' },
    transports: [
        new transports.Console({
            stderrLevels: ['error', 'warn', 'info', 'debug', 'verbose'],
        }),
        // Add file transport in production
        ...(isProduction()
            ? [
                new transports.File({
                    filename: path.join(logDir, 'error.log'),
                    level: 'error',
                    maxsize: 5 * 1024 * 1024, // 5MB
                    maxFiles: 5,
                }),
                new transports.File({
                    filename: path.join(logDir, 'combined.log'),
                    maxsize: 10 * 1024 * 1024, // 10MB
                    maxFiles: 10,
                }),
            ]
            : []),
    ],
});

/**
 * Create a child logger with additional context
 */
export function createChildLogger(context: Record<string, unknown>): winston.Logger {
    return logger.child(context);
}

/**
 * Log tool execution with timing
 */
export function logToolExecution(
    toolName: string,
    executionId: string,
    status: 'start' | 'success' | 'error',
    details?: Record<string, unknown>
): void {
    const logData = {
        tool: toolName,
        executionId,
        status,
        ...details,
    };

    if (status === 'error') {
        logger.error('Tool execution failed', logData);
    } else if (status === 'success') {
        logger.info('Tool execution completed', logData);
    } else {
        logger.info('Tool execution started', logData);
    }
}
