import { resolve } from 'node:path';

const env = process.env;
export const isProd = env.NODE_ENV === 'production';

if (isProd && !env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production. Generate one with: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"');
}

export const config = {
  port: Number(env.PORT ?? 4000),
  dbPath: env.DB_PATH ?? resolve(process.cwd(), 'server/data/store.db'),
  // Development-only fallback so sessions survive server restarts. Production refuses to start without JWT_SECRET.
  jwtSecret: env.JWT_SECRET ?? 'dev-only-secret-do-not-use-in-production',
  jwtTtl: env.JWT_TTL ?? '7d',
  /** Serve the built frontend (dist/) from the same server. */
  serveStatic: isProd || env.SERVE_STATIC === '1',
  /** Proxy hops in front of the server, used to find the client IP for rate limiting. Railway alone = 1; Vercel rewrite → Railway = 2. */
  trustProxy: Number(env.TRUST_PROXY ?? 1),
};
