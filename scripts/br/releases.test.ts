import { describe, it, expect } from 'vitest';
import { checkReleases } from './releases';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Part, Product, ProductParts } from '../../src/lib/br/types';

// Read from disk rather than through the app's catalog module, which this
// (Node) TypeScript project cannot resolve.
const read = <T>(file: string): T[] =>
  JSON.parse(
    readFileSync(join(import.meta.dirname, '..', '..', 'src', 'data', 'br', file), 'utf8'),
  ) as T[];
const PRODUCTS = read<Product>('products.json');
const PARTS = read<Part>('parts.json');
const PRODUCT_PARTS = read<ProductParts>('product-parts.json');

describe('checkReleases', () => {
  const data = { products: PRODUCTS, parts: PARTS, productParts: PRODUCT_PARTS };

  it('lists unmapped releases as of the given date with a report', () => {
    const productParts = PRODUCT_PARTS.filter((e) => e.productCode !== 'BR-11');
    const result = checkReleases({ ...data, productParts }, '2026-12-13');
    expect(result.pending).toContain('BR-11');
    expect(result.report).toContain('### BR-11 Abyss Shark');
  });

  it('passes with an empty report when every release is mapped', () => {
    const released = PRODUCTS.filter((p) => PRODUCT_PARTS.some((e) => e.productCode === p.code));
    expect(checkReleases({ ...data, products: released }, '2099-01-01')).toEqual({
      pending: [],
      report: '',
    });
  });
});
