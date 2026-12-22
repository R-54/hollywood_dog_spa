import 'server-only';

/** Logs one JSON line, which the hosting's runtime logs keep. Never log what visitors write. */
export function log(level: 'info' | 'warn' | 'error', msg: string, fields: Record<string, unknown> = {}) {
  console[level](JSON.stringify({ level, msg, ...fields }));
}
