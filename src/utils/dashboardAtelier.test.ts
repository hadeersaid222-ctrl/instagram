import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDashboardChecklist,
  buildSvgPolyline,
  computeDashboardPulse,
} from './dashboardAtelier.ts';
import type { StoreOrder, StoreProject } from '../types/store.ts';

function makeProject(overrides: Partial<StoreProject> = {}): StoreProject {
  return {
    id: 'p1',
    ownerId: 'u1',
    ownerName: 'Marwan',
    ownerEmail: 'm@example.com',
    platform: 'instagram',
    socialUrl: 'https://instagram.com/test',
    metaConnected: false,
    country: 'EG',
    language: 'ar',
    currency: 'EGP',
    templateId: 'fashion',
    status: 'published',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    assignedSalesRep: '',
    assignedDeveloper: '',
    internalNotes: '',
    analysis: {
      brandName: 'Atelier Marwan',
      businessCategory: 'Fashion',
      description: 'Desc',
      visualIdentity: 'Modern',
      colors: { primary: '#0F4C46', secondary: '#111', accent: '#F59E0B', surface: '#FFF', text: '#111' },
      logoText: 'AM',
      typography: 'modern_sans',
      targetAudience: 'Youth',
      brandTone: 'Editorial',
      productCategories: ['Apparel'],
      recommendedTemplate: 'fashion',
      sourceMode: 'manual',
      analyzedAt: new Date().toISOString(),
    },
    products: [
      { id: '1', name: 'P1', description: '', price: 100, currency: 'EGP', category: 'Apparel', sku: 'S1', availability: 'in_stock', images: [], variations: [] },
      { id: '2', name: 'P2', description: '', price: 200, currency: 'EGP', category: 'Apparel', sku: 'S2', availability: 'in_stock', images: [], variations: [] },
      { id: '3', name: 'P3', description: '', price: 300, currency: 'EGP', category: 'Apparel', sku: 'S3', availability: 'in_stock', images: [], variations: [] },
    ],
    pages: {
      heroHeadline: '',
      heroSubheadline: '',
      heroCtaText: '',
      heroImage: '',
      announcementText: '',
      aboutTitle: '',
      aboutStory: '',
      aboutImage: '',
      contactEmail: '',
      contactPhone: '',
      whatsappNumber: '01097649856',
      instagramHandle: '',
      location: '',
      faq: [],
    },
    seo: {
      title: 'Atelier Marwan',
      metaDescription: 'أفضل براند أزياء عصرية في مصر بجودة عالية وشحن سريع لكل المحافظات.',
      keywords: [],
      heroAltText: '',
    },
    preview: {
      slug: 'atelier-marwan',
      enabled: true,
      expiresAt: null,
      viewsCount: 100,
    },
    ...overrides,
  };
}

describe('dashboardAtelier helpers', () => {
  it('computes revenue, conversion rate, and active orders accurately excluding cancelled', () => {
    const project = makeProject();
    const now = new Date().toISOString();
    const orders: StoreOrder[] = [
      { id: 'o1', orderCode: '1', projectId: 'p1', storeSlug: 'atelier-marwan', customerName: 'Ali', customerPhone: '010', governorate: 'Cairo', shippingZone: 'cairo_giza', address: 'A', paymentMethod: 'cod', items: [], subtotal: 500, shippingFee: 50, discountAmount: 0, total: 550, currency: 'EGP', status: 'new', createdAt: now, updatedAt: now },
      { id: 'o2', orderCode: '2', projectId: 'p1', storeSlug: 'atelier-marwan', customerName: 'Mona', customerPhone: '011', governorate: 'Giza', shippingZone: 'cairo_giza', address: 'B', paymentMethod: 'cod', items: [], subtotal: 450, shippingFee: 0, discountAmount: 0, total: 450, currency: 'EGP', status: 'delivered', createdAt: now, updatedAt: now },
      { id: 'o3', orderCode: '3', projectId: 'p1', storeSlug: 'atelier-marwan', customerName: 'Test', customerPhone: '012', governorate: 'Cairo', shippingZone: 'cairo_giza', address: 'C', paymentMethod: 'cod', items: [], subtotal: 999, shippingFee: 0, discountAmount: 0, total: 999, currency: 'EGP', status: 'cancelled', createdAt: now, updatedAt: now },
    ];
    const stats = computeDashboardPulse(project, orders);
    assert.equal(stats.ordersCount, 2);
    assert.equal(stats.activeOrdersCount, 1);
    assert.equal(stats.totalRevenue, 1000);
    assert.equal(stats.avgOrderValue, 500);
    assert.equal(stats.conversionRate, 2);
    assert.equal(stats.sparklinePoints[6], 1000);
  });

  it('builds checklist reflecting real store completion state', () => {
    const project = makeProject();
    const list = buildDashboardChecklist(project);
    assert.equal(list.length, 5);
    assert.equal(list[0].done, true);
    assert.equal(list[1].done, true);
    assert.equal(list[3].done, true);
    assert.equal(list[4].done, false);
  });

  it('generates safe SVG sparkline path even with all-zero input', () => {
    const zero = buildSvgPolyline([0, 0, 0, 0], 200, 60);
    assert.equal(zero.hasData, false);
    assert.ok(zero.linePath.startsWith('M '));
    const active = buildSvgPolyline([0, 100, 50, 200], 200, 60);
    assert.equal(active.hasData, true);
    assert.ok(active.areaPath.endsWith('Z'));
  });
});
