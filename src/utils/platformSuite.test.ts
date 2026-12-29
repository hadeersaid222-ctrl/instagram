import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBackInStockWhatsAppUrl,
  calculateCustomBoxTotal,
  calculateFreeGiftProgress,
  calculateInstallmentSplit,
  DEFAULT_DIY_SECTIONS,
  findReorderCandidates,
  generateGiftCardCode,
  moveSectionOrder,
  recommendProductFromQuiz,
} from './platformSuite.ts';
import type { Product, StoreOrder } from '../types/store.ts';

describe('Platform Suite Helpers', () => {
  it('reorders DIY sections safely up and down', () => {
    const movedDown = moveSectionOrder(DEFAULT_DIY_SECTIONS, 0, 'down');
    assert.equal(movedDown[1].id, DEFAULT_DIY_SECTIONS[0].id);
    const sameTop = moveSectionOrder(DEFAULT_DIY_SECTIONS, 0, 'up');
    assert.equal(sameTop[0].id, DEFAULT_DIY_SECTIONS[0].id);
  });

  it('splits prices into 3 or 4 BNPL installments cleanly', () => {
    const four = calculateInstallmentSplit(1000, 4);
    assert.equal(four.count, 4);
    assert.equal(four.monthlyAmount, 250);
    const three = calculateInstallmentSplit(1000, 3);
    assert.equal(three.count, 3);
    assert.equal(three.monthlyAmount, 334);
    assert.equal(calculateInstallmentSplit(null, 4).monthlyAmount, 0);
  });

  it('calculates free gift progress bar accurately', () => {
    const partial = calculateFreeGiftProgress(600, 1000);
    assert.equal(partial.unlocked, false);
    assert.equal(partial.remaining, 400);
    assert.equal(partial.percent, 60);
    const done = calculateFreeGiftProgress(1200, 1000);
    assert.equal(done.unlocked, true);
    assert.equal(done.percent, 100);
  });

  it('calculates Build Your Own Box discount only once box size is met', () => {
    const locked = calculateCustomBoxTotal([{ price: 300 }, { price: 300 }], 3, 20);
    assert.equal(locked.unlocked, false);
    assert.equal(locked.remainingItems, 1);
    assert.equal(locked.savings, 0);

    const unlocked = calculateCustomBoxTotal([{ price: 300 }, { price: 300 }, { price: 400 }], 3, 20);
    assert.equal(unlocked.unlocked, true);
    assert.equal(unlocked.regularTotal, 1000);
    assert.equal(unlocked.savings, 200);
    assert.equal(unlocked.finalTotal, 800);
  });

  it('recommends product from quiz by budget and goal', () => {
    const products = [
      { id: 'low', price: 250 },
      { id: 'mid', price: 650 },
      { id: 'high', price: 1500 },
    ] as Product[];
    assert.equal(recommendProductFromQuiz(products, { budget: 'low', goal: 'daily' })?.id, 'low');
    assert.equal(recommendProductFromQuiz(products, { budget: 'high', goal: 'premium' })?.id, 'high');
    assert.equal(recommendProductFromQuiz(products, { budget: 'mid', goal: 'gift' })?.id, 'mid');
  });

  it('generates gift card code and back-in-stock WhatsApp link', () => {
    const code = generateGiftCardCode('SWIFT');
    assert.ok(code.startsWith('SWIF-'));
    const url = buildBackInStockWhatsAppUrl(
      { customerPhone: '01012345678', productName: 'Vitamin C Serum' },
      'https://example.com',
      'Noura',
      true
    );
    assert.ok(url.startsWith('https://wa.me/201012345678?text='));
  });

  it('deduplicates reorder candidates by normalized phone and skips cancelled', () => {
    const orders = [
      {
        id: '1',
        orderCode: 'SW-1',
        customerName: 'Mona',
        customerPhone: '01011223344',
        status: 'delivered',
        items: [{ productId: 'p1', name: 'Serum', variant: '', qty: 1, unitPrice: 500 }],
        createdAt: new Date(Date.now() - 35 * 86400000).toISOString(),
      },
      {
        id: '2',
        orderCode: 'SW-2',
        customerName: 'Mona',
        customerPhone: '+201011223344',
        status: 'delivered',
        items: [{ productId: 'p1', name: 'Cream', variant: '', qty: 1, unitPrice: 400 }],
        createdAt: new Date(Date.now() - 40 * 86400000).toISOString(),
      },
      {
        id: '3',
        orderCode: 'SW-3',
        customerName: 'Ali',
        customerPhone: '01199887766',
        status: 'cancelled',
        items: [],
        createdAt: new Date(Date.now() - 50 * 86400000).toISOString(),
      },
    ] as unknown as StoreOrder[];

    const list = findReorderCandidates(orders, 'https://example.com', 'Noura', 14, true);
    assert.equal(list.length, 1);
    assert.equal(list[0].customerName, 'Mona');
    assert.ok(list[0].daysSinceOrder >= 35);
  });
});
