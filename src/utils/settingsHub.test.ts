import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatPricePreview,
  getPaymentStatusLabel,
  getShippingBadgeLabel,
  hasActivePaymentMethod,
  isValidEmail,
  isValidHttpUrl,
  sanitizeTeamMembers,
} from './settingsHub.ts';

describe('settingsHub helpers', () => {
  it('formats price previews cleanly across formats', () => {
    assert.equal(formatPricePreview(450, 'EGP', 'symbol_after', 'ar'), '450 ج.م');
    assert.equal(formatPricePreview(450, 'USD', 'symbol_before', 'en'), '$ 450');
    assert.equal(formatPricePreview(1200, 'AED', 'code', 'ar'), '1,200 AED');
  });

  it('computes payment and shipping status pills accurately', () => {
    assert.equal(hasActivePaymentMethod({}), true);
    assert.equal(hasActivePaymentMethod({ codEnabled: false, partialCodEnabled: false, instapayEnabled: false, vodafoneCashEnabled: false }), false);
    assert.deepEqual(getPaymentStatusLabel({ codEnabled: true }, 'ar'), { label: 'مفعّل', active: true });
    assert.deepEqual(getPaymentStatusLabel({ codEnabled: false }, 'ar'), { label: 'متوقف', active: false });
    assert.deepEqual(getShippingBadgeLabel(500, 'ar'), { label: 'شحن مجاني', isFreeShipping: true });
    assert.deepEqual(getShippingBadgeLabel(0, 'ar'), { label: 'حسب المنطقة', isFreeShipping: false });
  });

  it('validates emails and http(s) URLs safely', () => {
    assert.equal(isValidEmail(''), true);
    assert.equal(isValidEmail('orders@swiftstore.app'), true);
    assert.equal(isValidEmail('not-an-email'), false);
    assert.equal(isValidHttpUrl(''), true);
    assert.equal(isValidHttpUrl('https://maps.google.com/?q=cairo'), true);
    assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
  });

  it('sanitizes team members and deduplicates emails', () => {
    const out = sanitizeTeamMembers([
      { name: 'Ahmed', email: 'Ahmed@Example.com', role: 'orders_agent' },
      { name: 'Duplicate', email: 'ahmed@example.com', role: 'owner' },
      { name: 'Invalid', email: 'bad-email', role: 'catalog_manager' },
      { name: 'Sara', email: 'sara@example.com', role: 'unknown_role' },
    ]);
    assert.equal(out.length, 2);
    assert.equal(out[0].email, 'ahmed@example.com');
    assert.equal(out[0].role, 'orders_agent');
    assert.equal(out[1].role, 'orders_agent');
  });
});
