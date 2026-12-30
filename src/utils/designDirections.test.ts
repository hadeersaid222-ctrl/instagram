import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LAUNCH_PACKAGES,
  applyQuickDesignEdit,
  buildDesignDirections,
  formatPackagePrice,
  getPackagesForSiteType,
} from './designDirections';
import type { BrandAnalysis } from '../types/store';

const sampleAnalysis: BrandAnalysis = {
  brandName: 'Noura Botanicals',
  businessCategory: 'Beauty & Skincare',
  description: 'Small-batch skincare made in Cairo.',
  visualIdentity: 'Calm botanical minimalism',
  colors: {
    primary: '#1E293B',
    secondary: '#334155',
    accent: '#B45309',
    surface: '#FAF8F4',
    text: '#1C1917',
  },
  logoText: 'NOURA',
  typography: 'modern_sans',
  targetAudience: 'Women aged 22-40 in Egypt',
  brandTone: 'Warm, grounded',
  productCategories: ['Serums', 'Moisturizers'],
  recommendedTemplate: 'beauty',
  sourceMode: 'manual',
  analyzedAt: '2026-12-28T00:00:00Z',
};

test('buildDesignDirections returns 3 distinct homepage directions per batch', () => {
  const batch0 = buildDesignDirections({ analysis: sampleAnalysis }, 0);
  const batch1 = buildDesignDirections({ analysis: sampleAnalysis }, 1);
  assert.equal(batch0.length, 3);
  assert.deepEqual(batch0.map((d) => d.code), ['D1', 'D2', 'D3']);
  assert.deepEqual(batch1.map((d) => d.code), ['D4', 'D5', 'D6']);
  assert.notEqual(batch0[0].colors.surface, batch0[1].colors.surface);
});

test('buildDesignDirections preserves custom persisted edits for matching direction id', () => {
  const edited = buildDesignDirections({
    analysis: sampleAnalysis,
    customDirections: [
      {
        id: 'dir-d1',
        code: 'D1',
        name: 'Editorial Daylight',
        tagline: 'Updated',
        colors: { ...sampleAnalysis.colors, primary: '#6D28D9' },
        typography: 'luxury_serif',
        headerStyle: 'light',
      },
    ],
  }, 0);
  assert.equal(edited[0].colors.primary, '#6D28D9');
  assert.equal(edited[0].typography, 'luxury_serif');
  assert.equal(edited[0].headerStyle, 'light');
});

test('applyQuickDesignEdit applies deterministic safe edits', () => {
  const [d1] = buildDesignDirections({ analysis: sampleAnalysis }, 0);
  const res1 = applyQuickDesignEdit(d1, 'Make the header darker and add our opening hours', 'Free delivery');
  assert.equal(res1.direction.headerStyle, 'dark');
  assert.match(res1.announcementText, /Open daily/i);

  const res2 = applyQuickDesignEdit(d1, 'Warm cream background with serif headings and WhatsApp', '');
  assert.equal(res2.direction.colors.surface, '#F5EFE6');
  assert.equal(res2.direction.typography, 'luxury_serif');
  assert.equal(res2.heroCtaText, 'Order on WhatsApp');
});

test('formatPackagePrice formats EGP and USD launch packages', () => {
  const starter = LAUNCH_PACKAGES.find((p) => p.id === 'Starter Store');
  assert.ok(starter);
  assert.equal(formatPackagePrice(starter, 'EGP'), '12,000 EGP');
  assert.equal(formatPackagePrice(starter, 'USD'), '$250');
});

test('buildDesignDirections returns distinct website directions when siteType is business_website', () => {
  const webBatch0 = buildDesignDirections({ analysis: sampleAnalysis }, 0, 'business_website');
  assert.deepEqual(
    webBatch0.map((d) => d.name),
    ['Agency Editorial', 'Executive Noir', 'Consultancy Warm']
  );
  const webBatch1 = buildDesignDirections({ analysis: sampleAnalysis }, 1, 'business_website');
  assert.deepEqual(
    webBatch1.map((d) => d.name),
    ['Architect Cobalt', 'Heritage Slate', 'Minimal Portfolio']
  );

  const packages = getPackagesForSiteType('business_website');
  assert.equal(packages[1].name, 'Starter Website');
  assert.equal(formatPackagePrice(packages[1], 'EGP'), '9,500 EGP');

  const editRes = applyQuickDesignEdit(webBatch0[0], 'Highlight consultation booking', '');
  assert.equal(editRes.heroCtaText, 'Book a Consultation');
});

test('applyQuickDesignEdit toggles testimonials, pricing, and hours in Arabic and English', () => {
  const [d1] = buildDesignDirections({ analysis: sampleAnalysis }, 0, 'business_website');
  const arRes = applyQuickDesignEdit(d1, 'أضف آراء العملاء وباقات الأسعار ومواعيد العمل', '');
  assert.equal(arRes.direction.showTestimonials, true);
  assert.equal(arRes.direction.showPricing, true);
  assert.equal(arRes.direction.showHours, true);

  const enRes = applyQuickDesignEdit(d1, 'Add client testimonials and pricing packages', '');
  assert.equal(enRes.direction.showTestimonials, true);
  assert.equal(enRes.direction.showPricing, true);

  const starter = LAUNCH_PACKAGES.find((p) => p.id === 'Starter Store');
  assert.ok(starter);
  assert.equal(formatPackagePrice(starter, 'EGP', 'monthly'), '1,450 ج.م / شهر');
  assert.equal(formatPackagePrice(starter, 'USD', 'monthly'), '$29 / mo');
});

test('applyQuickDesignEdit handles Arabic preset labels including tanween serif and emerald', () => {
  const [d1] = buildDesignDirections({ analysis: sampleAnalysis }, 0, 'ecommerce');
  const res = applyQuickDesignEdit(
    d1,
    'خلفية كريمية دافئة، استخدم خطًا كلاسيكيًا، أزرار باللون الأخضر الزمردي، أبرز الطلب عبر واتساب',
    '',
    'ar'
  );
  assert.equal(res.direction.colors.surface, '#F5EFE6');
  assert.equal(res.direction.typography, 'luxury_serif');
  assert.equal(res.direction.colors.primary, '#166534');
  assert.equal(res.heroCtaText, 'اطلب عبر واتساب');
  assert.equal(res.matchedCount, 4);
  assert.match(res.summary, /^تم تطبيق التعديل:/);
});
