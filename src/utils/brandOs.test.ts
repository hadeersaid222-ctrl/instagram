import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAffiliateCommission,
  calculateGroupBuyPrice,
  calculateOutfitBundle,
  evaluateBuyerTrustScore,
  evaluateOffer,
  findProductByLiveCode,
  formatLiveTimer,
  sanitizeAffiliateCode,
} from './brandOs.ts';
import type { Product } from '../types/store.ts';

describe('Brand OS Helpers', () => {
  it('evaluates neutral trust score for new buyers', () => {
    const res = evaluateBuyerTrustScore('01012345678', []);
    assert.equal(res.tier, 'neutral');
    assert.equal(res.requireDeposit, false);
    assert.equal(res.score, 75);
  });

  it('flags repeat cancellers as high_risk requiring deposit', () => {
    const res = evaluateBuyerTrustScore('01099887766', [
      { customerPhone: '+201099887766', status: 'cancelled' },
      { customerPhone: '01099887766', status: 'cancelled' },
    ]);
    assert.equal(res.tier, 'high_risk');
    assert.equal(res.requireDeposit, true);
    assert.equal(res.cancelled, 2);
  });

  it('rewards repeat delivered buyers as trusted', () => {
    const res = evaluateBuyerTrustScore('01122334455', [
      { customerPhone: '01122334455', status: 'delivered' },
      { customerPhone: '+20 112 233 4455', status: 'delivered' },
    ]);
    assert.equal(res.tier, 'trusted');
    assert.equal(res.requireDeposit, false);
    assert.ok(res.score >= 90);
  });

  it('evaluates smart bargaining offers accurately', () => {
    const accepted = evaluateOffer(1000, 800, 75);
    assert.equal(accepted.status, 'accepted');
    assert.equal(accepted.finalPrice, 800);

    const counter = evaluateOffer(1000, 500, 75);
    assert.equal(counter.status, 'counter');
    assert.ok((counter.counterPrice ?? 0) >= 750 && (counter.counterPrice ?? 0) <= 1000);

    const invalid = evaluateOffer(1000, -10, 75);
    assert.equal(invalid.status, 'invalid');
  });

  it('calculates group buy discounts and savings', () => {
    const g = calculateGroupBuyPrice(500, 20);
    assert.equal(g.groupPrice, 400);
    assert.equal(g.savings, 100);
  });

  it('calculates outfit bundle totals safely ignoring null prices', () => {
    const b = calculateOutfitBundle([{ price: 400 }, { price: 600 }, { price: null }], 15);
    assert.equal(b.regularTotal, 1000);
    assert.equal(b.savings, 150);
    assert.equal(b.finalTotal, 850);
  });

  it('calculates affiliate commission and sanitizes codes', () => {
    assert.equal(calculateAffiliateCommission(1250, 10), 125);
    assert.equal(sanitizeAffiliateCode(' sara beauty! '), 'SARABEAUTY');
  });

  it('formats live commerce timers and finds products by #code', () => {
    assert.equal(formatLiveTimer(300), '05:00');
    assert.equal(formatLiveTimer(65), '01:05');

    const mockProducts = [
      { id: 'p1', name: 'A' },
      { id: 'p2', name: 'B' },
    ] as Product[];
    assert.equal(findProductByLiveCode(mockProducts, '#2')?.product.id, 'p2');
    assert.equal(findProductByLiveCode(mockProducts, '01')?.product.id, 'p1');
    assert.equal(findProductByLiveCode(mockProducts, '#9'), null);
  });
});
