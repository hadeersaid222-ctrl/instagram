import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessOrderRisk,
  buildDraftProductsFromPosts,
  calculateNetProfitReport,
  calculatePartialCod,
  detectVerticalMode,
  estimateReferralRewards,
  matchCommentAutomation,
  pickUpsellProduct,
} from './growthSuite.ts';
import type { Product, StoreOrder } from '../types/store.ts';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    name: 'سيروم فيتامين سي',
    description: 'لإشراقة البشرة',
    price: 500,
    costPrice: 200,
    currency: 'EGP',
    category: 'عناية',
    sku: 'S1',
    availability: 'in_stock',
    images: [],
    variations: ['30ml'],
  },
  {
    id: 'p2',
    name: 'مرطب يومي خفيف',
    description: 'ترطيب عميق',
    price: 300,
    costPrice: 120,
    currency: 'EGP',
    category: 'عناية',
    sku: 'S2',
    availability: 'in_stock',
    images: [],
    variations: [],
  },
];

const sampleOrders: StoreOrder[] = [
  {
    id: 'o1',
    orderCode: 'SW-1001',
    projectId: 'proj-1',
    storeSlug: 'demo',
    customerName: 'أحمد',
    customerPhone: '01012345678',
    governorate: 'القاهرة',
    shippingZone: 'cairo_giza',
    address: 'مدينة نصر، شارع عباس العقاد، عمارة 12',
    paymentMethod: 'cod',
    items: [{ productId: 'p1', name: 'سيروم فيتامين سي', variant: '30ml', qty: 2, unitPrice: 500 }],
    subtotal: 1000,
    shippingFee: 50,
    discountAmount: 0,
    total: 1050,
    currency: 'EGP',
    status: 'delivered',
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-02T10:00:00Z',
  },
  {
    id: 'o2',
    orderCode: 'SW-1002',
    projectId: 'proj-1',
    storeSlug: 'demo',
    customerName: 'عميل ملغي',
    customerPhone: '01199998888',
    governorate: 'الإسكندرية',
    shippingZone: 'alexandria',
    address: 'سموحة',
    paymentMethod: 'cod',
    items: [{ productId: 'p2', name: 'مرطب يومي خفيف', variant: '', qty: 1, unitPrice: 300 }],
    subtotal: 300,
    shippingFee: 65,
    discountAmount: 0,
    total: 365,
    currency: 'EGP',
    status: 'cancelled',
    createdAt: '2026-12-03T10:00:00Z',
    updatedAt: '2026-12-04T10:00:00Z',
  },
];

test('calculatePartialCod splits shipping deposit cleanly from delivery balance', () => {
  const res = calculatePartialCod(750, 65);
  assert.equal(res.depositNow, 65);
  assert.equal(res.remainingOnDelivery, 685);

  const freeShip = calculatePartialCod(1600, 0);
  assert.equal(freeShip.depositNow, 50);
  assert.equal(freeShip.remainingOnDelivery, 1550);
});

test('assessOrderRisk flags repeat cancellations and rewards delivered history', () => {
  const repeatCancelled = assessOrderRisk(
    {
      customerPhone: '01199998888',
      address: 'سموحة',
      total: 400,
      paymentMethod: 'cod',
    },
    sampleOrders
  );
  assert.equal(repeatCancelled.level, 'medium');
  assert.ok(repeatCancelled.score >= 50);

  const trusted = assessOrderRisk(
    {
      customerPhone: '+201012345678',
      address: 'مدينة نصر، شارع عباس العقاد، عمارة 12 الدور الثالث',
      total: 900,
      paymentMethod: 'cod',
    },
    sampleOrders
  );
  assert.equal(trusted.level, 'low');
});

test('pickUpsellProduct chooses affordable complementary product with discount', () => {
  const bump = pickUpsellProduct(sampleProducts, ['p1'], 20);
  assert.ok(bump);
  assert.equal(bump!.product.id, 'p2');
  assert.equal(bump!.discountedPrice, 240);
});

test('calculateNetProfitReport computes realized sales, COGS, return loss, and ROAS accurately', () => {
  const report = calculateNetProfitReport({
    orders: sampleOrders,
    products: sampleProducts,
    adSpend: 200,
    returnCostPerOrder: 65,
  });
  assert.equal(report.totalOrders, 2);
  assert.equal(report.deliveredOrders, 1);
  assert.equal(report.cancelledOrders, 1);
  assert.equal(report.realizedSales, 1050);
  assert.equal(report.cogs, 400); // 2 * 200
  assert.equal(report.shippingAndReturns, 115); // 50 + 65
  assert.equal(report.netProfit, 335); // 1050 - 400 - 115 - 200
  assert.equal(report.roas, 5.25);
});

test('matchCommentAutomation matches Arabic keywords and injects product checkout link', () => {
  const res = matchCommentAutomation(
    'ممكن اعرف سعر المنتج؟',
    [
      {
        id: 'r1',
        keyword: 'سعر',
        productId: 'p1',
        replyTemplate: 'أهلاً! لينك {{product}} هنا: {{link}}',
        active: true,
      },
    ],
    sampleProducts,
    'https://swift.test/?preview=demo'
  );
  assert.equal(res.matched, true);
  if (res.matched) {
    assert.ok(res.dmReply.includes('سيروم فيتامين سي'));
    assert.ok(res.dmReply.includes('buy=p1'));
  }
});

test('buildDraftProductsFromPosts extracts Arabic-digit prices without hallucinating missing prices', () => {
  const drafts = buildDraftProductsFromPosts(
    'هودي أوفرسايز أسود قطن مبطن ٧٥٠ ج.م\n\nمنتج جديد قريباً بدون سعر محدد',
    'ملابس'
  );
  assert.equal(drafts.length, 2);
  assert.equal(drafts[0].suggestedPrice, 750);
  assert.equal(drafts[1].suggestedPrice, null);
});

test('detectVerticalMode and estimateReferralRewards classify accurately', () => {
  assert.equal(
    detectVerticalMode({ analysis: { businessCategory: 'مطعم وكافيه', brandName: 'Roast' } as never }),
    'restaurant_qr'
  );
  assert.equal(
    detectVerticalMode({ analysis: { businessCategory: 'عطور وهدايا', brandName: 'Musk' } as never }),
    'gift_store'
  );
  const reward = estimateReferralRewards(10, 150);
  assert.equal(reward.monthlyEgp, 1500);
  assert.equal(reward.yearlyEgp, 18000);
});
