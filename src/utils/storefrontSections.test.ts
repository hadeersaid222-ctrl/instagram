import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultStorefrontSections,
  createSectionFromType,
  getSectionSummaryLine,
  insertSectionAt,
  reorderSections,
  sanitizeStorefrontSections,
} from './storefrontSections';

const fixture = {
  analysis: {
    brandName: 'سويفت ستور',
    productCategories: ['فساتين', 'حقائب', 'أحذية'],
  } as any,
  pages: {
    heroHeadline: 'أهلاً بك',
    heroSubheadline: 'كولكشن الشتاء',
    heroCtaText: 'تسوّق',
    heroImage: 'https://example.com/hero.jpg',
    faq: [],
  } as any,
  products: [],
};

describe('storefrontSections', () => {
  it('seeds the 5 default sections matching the reference order', () => {
    const secs = createDefaultStorefrontSections(fixture);
    assert.deepEqual(
      secs.map((s) => s.type),
      ['hero_slides', 'categories', 'products_auto', 'how_to_order', 'faq']
    );
    assert.ok(secs.every((s) => s.visible));
  });

  it('reorders and inserts sections immutably', () => {
    const secs = createDefaultStorefrontSections(fixture);
    const moved = reorderSections(secs, 0, 2);
    assert.equal(moved[2].type, 'hero_slides');
    assert.equal(secs[0].type, 'hero_slides'); // original unchanged

    const promo = createSectionFromType('promo_banner', fixture);
    const inserted = insertSectionAt(secs, 1, promo);
    assert.equal(inserted.length, 6);
    assert.equal(inserted[1].type, 'promo_banner');
  });

  it('sanitizes unsafe image URLs, clamps limits, and deduplicates IDs', () => {
    const clean = sanitizeStorefrontSections([
      {
        id: 'dup',
        type: 'hero_slides',
        title: 'غلاف',
        imageUrl: 'javascript:alert(1)',
        bgTone: 'dark',
        spacing: 'spacious',
      },
      {
        id: 'dup',
        type: 'products_auto',
        title: 'منتجات',
        productLimit: 99,
        columns: 3,
      },
    ]);
    assert.equal(clean.length, 2);
    assert.notEqual(clean[0].id, clean[1].id);
    assert.equal(clean[0].imageUrl, '');
    assert.equal(clean[1].productLimit, 16);
    assert.equal(clean[1].columns, 3);
  });

  it('generates live summary lines from store data', () => {
    const secs = createDefaultStorefrontSections(fixture);
    assert.ok(getSectionSummaryLine(secs[1], fixture).includes('3 أقسام'));
    assert.ok(getSectionSummaryLine(secs[2], fixture).includes('8 منتجات'));
  });
});
