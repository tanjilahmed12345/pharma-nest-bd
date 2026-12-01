/**
 * Safety checks for prisma/seed.ts, kept pure (no process access, no I/O) so
 * they can be unit tested. The seed script passes in the environment values.
 */

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

/**
 * True only when the connection string clearly points at this machine.
 * Fails closed: anything that cannot be parsed, or names more than one host,
 * is treated as remote. A libpq-style `?host=` / `?hostaddr=` query parameter
 * overrides the authority host, so it is checked instead of it. Unix socket
 * paths (`?host=/var/run/postgresql`) are local.
 */
export function isLocalDatabaseUrl(databaseUrl: string | undefined | null): boolean {
  if (!databaseUrl) return false;
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    return false;
  }
  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') return false;

  const override = url.searchParams.get('hostaddr') ?? url.searchParams.get('host');
  const raw = override ?? url.hostname;
  if (!raw) return false;
  if (override?.startsWith('/')) return true; // unix socket directory
  if (raw.includes(',')) return false; // multi-host failover lists

  const host = raw.replace(/^\[|\]$/g, '').toLowerCase();
  return LOCAL_HOSTS.has(host);
}

export interface SeedGuardInput {
  nodeEnv: string | undefined;
  databaseUrl: string | undefined;
  /** ALLOW_PRODUCTION_SEED === 'true' */
  allowProductionSeed: boolean;
  /** SEED_DEMO === 'true' */
  seedDemo: boolean;
}

/** Returns the reason the seed must not run, or null when it may proceed. */
export function getSeedRefusal({ nodeEnv, databaseUrl, allowProductionSeed, seedDemo }: SeedGuardInput): string | null {
  const isProduction = nodeEnv === 'production';

  if (isProduction && !allowProductionSeed) {
    return 'NODE_ENV=production. Set ALLOW_PRODUCTION_SEED=true to seed a production database on purpose.';
  }
  if (isProduction && seedDemo) {
    return 'SEED_DEMO=true is not allowed when NODE_ENV=production.';
  }
  if (!databaseUrl) {
    return 'DATABASE_URL is not set.';
  }
  if (!allowProductionSeed && !isLocalDatabaseUrl(databaseUrl)) {
    return 'DATABASE_URL does not point at localhost, 127.0.0.1 or ::1. Set ALLOW_PRODUCTION_SEED=true to seed a remote database on purpose.';
  }
  if (seedDemo && !isLocalDatabaseUrl(databaseUrl)) {
    // Demo accounts have publicly known passwords; the production flag does not unlock them.
    return 'SEED_DEMO=true is only allowed against a local database.';
  }
  return null;
}
