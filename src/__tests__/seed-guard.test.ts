import { describe, expect, it } from 'vitest';
import { getSeedRefusal, isLocalDatabaseUrl } from '@/lib/seed-guard';

describe('isLocalDatabaseUrl', () => {
  it.each([
    'postgresql://u:p@localhost:5432/db',
    'postgres://u:p@LOCALHOST/db',
    'postgresql://u:p@127.0.0.1:5432/db?schema=public',
    'postgresql://u:p@[::1]:5432/db',
    'postgresql://u@localhost/db?host=/var/run/postgresql',
    'postgresql://u@localhost/db?host=localhost',
    'postgresql:///db?host=/var/run/postgresql',
  ])('accepts %s', (url) => {
    expect(isLocalDatabaseUrl(url)).toBe(true);
  });

  it.each([
    'postgresql://u:p@db.example.com:5432/db',
    'postgresql://u:p@ep-cool-123.us-east-2.aws.neon.tech/db?sslmode=require',
    'postgresql://u:p@10.0.0.5:5432/db',
    'postgresql://u:p@localhost.evil.com/db',
    'postgresql://u:p@127.0.0.1.evil.com/db',
    'postgresql://localhost:secret@db.example.com/db',
    // libpq `host` / `hostaddr` override the authority host
    'postgresql://u:p@localhost/db?host=db.example.com',
    'postgresql://u:p@localhost/db?hostaddr=203.0.113.9',
    'postgresql://u:p@localhost,db.example.com/db',
    // the authority host must be local too, even when ?host= is local
    'postgresql://u:p@prod.example.com/db?host=/var/run/postgresql',
    'postgresql://u:p@prod.example.com/db?host=localhost',
    'postgresql://u:p@localhost/db?host=localhost&host=db.example.com',
    'postgresql://u:p@localhost/db?host=localhost,db.example.com',
    // hostaddr is always refused, local or not
    'postgresql://u:p@prod.example.com/db?hostaddr=127.0.0.1',
    'postgresql://u:p@localhost/db?hostaddr=127.0.0.1',
    'postgresql://u:p@localhost/db?host=/var/run/postgresql&hostaddr=127.0.0.1',
    'postgresql:///db',
    'mysql://u:p@localhost/db',
    'not a url',
    '',
  ])('rejects %s', (url) => {
    expect(isLocalDatabaseUrl(url)).toBe(false);
  });

  it('rejects undefined and null', () => {
    expect(isLocalDatabaseUrl(undefined)).toBe(false);
    expect(isLocalDatabaseUrl(null)).toBe(false);
  });
});

describe('getSeedRefusal', () => {
  const local = 'postgresql://u:p@localhost:5432/db';
  const remote = 'postgresql://u:p@db.example.com:5432/db';
  const base = { nodeEnv: 'development', databaseUrl: local, allowProductionSeed: false, seedDemo: false };

  it('allows a local database outside production', () => {
    expect(getSeedRefusal(base)).toBeNull();
    expect(getSeedRefusal({ ...base, nodeEnv: undefined, seedDemo: true })).toBeNull();
  });

  it('refuses a remote database unless ALLOW_PRODUCTION_SEED is set', () => {
    expect(getSeedRefusal({ ...base, databaseUrl: remote })).toMatch(/localhost/);
    expect(getSeedRefusal({ ...base, databaseUrl: remote, allowProductionSeed: true })).toBeNull();
  });

  it('refuses a missing or unparseable DATABASE_URL', () => {
    expect(getSeedRefusal({ ...base, databaseUrl: undefined })).toMatch(/not set/);
    expect(getSeedRefusal({ ...base, databaseUrl: 'garbage' })).toMatch(/localhost/);
  });

  it('refuses NODE_ENV=production without the flag, even on a local database', () => {
    expect(getSeedRefusal({ ...base, nodeEnv: 'production' })).toMatch(/ALLOW_PRODUCTION_SEED/);
    expect(getSeedRefusal({ ...base, nodeEnv: 'production', allowProductionSeed: true })).toBeNull();
  });

  it('never allows demo accounts in production or on a remote database, flag or not', () => {
    expect(
      getSeedRefusal({ ...base, nodeEnv: 'production', databaseUrl: remote, allowProductionSeed: true, seedDemo: true }),
    ).toMatch(/SEED_DEMO/);
    // and not against a remote database in a non-production NODE_ENV either
    expect(getSeedRefusal({ ...base, databaseUrl: remote, allowProductionSeed: true, seedDemo: true })).toMatch(/SEED_DEMO/);
  });
});

describe('isLocalDatabaseUrl with socket failover lists', () => {
  it('refuses a socket directory followed by a remote host', () => {
    expect(isLocalDatabaseUrl('postgresql://u:p@localhost/db?host=/tmp,evil.example.com')).toBe(false);
    expect(isLocalDatabaseUrl('postgresql:///db?host=/tmp,evil.example.com')).toBe(false);
  });
  it('accepts a list of only sockets and local hosts', () => {
    expect(isLocalDatabaseUrl('postgresql:///db?host=/tmp,localhost')).toBe(true);
  });
  it('refuses an empty entry in a host list', () => {
    expect(isLocalDatabaseUrl('postgresql:///db?host=/tmp,')).toBe(false);
  });
});
