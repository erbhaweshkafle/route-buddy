import winston from 'winston';
import { env } from '../config/env.js';
import { currentContext } from '../middleware/requestContext.js';

/**
 * App-wide structured logger.
 * - dev: human-readable colorized output
 * - prod: single-line JSON for log aggregators
 *
 * A format step pulls the current request's context (requestId, userId) out
 * of AsyncLocalStorage so every log line is correlatable without plumbing.
 */

const withRequestContext = winston.format((info) => {
  const ctx = currentContext();
  if (ctx) {
    info.requestId = ctx.requestId;
    if (ctx.userId) info.userId = ctx.userId;
  }
  return info;
});

const devFormat = winston.format.combine(
  withRequestContext(),
  winston.format.colorize({ all: true }),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf((info) => {
    const { timestamp, level, message, requestId, ...rest } = info;
    const reqTag = requestId ? ` [${String(requestId).slice(0, 8)}]` : '';
    const meta = Object.keys(rest).length ? ` ${JSON.stringify(rest)}` : '';
    return `${timestamp} ${level}${reqTag} ${message}${meta}`;
  })
);

const prodFormat = winston.format.combine(
  withRequestContext(),
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: env.isProd ? prodFormat : devFormat,
  transports: [new winston.transports.Console()],
});
