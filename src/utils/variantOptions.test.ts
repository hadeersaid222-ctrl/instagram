import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  countProductsUsingOption,
  createDefaultVariantOptions,
  parseBulkOptionValues,
  sanitizeHexColor,
  sanitizeVariantOptions,
} from './variantOptions';
import type { Product } from '../types/store';

describe('variantOptions', () => {
  it('creates default Color and Size options', () => {
    const defaults = createDefaultVariantOptions();
    assert.equal(defaults.length, 2);
    assert.equal(defaults[0].name, 'اللون');
    assert.equal(defaults[0].displayType, 'color');
    assert.equal(defaults[1].name, 'المقاس');
    assert.equal(defaults[1].displayType, 'buttons');
    assert.ok(defaults[0].values.every((v) => Boolean(v.colorHex)));
  });

  it('sanitizes hex colors and deduplicates options & values', () => {
    assert.equal(sanitizeHexColor('#abc'), '#AABBCC');
    assert.equal(sanitizeHexColor('bad'), undefined);

    const clean = sanitizeVariantOptions([
      {
        id: 'c1',
        name: 'اللون',
        displayType: 'color',
        values: [
          { id: '1', label: 'أسود', colorHex: '#000' },
          { id: '2', label: 'أسود', colorHex: '#fff' },
          { id: '3', label: 'أحمر', colorHex: 'invalid' },
        ],
      },
      { id: 'c2', name: 'اللون', displayType: 'buttons', values: [] },
    ]);
    assert.equal(clean.length, 1);
    assert.equal(clean[0].values.length, 2);
    assert.equal(clean[0].values[0].colorHex, '#000000');
    assert.equal(clean[0].values[1].colorHex, '#262626');
  });

  it('parses bulk Arabic/English comma-separated values with preset color detection', () => {
    const res = parseBulkOptionValues('أسود، أبيض, أخضر, أسود', 'color', []);
    assert.equal(res.length, 3);
    assert.equal(res[0].colorHex, '#111827');
    assert.equal(res[1].colorHex, '#FFFFFF');
  });

  it('counts products using an option accurately', () => {
    const defaults = createDefaultVariantOptions();
    const products: Product[] = [
      {
        id: 'p1',
        name: 'قميص',
        description: '',
        price: 300,
        currency: 'EGP',
        category: 'ملابس',
        sku: 'S1',
        availability: 'in_stock',
        images: [],
        variations: ['L', 'أسود'],
      },
      {
        id: 'p2',
        name: 'فستان',
        description: '',
        price: 500,
        currency: 'EGP',
        category: 'ملابس',
        sku: 'S2',
        availability: 'in_stock',
        images: [],
        variations: ['M'],
      },
    ];
    assert.equal(countProductsUsingOption(defaults[0], products), 1); // اللون
    assert.equal(countProductsUsingOption(defaults[1], products), 2); // المقاس
  });
});
