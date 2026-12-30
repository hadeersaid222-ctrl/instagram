import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStoreReadinessScore,
  generateQuickProductCopy,
  SWIFT_SETUP_SERVICES,
  SWIFT_STORE_PLANS,
} from './storeReadiness.ts';

describe('Swift Store AI strategy & free lead-magnet helpers', () => {
  it('defines the 3 Egyptian-market SaaS plans (free link, Growth, Scale) with domain options', () => {
    assert.equal(SWIFT_STORE_PLANS.length, 3);
    assert.equal(SWIFT_STORE_PLANS[0].id, 'free');
    assert.equal(SWIFT_STORE_PLANS[0].monthlyEgp, 0);
    assert.ok(SWIFT_STORE_PLANS[0].featuresAr.some((f) => f.includes('لينك متجر مجاني')));

    assert.equal(SWIFT_STORE_PLANS[1].id, 'growth');
    assert.equal(SWIFT_STORE_PLANS[1].monthlyEgp, 599);
    assert.equal(SWIFT_STORE_PLANS[1].annualTotalEgp, 5990);
    assert.equal(SWIFT_STORE_PLANS[1].aiCreditsMonthly, 150);
    assert.ok(SWIFT_STORE_PLANS[1].featuresAr.some((f) => f.includes('بالجنيه') && f.includes('دومين')));

    assert.equal(SWIFT_STORE_PLANS[2].id, 'business');
    assert.equal(SWIFT_STORE_PLANS[2].nameAr, 'باقة التوسّع');
    assert.equal(SWIFT_STORE_PLANS[2].monthlyEgp, 1299);
    assert.equal(SWIFT_STORE_PLANS[2].annualTotalEgp, 12990);
    assert.equal(SWIFT_STORE_PLANS[2].aiCreditsMonthly, 500);
    assert.ok(SWIFT_STORE_PLANS[2].featuresAr.some((f) => f.includes('بالجنيه') && f.includes('دومين')));

    assert.equal(SWIFT_SETUP_SERVICES.length, 4);
  });

  it('computes high store readiness score for complete Instagram brand profiles', () => {
    const high = computeStoreReadinessScore({
      handle: '@noura.botanicals',
      productCount: 25,
      repliesOnDm: true,
      hasClearPrices: true,
      hasPhotos: true,
      shipsAcrossEgypt: true,
    });
    assert.equal(high.score, 100);
    assert.equal(high.levelAr, 'جاهز للانطلاق الفوري');

    const low = computeStoreReadinessScore({
      handle: '',
      productCount: 0,
      repliesOnDm: false,
      hasClearPrices: false,
      hasPhotos: false,
      shipsAcrossEgypt: false,
    });
    assert.ok(low.score < 55);
    assert.ok(low.tipsAr.length >= 3);
  });

  it('generates Arabic and English product copy with SEO title and bullets', () => {
    const ar = generateQuickProductCopy({
      name: 'هودي قطن أوفر سايز',
      category: 'ملابس كاجوال',
      benefit: 'دفء وخامة تقيلة بدون وبر',
      lang: 'ar',
    });
    assert.ok(ar.seoTitle.includes('هودي قطن أوفر سايز'));
    assert.ok(ar.description.includes('دفء وخامة تقيلة'));
    assert.equal(ar.bullets.length, 3);

    const en = generateQuickProductCopy({
      name: 'Oversized Cotton Hoodie',
      category: 'Streetwear',
      benefit: 'heavyweight comfort',
      lang: 'en',
    });
    assert.ok(en.seoTitle.includes('Oversized Cotton Hoodie'));
    assert.equal(en.bullets.length, 3);
  });
});
