import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildWhatsAppOrderMessage,
  calcAddonsTotal,
  calculateOrderTotals,
  DEFAULT_COMMERCE_CONFIG,
  getShippingFee,
  normalizePhoneForMatch,
  parseProductsCsv,
  resolveShippingZone,
  sanitizePixelId,
  validateCoupon,
} from './commerce.ts';

test('resolveShippingZone maps Arabic and English Egyptian governorates accurately', () => {
  assert.equal(resolveShippingZone('القاهرة'), 'cairo_giza');
  assert.equal(resolveShippingZone('Giza'), 'cairo_giza');
  assert.equal(resolveShippingZone('الإسكندرية'), 'alexandria');
  assert.equal(resolveShippingZone('الدقهلية (المنصورة)'), 'delta_canal');
  assert.equal(resolveShippingZone('الأقصر'), 'upper_sinai');
});

test('getShippingFee applies free shipping threshold accurately', () => {
  assert.equal(getShippingFee(DEFAULT_COMMERCE_CONFIG, 'cairo_giza', 400), 50);
  assert.equal(getShippingFee(DEFAULT_COMMERCE_CONFIG, 'upper_sinai', 400), 95);
  assert.equal(getShippingFee(DEFAULT_COMMERCE_CONFIG, 'upper_sinai', 1500), 0);
  assert.equal(getShippingFee(DEFAULT_COMMERCE_CONFIG, 'cairo_giza', 0), 0);
});

test('validateCoupon supports percent and fixed discounts with minOrder checks', () => {
  const ok = validateCoupon(DEFAULT_COMMERCE_CONFIG, 'welcome10', 500);
  assert.equal(ok.valid, true);
  assert.equal(ok.discount, 50);

  const tooLow = validateCoupon(DEFAULT_COMMERCE_CONFIG, 'WELCOME10', 100);
  assert.equal(tooLow.valid, false);
  assert.equal(tooLow.reason, 'min_order');

  const missing = validateCoupon(DEFAULT_COMMERCE_CONFIG, 'NOPE', 500);
  assert.equal(missing.valid, false);
  assert.equal(missing.reason, 'not_found');

  const fixedCfg = {
    ...DEFAULT_COMMERCE_CONFIG,
    coupons: [{ code: 'SAVE100', type: 'fixed' as const, value: 100, active: true }],
  };
  assert.equal(validateCoupon(fixedCfg, 'save100', 80).discount, 80);
});

test('calculateOrderTotals computes subtotal, discount, shipping, and total', () => {
  const res = calculateOrderTotals({
    config: DEFAULT_COMMERCE_CONFIG,
    zone: 'alexandria',
    subtotal: 1000,
    couponCode: 'WELCOME10',
  });
  assert.equal(res.subtotal, 1000);
  assert.equal(res.discountAmount, 100);
  assert.equal(res.shippingFee, 65);
  assert.equal(res.total, 965);
  assert.equal(res.appliedCoupon, 'WELCOME10');
});

test('sanitizePixelId strips non-digits and rejects invalid lengths', () => {
  assert.equal(sanitizePixelId('123456789012345'), '123456789012345');
  assert.equal(sanitizePixelId('<script>alert(1)</script>'), '');
  assert.equal(sanitizePixelId('123'), '');
});

test('normalizePhoneForMatch normalizes local 01x and +20 numbers consistently', () => {
  assert.equal(normalizePhoneForMatch('0100 555 0141'), normalizePhoneForMatch('+201005550141'));
});

test('parseProductsCsv handles Arabic headers, quoted commas, and variations', () => {
  const csv = [
    'الاسم,السعر,القسم,المقاسات,الوصف',
    '"قميص كتان أبيض",650,ملابس,"S|M|L|XL","خامة كتان صيفي مريحة"',
    'شنطة جلد طبيعي,1200,شنط,أسود/جملي,تقفيل ممتاز',
  ].join('\n');
  const parsed = parseProductsCsv(csv, 'EGP');
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.products.length, 2);
  assert.equal(parsed.products[0].name, 'قميص كتان أبيض');
  assert.equal(parsed.products[0].price, 650);
  assert.deepEqual(parsed.products[0].variations, ['S', 'M', 'L', 'XL']);
  assert.deepEqual(parsed.products[1].variations, ['أسود', 'جملي']);
});

test('buildWhatsAppOrderMessage formats complete Arabic order summary and calcAddonsTotal sums cleanly', () => {
  const msg = buildWhatsAppOrderMessage(
    {
      id: 'ord-1',
      orderCode: 'SW-1001',
      projectId: 'p1',
      storeSlug: 'demo',
      customerName: 'أحمد سامي',
      customerPhone: '01001234567',
      governorate: 'القاهرة',
      shippingZone: 'cairo_giza',
      address: 'مدينة نصر',
      paymentMethod: 'cod',
      items: [{ productId: '1', name: 'تيشيرت أساسي', variant: 'L', qty: 2, unitPrice: 350 }],
      subtotal: 700,
      shippingFee: 50,
      discountAmount: 70,
      couponCode: 'WELCOME10',
      total: 680,
      currency: 'EGP',
      status: 'new',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    'نورا',
    true
  );
  assert.match(msg, /SW-1001/);
  assert.match(msg, /الدفع عند الاستلام/);
  assert.match(msg, /680 ج\.م/);

  assert.equal(calcAddonsTotal(['custom_domain', 'remove_branding'], 'EGP'), 1000);
  assert.equal(calcAddonsTotal(['custom_domain', 'remove_branding'], 'USD'), 23);
});
