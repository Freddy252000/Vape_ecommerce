import type { Customer } from '@/types';
import { mockHash } from '@/utils/hash';

export const DEMO_EMAIL = 'trade@demo.shop';
export const DEMO_PASSWORD = 'demo1234';

export const seedCustomers: Customer[] = [{
  id: 'c-demo', name: 'Sam Patel', email: DEMO_EMAIL, phone: '07700 900123', company: 'Cloud Nine Vape Store Ltd', vatNumber: 'GB123456789',
  passwordHash: mockHash(DEMO_PASSWORD), createdAt: '2025-02-03T10:00:00Z',
  addresses: [
    { id: 'a1', label: 'Shop', fullName: 'Sam Patel', company: 'Cloud Nine Vape Store Ltd', phone: '07700 900123', line1: '14 High Street', city: 'Leeds', county: 'West Yorkshire', postcode: 'LS1 4DY', country: 'United Kingdom', isDefault: true },
    { id: 'a2', label: 'Warehouse', fullName: 'Sam Patel', company: 'Cloud Nine Vape Store Ltd', phone: '07700 900123', line1: 'Unit 7, Kirkstall Trade Park', city: 'Leeds', county: 'West Yorkshire', postcode: 'LS5 3BT', country: 'United Kingdom', isDefault: false },
  ],
}];
