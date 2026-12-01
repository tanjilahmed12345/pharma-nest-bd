import { User, UserRole } from '@/types';

// Browser-only mock records (admin screens). Login does not use these: it goes
// through /api/auth against the real database. Never put a real password here;
// this file is shipped in the client bundle.
export const seedUsers: User[] = [
  {
    id: 'user-admin-1',
    email: 'admin@pharmanestbd.com',
    password: 'mock-only-not-a-credential',
    name: 'Pharmacy Admin',
    phone: '01963812345',
    role: UserRole.ADMIN,
    isActive: true,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'user-cust-1',
    email: 'rahim@gmail.com',
    password: 'mock-only-not-a-credential',
    name: 'Abdur Rahim',
    phone: '01712345678',
    role: UserRole.CUSTOMER,
    isActive: true,
    createdAt: '2025-02-01T00:00:00.000Z',
    updatedAt: '2025-02-01T00:00:00.000Z',
  },
  {
    id: 'user-cust-2',
    email: 'fatema@gmail.com',
    password: 'mock-only-not-a-credential',
    name: 'Fatema Begum',
    phone: '01898765432',
    role: UserRole.CUSTOMER,
    isActive: true,
    createdAt: '2025-02-15T00:00:00.000Z',
    updatedAt: '2025-02-15T00:00:00.000Z',
  },
];
