import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReadinessShareText,
  buildReadinessWhatsAppHref,
  buildReferralShareUrl,
  generatePartnerCode,
  MIGRATION_HIGHLIGHTS,
  PARTNER_COMMISSION_PERCENT,
  sanitizeReferralCode,
} from './marketingGrowth.ts';

describe('marketingGrowth helpers', () => {
  it('generates clean uppercase referral codes for Arabic and English partner names', () => {
    const enCode = generatePartnerCode('Ahmed Hassan', 'k9p');
    assert.equal(enCode, 'AHMEDH-K9P');

    const arCode = generatePartnerCode('سارة للتسويق', '4ab');
    assert.equal(arCode, 'SWIFT-4AB');

    assert.equal(sanitizeReferralCode(' my-code!@# '), 'MY-CODE');
    assert.equal(PARTNER_COMMISSION_PERCENT, 20);
  });

  it('builds safe referral share links and WhatsApp share URLs', () => {
    const refUrl = buildReferralShareUrl('https://swiftstore.site/', 'ahmed-k9p');
    assert.equal(refUrl, 'https://swiftstore.site/?ref=AHMED-K9P');

    const text = buildReadinessShareText({
      handle: '@noura.studio',
      score: 88,
      levelAr: 'جاهز للانطلاق الفوري',
      levelEn: 'Ready to Launch',
      lang: 'ar',
      origin: 'https://swiftstore.site',
    });
    assert.ok(text.includes('88/100'));
    assert.ok(text.includes('@noura.studio'));

    const waHref = buildReadinessWhatsAppHref(text);
    assert.ok(waHref.startsWith('https://wa.me/?text='));
    assert.equal(MIGRATION_HIGHLIGHTS.length, 5);
  });
});
