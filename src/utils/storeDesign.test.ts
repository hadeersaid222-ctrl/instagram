import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultStoreDesign,
  deriveBrandColorTokens,
  getContrastRatio,
  normalizeHex,
  sanitizeCustomCss,
  sanitizeStoreDesign,
} from './storeDesign';

describe('storeDesign', () => {
  it('computes accurate WCAG contrast ratio for #262626 on white (~15.1:1)', () => {
    const tokens = deriveBrandColorTokens('#262626');
    assert.equal(tokens.primary, '#262626');
    assert.equal(tokens.buttonText, '#FFFFFF');
    assert.equal(tokens.contrastRatio, 15.1);
    assert.ok(tokens.tint.startsWith('#'));
    assert.ok(tokens.darker.startsWith('#'));
  });

  it('switches button text to dark for very light brand colors', () => {
    const tokens = deriveBrandColorTokens('#FDE047');
    assert.equal(tokens.buttonText, '#111111');
    assert.ok(getContrastRatio('#FDE047', '#111111') > 10);
  });

  it('normalizes 3-digit hex and falls back safely', () => {
    assert.equal(normalizeHex('#000'), '#000000');
    assert.equal(normalizeHex('not-a-color', '#1D4ED8'), '#1D4ED8');
  });

  it('sanitizes custom CSS by removing external urls, imports, and style tags', () => {
    const dirty =
      '</style><style>@import url("https://evil.com/x.css"); .btn { background: url(https://evil.com/a.png); color: red; behavior: url(x); }';
    const clean = sanitizeCustomCss(dirty);
    assert.ok(!clean.includes('@import'));
    assert.ok(!clean.includes('url('));
    assert.ok(!clean.includes('</style>'));
    assert.ok(clean.includes('color: red;'));
  });

  it('sanitizes StoreDesignConfig safely with defaults for invalid enums', () => {
    const fallback = createDefaultStoreDesign('#047857');
    const clean = sanitizeStoreDesign(
      {
        primaryColor: '#be123c',
        headerLayout: 'floating_pill',
        cardStyle: 'invalid_card',
        storeMood: 'night',
        footerLayout: 'big_name',
        bodyFont: 'Cairo',
        headingFont: 'Amiri',
        imageRatio: 'portrait_3_4',
        showAnnouncement: false,
      },
      fallback
    );
    assert.equal(clean.primaryColor, '#BE123C');
    assert.equal(clean.headerLayout, 'floating_pill');
    assert.equal(clean.cardStyle, fallback.cardStyle);
    assert.equal(clean.storeMood, 'night');
    assert.equal(clean.footerLayout, 'big_name');
    assert.equal(clean.bodyFont, 'Cairo');
    assert.equal(clean.headingFont, 'Amiri');
    assert.equal(clean.imageRatio, 'portrait_3_4');
    assert.equal(clean.showAnnouncement, false);
  });
});
