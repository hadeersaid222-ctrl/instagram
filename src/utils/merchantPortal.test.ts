import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMerchantAdminUrl,
  buildStoreSubdomainUrl,
  computeProductReadiness,
  extractRootDomain,
  resolveSubdomainFromHost,
  sanitizeSubdomainSlug,
  summarizeCatalogTaxonomy,
} from './merchantPortal.ts';

describe('Merchant Portal & Subdomain Helpers', () => {
  it('sanitizes DNS-safe subdomain slugs', () => {
    assert.equal(sanitizeSubdomainSlug('High Class 85!'), 'high-class-85');
    assert.equal(sanitizeSubdomainSlug('---noura---'), 'noura');
    assert.equal(sanitizeSubdomainSlug('   '), 'my-store');
  });

  it('extracts root domain and builds store & admin subdomain URLs', () => {
    assert.equal(extractRootDomain('preview.swiftmynd.com'), 'swiftmynd.com');
    assert.equal(extractRootDomain('https://app.matgarko.com/'), 'matgarko.com');
    assert.equal(
      buildStoreSubdomainUrl('highclass85', 'preview.matgarko.com'),
      'https://highclass85.matgarko.com'
    );
    assert.equal(
      buildMerchantAdminUrl('highclass85', 'preview.matgarko.com'),
      'https://highclass85.matgarko.com/admin/products/new?welcome=1'
    );
  });

  it('resolves merchant subdomains from hostnames and ignores reserved/preview hosts', () => {
    assert.equal(resolveSubdomainFromHost('highclass85.swiftmynd.com', 'preview.swiftmynd.com'), 'highclass85');
    assert.equal(resolveSubdomainFromHost('highclass85.matgarko.com', 'matgarko.com'), 'highclass85');
    assert.equal(resolveSubdomainFromHost('preview.swiftmynd.com', 'preview.swiftmynd.com'), null);
    assert.equal(resolveSubdomainFromHost('www.swiftmynd.com', 'swiftmynd.com'), null);
    assert.equal(resolveSubdomainFromHost('localhost:3000', 'swiftmynd.com'), null);
    assert.equal(resolveSubdomainFromHost('ais-dev-abc.europe-west2.run.app', 'swiftmynd.com'), null);
  });

  it('computes 0/5 to 5/5 product readiness accurately', () => {
    const empty = computeProductReadiness({
      images: [],
      name: '',
      price: '',
      description: '',
      category: '',
    });
    assert.equal(empty.score, 0);
    assert.equal(empty.percent, 0);
    assert.deepEqual(empty.missingAr, ['الصور', 'الاسم', 'السعر', 'الوصف', 'القسم']);

    const full = computeProductReadiness({
      images: ['data:image/png;base64,abc'],
      name: 'هودي قطن أوفر سايز',
      price: 650,
      description: 'خامة قطن مصري تقيل مناسبة للشتاء',
      category: 'ملابس',
    });
    assert.equal(full.score, 5);
    assert.equal(full.percent, 100);
    assert.equal(full.missingAr.length, 0);
  });

  it('summarizes categories and variations from product catalog', () => {
    const summary = summarizeCatalogTaxonomy([
      {
        id: 'p1',
        name: 'A',
        description: '',
        price: 100,
        currency: 'EGP',
        category: 'Skincare',
        sku: 'SKU-1',
        availability: 'in_stock',
        images: [],
        variations: ['30ml', '50ml'],
      },
      {
        id: 'p2',
        name: 'B',
        description: '',
        price: 200,
        currency: 'EGP',
        category: 'Skincare',
        sku: 'SKU-2',
        availability: 'in_stock',
        images: [],
        variations: ['50ml'],
      },
    ]);
    assert.equal(summary.categories[0].name, 'Skincare');
    assert.equal(summary.categories[0].count, 2);
    assert.equal(summary.variations.find((v) => v.name === '50ml')?.count, 2);
  });
});
