import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLoyaltyBalance,
  calculateTieredBundlePrice,
  convertPriceForMarket,
  getStockBadge,
} from './salesBoosters.ts';
import type { StoreOrder } from '../types/store.ts';

test('calculateTieredBundlePrice applies percent savings accurately', () => {
  const twoPack = calculateTieredBundlePrice(400, {
    qty: 2,
    discountPercent: 10,
    labelAr: 'قطعتين',
    labelEn: '2 Pieces',
  });
  assert.equal(twoPack.regularTotal, 800);
  assert.equal(twoPack.finalTotal, 720);
  assert.equal(twoPack.savings, 80);
  assert.equal(twoPack.effectiveUnitPrice, 360);
});

test('calculateLoyaltyBalance ignores cancelled orders and matches normalized Egyptian phone', () => {
  const orders: StoreOrder[] = [
    {
      id: '1',
      orderCode: 'SW-1',
      projectId: 'p',
      storeSlug: 's',
      customerName: 'A',
      customerPhone: '+201012345678',
      governorate: 'القاهرة',
      shippingZone: 'cairo_giza',
      address: 'addr',
      paymentMethod: 'cod',
      items: [],
      subtotal: 1000,
      shippingFee: 50,
      discountAmount: 0,
      total: 1050,
      currency: 'EGP',
      status: 'delivered',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '2',
      orderCode: 'SW-2',
      projectId: 'p',
      storeSlug: 's',
      customerName: 'A',
      customerPhone: '01012345678',
      governorate: 'القاهرة',
      shippingZone: 'cairo_giza',
      address: 'addr',
      paymentMethod: 'cod',
      items: [],
      subtotal: 500,
      shippingFee: 50,
      discountAmount: 0,
      total: 550,
      currency: 'EGP',
      status: 'cancelled',
      createdAt: '',
      updatedAt: '',
    },
  ];
  const res = calculateLoyaltyBalance(orders, '01012345678', 10, 1);
  assert.equal(res.deliveredOrders, 1);
  assert.equal(res.pointsEarned, 105);
  assert.equal(res.creditValue, 105);
});

test('getStockBadge shows urgency, preorder, and out-of-stock labels cleanly', () => {
  assert.equal(getStockBadge({ availability: 'in_stock', stockQty: 3 }, true).text, 'باقي 3 قطع فقط');
  assert.equal(getStockBadge({ availability: 'preorder', stockQty: 0 }, true).text, 'حجز مسبق متاح');
  assert.equal(getStockBadge({ availability: 'out_of_stock', stockQty: 0 }, true).text, 'نفدت الكمية');
  assert.equal(getStockBadge({ availability: 'in_stock', stockQty: 20 }, true).show, false);
});

test('convertPriceForMarket converts EGP to SAR and AED cleanly and preserves null', () => {
  const sar = convertPriceForMarket(1000, 'EGP', 'SA');
  assert.equal(sar.currency, 'SAR');
  assert.equal(sar.amount, 75);
  const aed = convertPriceForMarket(1000, 'EGP', 'AE');
  assert.equal(aed.currency, 'AED');
  assert.equal(aed.amount, 73);
  const empty = convertPriceForMarket(null, 'EGP', 'SA');
  assert.equal(empty.amount, null);
});
