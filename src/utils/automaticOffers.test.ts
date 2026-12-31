import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOfferPerformance,
  evaluateAutomaticOffers,
  formatOfferSummary,
  sanitizeAutomaticOffers,
  syncFreeShippingThresholdFromOffers,
} from './automaticOffers';
import type { AutomaticOffer, StoreOrder } from '../types/store';

describe('automaticOffers', () => {
  it('sanitizes offers and enforces bounds', () => {
    const clean = sanitizeAutomaticOffers([
      {
        id: 'o1',
        title: 'عرض قطعتين',
        type: 'bundle_qty',
        minQty: 1, // clamped to 2
        rewardType: 'fixed_total',
        rewardValue: 449,
      },
      {
        id: 'o2',
        title: 'خصم السلة',
        type: 'cart_threshold',
        minSubtotal: 500,
        rewardType: 'percent',
        rewardValue: 150, // clamped to 100
      },
      { id: 'bad', title: '', type: 'cart_threshold', rewardType: 'percent', rewardValue: 10 },
    ]);
    assert.equal(clean.length, 2);
    assert.equal(clean[0].minQty, 2);
    assert.equal(clean[1].rewardValue, 100);
  });

  it('evaluates bundle_qty fixed total, cart_threshold, and free_shipping accurately', () => {
    const offers: AutomaticOffer[] = [
      {
        id: 'b1',
        title: 'قطعتين بـ 449',
        type: 'bundle_qty',
        active: true,
        minQty: 2,
        rewardType: 'fixed_total',
        rewardValue: 449,
        scope: 'all',
        updatedAt: '',
      },
      {
        id: 'f1',
        title: 'شحن مجاني فوق 400',
        type: 'free_shipping',
        active: true,
        minSubtotal: 400,
        rewardType: 'fixed_off',
        rewardValue: 0,
        updatedAt: '',
      },
    ];
    const evalRes = evaluateAutomaticOffers(
      offers,
      [{ productId: 'p1', unitPrice: 249, qty: 2 }],
      498
    );
    assert.equal(evalRes.discountAmount, 49);
    assert.equal(evalRes.freeShippingUnlocked, true);
    assert.equal(evalRes.appliedOfferTitles.length, 2);
  });

  it('evaluates bogo discounting the cheapest item', () => {
    const offers: AutomaticOffer[] = [
      {
        id: 'bogo1',
        title: 'اشترِ 2 والثالثة خصم 50%',
        type: 'bogo',
        active: true,
        minQty: 2,
        rewardType: 'percent',
        rewardValue: 50,
        scope: 'all',
        updatedAt: '',
      },
    ];
    const res = evaluateAutomaticOffers(
      offers,
      [
        { productId: 'p1', unitPrice: 500, qty: 2 },
        { productId: 'p2', unitPrice: 200, qty: 1 },
      ],
      1200
    );
    assert.equal(res.discountAmount, 100); // 50% of cheapest (200)
  });

  it('syncs freeShippingThreshold from lowest active free_shipping offer and computes performance', () => {
    const offers: AutomaticOffer[] = [
      {
        id: 's1',
        title: 'شحن مجاني 600',
        type: 'free_shipping',
        active: true,
        minSubtotal: 600,
        rewardType: 'fixed_off',
        rewardValue: 0,
        updatedAt: '',
      },
      {
        id: 's2',
        title: 'شحن مجاني 450',
        type: 'free_shipping',
        active: true,
        minSubtotal: 450,
        rewardType: 'fixed_off',
        rewardValue: 0,
        updatedAt: '',
      },
    ];
    assert.equal(syncFreeShippingThresholdFromOffers(offers, 1000), 450);
    assert.ok(formatOfferSummary(offers[1]).includes('450'));

    const orders: StoreOrder[] = [
      {
        id: 'ord1',
        orderCode: 'SW-1',
        projectId: 'p1',
        storeSlug: 's',
        customerName: 'Mona',
        customerPhone: '0100',
        governorate: 'Cairo',
        shippingZone: 'cairo_giza',
        address: 'A',
        paymentMethod: 'cod',
        items: [{ productId: 'p1', name: 'X', variant: '', qty: 2, unitPrice: 300 }],
        subtotal: 600,
        shippingFee: 0,
        discountAmount: 0,
        total: 600,
        currency: 'EGP',
        status: 'confirmed',
        createdAt: '',
        updatedAt: '',
      },
    ];
    const perf = computeOfferPerformance(offers[1], orders);
    assert.equal(perf.matchedOrders, 1);
    assert.equal(perf.attributedRevenue, 600);
  });
});
