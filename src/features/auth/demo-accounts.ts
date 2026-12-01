/**
 * Demo-only customer accounts.
 *
 * These exist ONLY when someone runs the explicit, env-gated demo seed
 * (`SEED_DEMO=true npm run db:seed`) against a non-production database. They are
 * never created by a normal seed and the seed refuses to create them when
 * NODE_ENV=production. The passwords are deliberately public demo values, so
 * they must not be reused anywhere. There is no admin demo account on purpose.
 *
 * Only prisma/seed.ts imports this file. The login form does NOT import it (that
 * would put the passwords in every client bundle); the quick-login buttons are
 * driven by the build-time NEXT_PUBLIC_DEMO_ACCOUNTS env var instead, documented
 * in .env.example. Keep the two in step.
 */
export interface DemoAccount {
  label: string;
  name: string;
  email: string;
  phone: string;
  password: string;
}

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    label: 'Demo customer (Rahim)',
    name: 'Demo Rahim',
    email: 'demo.rahim@example.test',
    phone: '01700000001',
    password: 'DemoOnly#Rahim1',
  },
  {
    label: 'Demo customer (Fatema)',
    name: 'Demo Fatema',
    email: 'demo.fatema@example.test',
    phone: '01700000002',
    password: 'DemoOnly#Fatema1',
  },
];
