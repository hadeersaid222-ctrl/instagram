import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCustomersCsv,
  buildUnifiedCustomerBase,
  computeCustomerBaseStats,
  filterCustomerBase,
} from './customerBase.ts';
import type { Lead, StoreOrder, WorkspaceUser } from '../types/store.ts';

describe('customerBase helpers', () => {
  const users: WorkspaceUser[] = [
    {
      id: 'u1',
      name: 'Salma Hassan',
      email: 'salma@noura.com',
      phone: '01012345678',
      role: 'client',
      company: 'Noura',
      createdAt: '2026-01-10T10:00:00.000Z',
    },
    {
      id: 'u2',
      name: 'Admin',
      email: 'admin@swift.com',
      role: 'admin',
      company: 'Swift Mynd',
      createdAt: '2026-01-01T10:00:00.000Z',
    },
  ];

  const leads: Lead[] = [
    {
      id: 'l1',
      name: 'Salma Hassan',
      brandName: 'Noura Botanicals',
      email: 'salma@noura.com',
      phone: '+20 101 234 5678',
      productCount: '10-25',
      requirements: 'Need store',
      preferredPackage: 'Starter Store',
      status: 'interested',
      assignedRep: 'Unassigned',
      internalNotes: '',
      createdAt: '2026-01-12T10:00:00.000Z',
      updatedAt: '2026-01-12T12:00:00.000Z',
      activities: [],
    },
    {
      id: 'l2',
      name: 'Omar Ali',
      brandName: 'Cairo Kicks',
      email: 'omar@kicks.eg',
      phone: '01198765432',
      productCount: '50+',
      requirements: '',
      preferredPackage: 'Growth WooCommerce',
      status: 'new',
      assignedRep: 'Unassigned',
      internalNotes: '',
      createdAt: '2026-01-15T10:00:00.000Z',
      updatedAt: '2026-01-15T10:00:00.000Z',
      activities: [],
    },
  ];

  const orders: StoreOrder[] = [
    {
      id: 'o1',
      orderCode: 'ORD-1',
      projectId: 'p1',
      storeSlug: 'noura',
      customerName: 'Salma',
      customerPhone: '01012345678',
      governorate: 'القاهرة',
      shippingZone: 'cairo_giza',
      address: 'Maadi',
      paymentMethod: 'cod',
      shippingFee: 50,
      subtotal: 680,
      discountAmount: 0,
      total: 730,
      currency: 'EGP',
      status: 'confirmed',
      items: [],
      createdAt: '2026-01-16T10:00:00.000Z',
      updatedAt: '2026-01-16T10:00:00.000Z',
    },
    {
      id: 'o2',
      orderCode: 'ORD-2',
      projectId: 'p1',
      storeSlug: 'noura',
      customerName: 'Mona',
      customerPhone: '01255566677',
      governorate: 'الجيزة',
      shippingZone: 'cairo_giza',
      address: 'Dokki',
      paymentMethod: 'cod',
      shippingFee: 50,
      subtotal: 500,
      discountAmount: 0,
      total: 550,
      currency: 'EGP',
      status: 'cancelled',
      items: [],
      createdAt: '2026-01-17T10:00:00.000Z',
      updatedAt: '2026-01-17T10:00:00.000Z',
    },
  ];

  it('deduplicates accounts, leads, and orders matching by email or normalized phone', () => {
    const merged = buildUnifiedCustomerBase(users, leads, orders);
    assert.equal(merged.length, 4);

    const salma = merged.find((c) => c.email === 'salma@noura.com');
    assert.ok(salma);
    assert.deepEqual(salma.sources, ['account', 'lead', 'order']);
    assert.equal(salma.ordersCount, 1);
    assert.equal(salma.totalSpent, 730);
    assert.equal(salma.leadsCount, 1);

    const mona = merged.find((c) => c.name === 'Mona');
    assert.ok(mona);
    assert.equal(mona.totalSpent, 0); // cancelled excluded
  });

  it('computes accurate stats and supports phone/email/source filtering', () => {
    const merged = buildUnifiedCustomerBase(users, leads, orders);
    const stats = computeCustomerBaseStats(merged);
    assert.equal(stats.total, 4);
    assert.equal(stats.accounts, 2);
    assert.equal(stats.leads, 2);
    assert.equal(stats.buyers, 2);
    assert.equal(stats.withPhone, 3);
    assert.equal(stats.withEmail, 3);

    assert.equal(filterCustomerBase(merged, '011987', 'all').length, 1);
    assert.equal(filterCustomerBase(merged, '', 'order').length, 2);
    assert.equal(filterCustomerBase(merged, 'omar@kicks.eg', 'lead').length, 1);
  });

  it('exports Excel-safe CSV with UTF-8 BOM and neutralizes formula injection', () => {
    const csv = buildCustomersCsv(
      [
        {
          id: 'x1',
          name: '=SUM(A1:A2)',
          phone: '+201012345678',
          email: 'safe@test.com',
          brandOrCompany: 'Test',
          sources: ['lead'],
          leadsCount: 1,
          ordersCount: 0,
          totalSpent: 0,
          createdAt: '2026-01-10T10:00:00.000Z',
          lastActivityAt: '2026-01-10T10:00:00.000Z',
        },
      ],
      'ar'
    );
    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('"\'=SUM(A1:A2)"'));
    assert.ok(csv.includes('"\'+201012345678"'));
  });
});
