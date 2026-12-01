/**
 * Safety checks for prisma/seed.ts, kept pure (no process access, no I/O) so
 * they can be unit tested. The seed script passes in the environment values.
 */

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

function isLocalHostValue(raw: string): boolean {
  if (!raw || raw.includes(',')) return false; // empty, or a multi-host failover list
  return LOCAL_HOSTS.has(raw.replace(/^\[|\]$/g, '').toLowerCase());
}

/**
 * True only when the connection string clearly points at this machine.
 * Fails closed: anything that cannot be parsed, or names more than one host,
 * is treated as remote. libpq lets a `?host=` query parameter override the
 * authority host and `?hostaddr=` override DNS resolution, so every host the
 * driver could end up using must be local: the authority host and any `host`
 * parameter must both be local (a unix socket directory such as
 * `?host=/var/run/postgresql` counts as local), and a `hostaddr` parameter is
 * never accepted because it can redirect the connection to any address.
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

  if (url.searchParams.has('hostaddr')) return false;

  const hostParams = url.searchParams.getAll('host');
  const authorityHost = url.hostname;
  // With no authority host, a host parameter is the only thing that names the server.
  if (!authorityHost && hostParams.length === 0) return false;
  if (authorityHost && !isLocalHostValue(authorityHost)) return false;

  // A host parameter may itself be a comma-separated failover list (e.g. "/tmp,db.example.com"):
  // every entry must be a unix socket directory or a local host.
  return hostParams.every((value) => {
    const entries = value.split(',');
    return entries.length > 0 && entries.every((entry) => entry.startsWith('/') || isLocalHostValue(entry));
  });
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
