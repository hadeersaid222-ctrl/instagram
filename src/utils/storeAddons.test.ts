import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { filterStoreAddons, STORE_ADDONS, toggleStoreAddonList } from './storeAddons.ts';

describe('Store Add-ons Marketplace helpers', () => {
  it('defines all 10 requested store add-ons with Arabic copy and pricing', () => {
    assert.equal(STORE_ADDONS.length, 10);
    const ids = new Set(STORE_ADDONS.map((a) => a.id));
    assert.ok(ids.has('instapay_wallet'));
    assert.ok(ids.has('online_payments'));
    assert.ok(ids.has('bosta_shipping'));
    assert.ok(ids.has('custom_domain'));
    assert.ok(ids.has('manual_orders'));
    assert.ok(ids.has('customer_order_email'));
    assert.ok(ids.has('merchant_order_email'));
    assert.ok(ids.has('merchant_order_whatsapp'));
    assert.ok(ids.has('remove_branding'));
    assert.ok(ids.has('ai_assistants_mcp'));
  });

  it('filters add-ons by Arabic and English search queries', () => {
    const payResults = filterStoreAddons(STORE_ADDONS, 'دفع');
    assert.ok(payResults.some((a) => a.id === 'instapay_wallet'));
    assert.ok(payResults.some((a) => a.id === 'online_payments'));

    const shipResults = filterStoreAddons(STORE_ADDONS, 'بوسطة');
    assert.equal(shipResults.length, 1);
    assert.equal(shipResults[0].id, 'bosta_shipping');

    const mailResults = filterStoreAddons(STORE_ADDONS, 'بريد');
    assert.equal(mailResults.length, 2);

    const aiResults = filterStoreAddons(STORE_ADDONS, 'chatgpt');
    assert.equal(aiResults.length, 1);
    assert.equal(aiResults[0].id, 'ai_assistants_mcp');
  });

  it('toggles add-ons cleanly without mutating the source array', () => {
    const initial = ['customer_order_email'];
    const added = toggleStoreAddonList(initial, 'bosta_shipping');
    assert.equal(added.added, true);
    assert.deepEqual(added.nextEnabled, ['customer_order_email', 'bosta_shipping']);
    assert.deepEqual(initial, ['customer_order_email']);

    const removed = toggleStoreAddonList(added.nextEnabled, 'customer_order_email');
    assert.equal(removed.added, false);
    assert.deepEqual(removed.nextEnabled, ['bosta_shipping']);
  });
});
