import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Product } from '../types/store.ts';
import {
  autoMapColumns,
  buildImportTemplateCsv,
  detectImportPlatform,
  normalizeRowsToProducts,
  parseDelimitedText,
  parsePriceValue,
  parseShopifyJsonCatalog,
  parseWooCommerceStoreApiCatalog,
  stripHtmlToText,
  validateImportStoreUrl,
} from './productImport.ts';

const EXISTING: Product[] = [
  {
    id: 'p-1',
    name: 'Classic Black Bag',
    description: '',
    price: 900,
    currency: 'EGP',
    category: 'Bags',
    sku: 'BAG-01',
    availability: 'in_stock',
    images: [],
    variations: [],
  },
];

describe('productImport helpers', () => {
  it('parses UTF-8 BOM, quoted multiline values, and Arabic headers in CSV/semicolon exports', () => {
    const csv = '\uFEFFاسم المنتج;السعر;الوصف;الصور\n"هودي قطن أوفر سايز";"١٬٢٥٠ جنيه";"خامة تقيلة\nمريحة جدا";"https://cdn.example.com/1.jpg, https://cdn.example.com/2.jpg"';
    const parsed = parseDelimitedText(csv);
    assert.deepEqual(parsed.headers, ['اسم المنتج', 'السعر', 'الوصف', 'الصور']);
    assert.equal(parsed.rows.length, 1);

    const mapping = autoMapColumns(parsed.headers);
    assert.equal(mapping.name, 'اسم المنتج');
    assert.equal(mapping.price, 'السعر');
    assert.equal(mapping.images, 'الصور');

    const products = normalizeRowsToProducts(parsed.rows, mapping, 'easy_orders');
    assert.equal(products.length, 1);
    assert.equal(products[0].price, 1250);
    assert.equal(products[0].images.length, 2);
    assert.ok(products[0].description.includes('مريحة جدا'));
  });

  it('auto-detects Shopify and groups continuation rows by Handle with variants and images', () => {
    const shopifyCsv = [
      'Handle,Title,Body (HTML),Type,Variant SKU,Variant Inventory Qty,Variant Price,Option1 Value,Image Src',
      'linen-shirt,Linen Shirt,<p>Pure <b>linen</b> shirt</p>,Apparel,LIN-1,5,650,M,https://cdn.shopify.com/a.jpg',
      'linen-shirt,,,,,3,650,L,https://cdn.shopify.com/b.jpg',
      'black-bag,Classic Black Bag,Duplicate test,Bags,BAG-01,2,950,,https://cdn.shopify.com/c.jpg',
    ].join('\n');

    const parsed = parseDelimitedText(shopifyCsv);
    const platform = detectImportPlatform(parsed.headers);
    assert.equal(platform, 'shopify');

    const mapping = autoMapColumns(parsed.headers);
    const products = normalizeRowsToProducts(parsed.rows, mapping, platform, EXISTING);
    assert.equal(products.length, 2);
    assert.equal(products[0].name, 'Linen Shirt');
    assert.equal(products[0].description, 'Pure linen shirt');
    assert.deepEqual(products[0].variations, ['M', 'L']);
    assert.equal(products[0].images.length, 2);
    assert.equal(products[0].stockQty, 8);
    assert.equal(products[1].duplicateOfId, 'p-1');
    assert.equal(products[1].selected, false);
  });

  it('detects WooCommerce CSV and parses prices and HTML safely', () => {
    const wooCsv = [
      'Name,Short description,Regular price,Categories,In stock?,Images,SKU',
      'Silk Scarf,<script>alert(1)</script><p>Soft silk</p>,420,Accessories > Scarves,1,https://example.com/s.jpg,SC-9',
    ].join('\n');

    const parsed = parseDelimitedText(wooCsv);
    assert.equal(detectImportPlatform(parsed.headers), 'woocommerce');
    const items = normalizeRowsToProducts(parsed.rows, autoMapColumns(parsed.headers), 'woocommerce');
    assert.equal(items.length, 1);
    assert.equal(items[0].category, 'Scarves');
    assert.equal(items[0].description, 'Soft silk');
    assert.equal(stripHtmlToText('<b>Hi</b>&nbsp;there'), 'Hi there');
    assert.equal(parsePriceValue('EGP 1,499.50'), 1499.5);
    assert.equal(parsePriceValue('١٬٢٠٠'), 1200);
  });

  it('parses Shopify JSON and WooCommerce Store API payloads cleanly', () => {
    const shopify = parseShopifyJsonCatalog({
      products: [
        {
          id: 10,
          title: 'Leather Wallet',
          body_html: '<p>Full grain</p>',
          product_type: 'Accessories',
          variants: [{ sku: 'WAL-1', price: '550.00', title: 'Brown' }],
          images: [{ src: 'https://cdn.shopify.com/w.jpg' }],
        },
      ],
    });
    assert.equal(shopify.length, 1);
    assert.equal(shopify[0].price, 550);
    assert.deepEqual(shopify[0].variations, ['Brown']);

    const woo = parseWooCommerceStoreApiCatalog([
      {
        id: 22,
        name: 'Amber Perfume',
        short_description: '<p>Warm scent</p>',
        prices: { price: '89900', currency_minor_unit: 2 },
        categories: [{ name: 'Perfume' }],
        images: [{ src: 'https://woo.example.com/p.jpg' }],
        is_in_stock: true,
        sku: 'PF-22',
      },
    ]);
    assert.equal(woo.length, 1);
    assert.equal(woo[0].price, 899);
    assert.equal(woo[0].category, 'Perfume');
  });

  it('builds valid UTF-8 template CSV and validates store URLs against SSRF', () => {
    const csv = buildImportTemplateCsv();
    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('هودي قطن أوفر سايز'));

    assert.equal(validateImportStoreUrl('http://localhost:3000').ok, false);
    assert.equal(validateImportStoreUrl('http://127.0.0.1/products.json').ok, false);
    assert.equal(validateImportStoreUrl('http://169.254.169.254/latest').ok, false);
    assert.equal(validateImportStoreUrl('http://192.168.1.5').ok, false);
    assert.equal(validateImportStoreUrl('javascript:alert(1)').ok, false);

    const okRes = validateImportStoreUrl('brand.myshopify.com');
    assert.equal(okRes.ok, true);
    if (okRes.ok) {
      assert.equal(okRes.origin, 'https://brand.myshopify.com');
    }
  });
});
