import assert from 'node:assert/strict';
import test from 'node:test';
import type { CategoryItem, Product } from '../types/store';
import {
  computeCategoryStats,
  createUniqueCategorySlug,
  mergeCategoriesWithCatalog,
  sanitizeCategories,
} from './categoriesManager';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    name: 'Blazer Navy',
    description: '',
    price: 800,
    stockQty: 4,
    currency: 'EGP',
    sku: 'BLZ-1',
    availability: 'in_stock',
    category: 'Blazers',
    images: ['https://example.com/b.jpg'],
    variations: [],
  },
  {
    id: 'p2',
    name: 'Blazer Grey',
    description: '',
    price: 900,
    stockQty: 2,
    currency: 'EGP',
    sku: 'BLZ-2',
    availability: 'in_stock',
    category: 'blazers',
    images: ['https://example.com/g.jpg'],
    variations: [],
  },
  {
    id: 'p3',
    name: 'Linen Shirt',
    description: '',
    price: 350,
    stockQty: 0,
    currency: 'EGP',
    sku: 'SH-1',
    availability: 'out_of_stock',
    category: 'Shirts',
    images: ['https://example.com/s.jpg'],
    variations: [],
  },
];

test('sanitizeCategories deduplicates names, assigns unique slugs, and sorts order', () => {
  const result = sanitizeCategories([
    { id: 'c2', name: 'Shirts', slug: 'shirts', order: 2, visible: false },
    { id: 'c1', name: 'Blazers', slug: 'blazers', order: 0, imageUrl: 'javascript:alert(1)' },
    { id: 'c3', name: 'Blazers', slug: 'blazers', order: 1 },
  ]);
  assert.equal(result.length, 2);
  assert.equal(result[0].name, 'Blazers');
  assert.equal(result[0].order, 0);
  assert.equal(result[0].imageUrl, undefined);
  assert.equal(result[1].name, 'Shirts');
  assert.equal(result[1].order, 1);
  assert.equal(result[1].visible, false);
});

test('createUniqueCategorySlug handles collisions cleanly', () => {
  const existing: CategoryItem[] = [
    {
      id: 'c1',
      name: 'ملابس',
      slug: 'ملابس',
      visible: true,
      order: 0,
      updatedAt: '2026-01-01T00:00:00Z',
    },
  ];
  assert.equal(createUniqueCategorySlug('ملابس', existing), 'ملابس-2');
  assert.equal(createUniqueCategorySlug('ملابس', existing, 'c1'), 'ملابس');
});

test('computeCategoryStats counts stock health and inventory value accurately', () => {
  const cat: CategoryItem = {
    id: 'c1',
    name: 'Blazers',
    slug: 'blazers',
    visible: true,
    order: 0,
    updatedAt: '2026-01-01T00:00:00Z',
  };
  const stats = computeCategoryStats(cat, sampleProducts);
  assert.equal(stats.count, 2);
  assert.equal(stats.inStockCount, 2);
  assert.equal(stats.lowStockCount, 1);
  assert.equal(stats.outOfStockCount, 0);
  assert.equal(stats.inventoryValue, 800 * 4 + 900 * 2);
  assert.equal(stats.coverImageUrl, 'https://example.com/b.jpg');
});

test('mergeCategoriesWithCatalog discovers missing product categories once', () => {
  const saved: CategoryItem[] = [
    {
      id: 'c1',
      name: 'Blazers',
      slug: 'blazers',
      visible: true,
      order: 0,
      updatedAt: '2026-01-01T00:00:00Z',
    },
  ];
  const { merged, inferredNames } = mergeCategoriesWithCatalog(saved, sampleProducts);
  assert.deepEqual(inferredNames, ['Shirts']);
  assert.equal(merged.length, 2);
  assert.equal(merged[1].name, 'Shirts');
  assert.equal(merged[1].imageUrl, 'https://example.com/s.jpg');
});
