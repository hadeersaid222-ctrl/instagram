import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  countProductsInBrand,
  createUniqueBrandSlug,
  getBrandMonogram,
  sanitizeBrandLogoUrl,
  sanitizeBrands,
  sanitizeBrandSlug,
} from './brandsManager';
import type { BrandItem, Product } from '../types/store';

describe('brandsManager', () => {
  it('normalizes Arabic and English slugs and guarantees uniqueness', () => {
    assert.equal(sanitizeBrandSlug('Nike Sportswear!'), 'nike-sportswear');
    assert.equal(sanitizeBrandSlug('سويفت ستور'), 'سويفت-ستور');

    const existing: BrandItem[] = [
      { id: '1', name: 'Nike', slug: 'nike', visible: true, updatedAt: '' },
    ];
    assert.equal(createUniqueBrandSlug('Nike', existing), 'nike-2');
    assert.equal(createUniqueBrandSlug('Nike', existing, '1'), 'nike');
  });

  it('sanitizes logos and deduplicates brands', () => {
    assert.equal(sanitizeBrandLogoUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeBrandLogoUrl('https://cdn.example.com/logo.png'), 'https://cdn.example.com/logo.png');

    const clean = sanitizeBrands([
      { id: 'b1', name: 'Zara', slug: 'zara', logoUrl: 'https://cdn.example.com/z.png' },
      { id: 'b2', name: 'Zara', slug: 'zara-dup' },
      { id: 'b3', name: 'Adidas', slug: 'adidas', logoUrl: 'javascript:bad' },
    ]);
    assert.equal(clean.length, 2);
    assert.equal(clean[0].logoUrl, 'https://cdn.example.com/z.png');
    assert.equal(clean[1].logoUrl, undefined);
  });

  it('counts linked products and builds clean monograms', () => {
    const brand: BrandItem = { id: 'b1', name: 'Zara Home', slug: 'zara-home', visible: true, updatedAt: '' };
    const products: Product[] = [
      { id: 'p1', name: 'A', description: '', price: 100, currency: 'EGP', category: 'C', sku: '1', availability: 'in_stock', images: [], variations: [], brand: 'Zara Home' },
      { id: 'p2', name: 'B', description: '', price: 200, currency: 'EGP', category: 'C', sku: '2', availability: 'in_stock', images: [], variations: [], brand: 'zara-home' },
      { id: 'p3', name: 'C', description: '', price: 300, currency: 'EGP', category: 'C', sku: '3', availability: 'in_stock', images: [], variations: [], brand: 'Other' },
    ];
    assert.equal(countProductsInBrand(brand, products), 2);
    assert.equal(getBrandMonogram('Zara Home'), 'ZH');
    assert.equal(getBrandMonogram('Nike'), 'NI');
  });
});
