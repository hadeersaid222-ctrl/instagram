import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderStatusWhatsAppHref,
  buildOrderStatusWhatsAppMessage,
  buildSevenDayLaunchPlan,
  computePlatformSavings,
  computeProductProfitability,
  EGYPT_SEASONAL_CALENDAR,
} from './growthPlaybook.ts';

describe('growthPlaybook helpers', () => {
  it('computes annual savings vs Shopify, commission platforms, and custom dev', () => {
    const shopify = computePlatformSavings({ platform: 'shopify', monthlySalesEgp: 100_000, usdRate: 50 });
    assert.ok(shopify.annualSavingsEgp > 30_000);
    assert.equal(shopify.swiftAnnualEgp, 5_990);

    const highVol = computePlatformSavings({ platform: 'commission_platform', monthlySalesEgp: 250_000 });
    assert.equal(highVol.swiftAnnualEgp, 12_990);
    assert.ok(highVol.annualSavingsEgp > 50_000);

    const custom = computePlatformSavings({ platform: 'custom_dev', monthlySalesEgp: 40_000 });
    assert.equal(custom.currentAnnualEgp, 26_400);
    assert.equal(custom.annualSavingsEgp, 20_410);
  });

  it('computes net profit, return-rate loss, break-even, and suggested 30% margin price', () => {
    const prof = computeProductProfitability({
      productCost: 300,
      packagingCost: 20,
      shippingCost: 60,
      adCostPerOrder: 90,
      returnRatePercent: 10,
      sellingPrice: 700,
    });
    assert.equal(prof.totalDirectCost, 470);
    assert.equal(prof.returnLossPerOrder, 15);
    assert.equal(prof.netProfitPerOrder, 215);
    assert.equal(prof.breakEvenPrice, 485);
    assert.equal(prof.isProfitable, true);
    assert.ok(prof.suggestedPrice30Margin >= 690);
  });

  it('builds 7-day launch plan, Egyptian seasonal calendar, and WhatsApp order messages', () => {
    const plan = buildSevenDayLaunchPlan({
      brandName: 'مافي باجز',
      storeUrl: 'https://mavie.swiftstore.site',
      couponCode: 'MAVIE10',
    });
    assert.equal(plan.length, 7);
    assert.ok(plan[0].copyTextAr.includes('مافي باجز'));
    assert.ok(plan[2].copyTextAr.includes('MAVIE10'));
    assert.equal(EGYPT_SEASONAL_CALENDAR.length, 4);

    const msg = buildOrderStatusWhatsAppMessage({
      orderCode: 'SW-102',
      customerName: 'منى',
      brandName: 'نورا ستوديو',
      status: 'shipped',
      totalFormatted: '850 ج.م',
      storeUrl: 'https://noura.swiftstore.site',
      lang: 'ar',
    });
    assert.ok(msg.includes('#SW-102'));
    assert.ok(msg.includes('خرج للشحن'));

    const href = buildOrderStatusWhatsAppHref('01012345678', msg);
    assert.ok(href && href.startsWith('https://wa.me/201012345678?text='));
  });
});
