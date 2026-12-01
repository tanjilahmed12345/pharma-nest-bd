/**
 * Database seed. Safe by default:
 *  - refuses to run when NODE_ENV=production unless ALLOW_PRODUCTION_SEED=true
 *  - the admin account comes from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (no
 *    credentials live in source) and is skipped when they are not set
 *  - an existing admin keeps its password unless SEED_ADMIN_ROTATE=true
 *  - demo customers are created only with SEED_DEMO=true, never in production
 *  - passwords are never printed
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcryptjs from 'bcryptjs';
import { DEMO_ACCOUNTS } from '../src/features/auth/demo-accounts';

const MIN_ADMIN_PASSWORD_LENGTH = 12;
const BCRYPT_ROUNDS = 12;

const isProduction = process.env.NODE_ENV === 'production';
const seedDemo = process.env.SEED_DEMO === 'true';
const rotateAdmin = process.env.SEED_ADMIN_ROTATE === 'true';

function fail(message: string): never {
  console.error(`Seed aborted: ${message}`);
  process.exit(1);
}

if (isProduction && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
  fail('NODE_ENV=production. Set ALLOW_PRODUCTION_SEED=true to seed a production database on purpose.');
}
if (isProduction && seedDemo) {
  fail('SEED_DEMO=true is not allowed when NODE_ENV=production.');
}
if (!process.env.DATABASE_URL) {
  fail('DATABASE_URL is not set.');
}

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    console.log('  Admin: skipped (SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are not both set)');
    return;
  }
  if (password.length < MIN_ADMIN_PASSWORD_LENGTH) {
    fail(`SEED_ADMIN_PASSWORD must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters.`);
  }

  const hash = await bcryptjs.hash(password, BCRYPT_ROUNDS);
  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
  });

  if (!existing) {
    await prisma.user.create({
      data: {
        email,
        password: hash,
        name: process.env.SEED_ADMIN_NAME?.trim() || 'Pharmacy Admin',
        phone: process.env.SEED_ADMIN_PHONE?.trim() || '01963812345',
        role: 'admin',
        isActive: true,
      },
    });
    console.log('  Admin: created');
  } else if (rotateAdmin) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { password: hash, role: 'admin', isActive: true },
    });
    console.log('  Admin: password rotated (SEED_ADMIN_ROTATE=true)');
  } else {
    console.log('  Admin: already exists, left unchanged (set SEED_ADMIN_ROTATE=true to rotate the password)');
  }
}

async function seedDemoCustomers() {
  for (const account of DEMO_ACCOUNTS) {
    const hash = await bcryptjs.hash(account.password, BCRYPT_ROUNDS);
    await prisma.user.upsert({
      where: { email: account.email },
      update: {},
      create: {
        email: account.email,
        password: hash,
        name: account.name,
        phone: account.phone,
        role: 'customer',
        isActive: true,
      },
    });
    console.log(`  Demo customer ensured: ${account.email}`);
  }
}

async function main() {
  console.log('Seeding database...');

  await seedAdmin();

  if (seedDemo) {
    await seedDemoCustomers();
  } else {
    console.log('  Demo customers: skipped (set SEED_DEMO=true on a non-production database)');
  }

  // Create default store settings
  const existingSettings = await prisma.storeSetting.findFirst();
  if (!existingSettings) {
    await prisma.storeSetting.create({
      data: {
        storeName: 'PharmaNest BD',
        storeEmail: 'care@pharmanestbd.com',
        storePhone: '09638123456',
        storeAddress: 'House 42, Road 27, Dhanmondi, Dhaka-1209',
        deliveryCharge: 60,
        freeDeliveryThreshold: 500,
        currency: 'BDT',
        currencySymbol: '৳',
      },
    });
    console.log('  Store settings created');
  }

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
