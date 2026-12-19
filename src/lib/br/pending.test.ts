import { describe, it, expect } from 'vitest';
import { draftSkeleton, pendingMappings, renderPendingReport } from './pending';
import { PARTS, PRODUCTS, PRODUCT_PARTS, purchasableProducts } from './catalog';
import type { Product, ProductParts } from './types';

const byCode = (code: string) => PRODUCTS.find((p) => p.code === code)!;

// The committed mapping as it stood before BR-11 to BR-14 were curated, so these
// tests keep exercising unmapped releases once the real data maps them.
const LAUNCH_ONLY = PRODUCT_PARTS.filter(
  (e) => !['BR-11', 'BR-12', 'BR-13', 'BR-14'].includes(e.productCode),
);
// Parts first curated for those products, so a guessed id is still new here.
const LAUNCH_PARTS = PARTS.filter(
  (p) =>
    ![
      'cowl:abyss-shark',
      'cowl:iron-crust',
      'bumper:razor-fin',
      'bumper:fiddler-edge',
      'tire:b32',
    ].includes(p.id),
);

describe('pendingMappings', () => {
  const codes = (asOf: string) => pendingMappings(PRODUCTS, LAUNCH_ONLY, asOf).map((p) => p.code);

  it('lists a released part-bearing product with no mapping', () => {
    expect(codes('2026-12-13')).toContain('BR-11');
  });

  it('does not list a product before its release date', () => {
    expect(codes('2026-12-13')).not.toContain('BR-15');
  });

  it('lists the same product on the same data once the date passes', () => {
    expect(codes('2026-12-26')).toContain('BR-15');
  });

  it('never lists a tool', () => {
    expect(codes('2099-01-01')).not.toContain('BR-10');
  });

  it('lists a released booster pack with no mapping', () => {
    expect(codes('2026-12-13')).toContain('BR-14');
  });

  it('does not list a booster pack mapped with its sets', () => {
    const mapped: ProductParts[] = [
      ...LAUNCH_ONLY,
      { productCode: 'BR-14', parts: [], assortments: [], source: 'test' },
    ];
    expect(pendingMappings(PRODUCTS, mapped, '2026-12-13').map((p) => p.code)).not.toContain(
      'BR-14',
    );
  });

  it('does not list a mapped product', () => {
    expect(codes('2099-01-01')).not.toContain('BR-01');
  });
});

describe('draftSkeleton', () => {
  const draft = (code: string, productParts: ProductParts[] = LAUNCH_ONLY) =>
    draftSkeleton(byCode(code), PRODUCTS, productParts, LAUNCH_PARTS);

  it('drafts a booster pack as one set from its printed contents', () => {
    expect(draft('BR-14')).toEqual({
      product: byCode('BR-14'),
      shape: 'printed',
      lines: [{ position: 'tire', quantity: 4, id: null, status: 'unknown' }],
      perAssortment: true,
    });
    expect(renderPendingReport([draft('BR-14')], '2026-12-13')).toContain(
      'these positions describe one set',
    );
  });

  it('drafts a body-only starter set from the shape every mapped starter set shares', () => {
    expect(draft('BR-11')).toEqual({
      product: byCode('BR-11'),
      shape: 'type',
      lines: [
        { position: 'cowl', quantity: 1, id: 'cowl:abyss-shark', status: 'guess', existing: false },
        { position: 'bumper', quantity: 1, id: null, status: 'unknown' },
        { position: 'tire', quantity: 4, id: null, status: 'unknown' },
        { position: 'chassis', quantity: 1, id: null, status: 'unknown' },
        { position: 'accessory', quantity: 1, id: 'charger:ride-charger', status: 'guess' },
      ],
    });
  });

  it('flags a guessed cowl that already exists', () => {
    const renamed: Product = { ...byCode('BR-11'), nameEn: 'Storm Falcon' };
    const skeleton = draftSkeleton(renamed, PRODUCTS, LAUNCH_ONLY, LAUNCH_PARTS);
    expect(skeleton.lines[0]).toMatchObject({ id: 'cowl:storm-falcon', existing: true });
  });

  it('takes positions from printed part counts when the page prints them', () => {
    const skeleton = draft('BR-15');
    expect(skeleton.shape).toBe('printed');
    expect(skeleton.lines.map((l) => [l.position, l.quantity])).toEqual([
      ['cowl', 1],
      ['bumper', 1],
      ['tire', 4],
      ['chassis', 1],
      ['accessory', 1],
    ]);
  });

  it('says the contents are unknown when no mapped product of the type exists', () => {
    expect(draft('BR-12')).toEqual({ product: byCode('BR-12'), shape: 'none', lines: [] });
  });

  it('says the contents are unknown when mapped products of the type disagree', () => {
    const disagreeing = LAUNCH_ONLY.map((e) =>
      e.productCode === 'BR-07' ? { ...e, parts: e.parts.slice(1) } : e,
    );
    expect(draft('BR-13', disagreeing).shape).toBe('none');
  });

  it('never makes a product purchasable', () => {
    draft('BR-11');
    expect(PRODUCT_PARTS.some((e) => e.productCode === 'BR-15')).toBe(false);
    expect(purchasableProducts().map((p) => p.code)).not.toContain('BR-15');
  });
});

describe('renderPendingReport', () => {
  it('renders one section per product with a skeleton table', () => {
    const report = renderPendingReport(
      [draftSkeleton(byCode('BR-11'), PRODUCTS, LAUNCH_ONLY, LAUNCH_PARTS)],
      '2026-12-13',
    );
    expect(report).toContain('## Released without a part mapping (as of 2026-12-13)');
    expect(report).toContain('### BR-11 Abyss Shark');
    expect(report).toContain('Released 2026-11-07');
    expect(report).toContain('https://toy.bandai.co.jp/ja/item/01_21323/');
    expect(report).toContain('| Cowl | 1 | `cowl:abyss-shark` (new id) | guess |');
    expect(report).toContain('| Bumper | 1 | unknown | unknown |');
    expect(report).toContain('| Tire | 4 | unknown | unknown |');
    expect(report).toContain('| Accessory | 1 | `charger:ride-charger` | guess |');
  });

  it('states unknown contents with no table', () => {
    const report = renderPendingReport(
      [draftSkeleton(byCode('BR-12'), PRODUCTS, LAUNCH_ONLY, LAUNCH_PARTS)],
      '2026-12-13',
    );
    expect(report).toContain('### BR-12 DX Starter Set');
    expect(report).toContain('Contents unknown');
    expect(report).not.toContain('| Position |');
  });

  it('is empty when nothing is pending', () => {
    expect(renderPendingReport([], '2026-12-13')).toBe('');
  });
});
