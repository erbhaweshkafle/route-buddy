/**
 * Minimal app logger. Prefixed, throttleable, and safe to ship — no PII
 * should flow through here. Wraps console so we have one place to swap in
 * a remote sink (Sentry, etc.) later.
 */

type Level = 'debug' | 'info' | 'warn' | 'error';

const order: Record<Level, number> = { debug: 0, info: 1, warn: 2, error: 3 };
const minLevel: Level = __DEV__ ? 'debug' : 'info';

function emit(level: Level, tag: string, msg: string, meta?: unknown) {
  if (order[level] < order[minLevel]) return;
  const line = `[${tag}] ${msg}`;
  // eslint-disable-next-line no-console
  const fn = console[level] ?? console.log;
  if (meta !== undefined) fn(line, meta);
  else fn(line);
}

export const logger = {
  debug: (tag: string, msg: string, meta?: unknown) => emit('debug', tag, msg, meta),
  info:  (tag: string, msg: string, meta?: unknown) => emit('info',  tag, msg, meta),
  warn:  (tag: string, msg: string, meta?: unknown) => emit('warn',  tag, msg, meta),
  error: (tag: string, msg: string, meta?: unknown) => emit('error', tag, msg, meta),
};
