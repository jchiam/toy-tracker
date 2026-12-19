import { describe, it, expect } from 'vitest';
import {
  ACCESSORIES,
  assortmentItemIds,
  findPartSources,
  findPartVariants,
  parseVariantSourceKey,
  productAssortments,
  resolveVariantSource,
  variantSourceKey,
  variantSourceLabel,
  findAccessorySources,
  hasUnpublishedContents,
  itemVariantLabel,
  isPartBearing,
  purchasableProducts,
  resolveItem,
  resolveProductContents,
  slotsWithParts,
  PARTS,
  PRODUCTS,
} from './catalog';
import type { Part, Product, ProductParts } from './types';

describe('slotsWithParts', () => {
  it('lists every slot of the full catalog in slot order', () => {
    expect(slotsWithParts()).toEqual(['cowl', 'bumper', 'tire', 'chassis']);
  });

  it('omits a slot with no parts', () => {
    expect(slotsWithParts(PARTS.filter((p) => p.slot !== 'bumper'))).toEqual([
      'cowl',
      'tire',
      'chassis',
    ]);
  });
});

describe('resolveItem', () => {
  it('resolves a part id to its part', () => {
    expect(resolveItem('cowl:storm-falcon')).toMatchObject({
      kind: 'part',
      part: { id: 'cowl:storm-falcon', slot: 'cowl' },
    });
  });

  it('resolves an accessory id to its accessory', () => {
    expect(resolveItem('charger:ride-charger')).toMatchObject({
      kind: 'accessory',
      accessory: { id: 'charger:ride-charger', kind: 'charger', nameEn: 'Ride Charger' },
    });
  });

  it('returns null for an id the catalog does not know', () => {
    expect(resolveItem('cowl:ghost')).toBeNull();
    expect(resolveItem('sticker:any')).toBeNull();
  });
});

describe('resolveProductContents', () => {
  it('lists mapped parts then accessories with quantities for a starter set', () => {
    const lines = resolveProductContents('BR-01')!;
    const ids = lines.map((l) =>
      l.item.kind === 'part' ? [l.item.part.id, l.quantity] : [l.item.accessory.id, l.quantity],
    );
    expect(ids).toEqual([
      ['cowl:storm-falcon', 1],
      ['bumper:dual-blade', 1],
      ['tire:rw32', 2],
      ['tire:lw32', 2],
      ['chassis:alpha', 1],
      ['charger:ride-charger', 1],
    ]);
    expect(lines.at(-1)?.variant).toEqual({ color: 'Grey' });
  });

  it('yields exactly one colosseum for BR-10', () => {
    expect(resolveProductContents('BR-10')).toEqual([
      {
        item: { kind: 'accessory', accessory: expect.objectContaining({ kind: 'colosseum' }) },
        quantity: 1,
        variant: { color: 'Black' },
      },
    ]);
  });

  it('omits printed contents that have no mapping line', () => {
    const lines = resolveProductContents('BR-01')!;
    expect(
      lines.some((l) => l.item.kind === 'accessory' && l.item.accessory.kind !== 'charger'),
    ).toBe(false);
  });

  it('tracks a body-only product through its mapping, with no item for the body label', () => {
    const lines = resolveProductContents('BR-11')!;
    const ids = lines.map((l) => (l.item.kind === 'part' ? l.item.part.id : l.item.accessory.id));
    expect(ids).toEqual([
      'cowl:abyss-shark',
      'bumper:razor-fin',
      'tire:b32',
      'chassis:alpha',
      'charger:ride-charger',
    ]);
    expect(lines.map((l) => l.quantity)).toEqual([1, 1, 4, 1, 1]);
  });

  it('returns null for an unmapped product', () => {
    expect(resolveProductContents('BR-99')).toBeNull();
  });

  it('resolves the colour and add-on of an accessory line', () => {
    const charger = resolveProductContents('BR-12')!.find(
      (l) => l.item.kind === 'accessory' && l.item.accessory.id === 'charger:ride-charger',
    );
    expect(charger?.variant).toEqual({ color: 'Blue', addOn: 'Joint Lever' });
    expect(charger?.remarks).toBeUndefined();
  });

  it('tracks no separate item for an accessory add-on', () => {
    const ids = resolveProductContents('BR-12')!.map((l) =>
      l.item.kind === 'part' ? l.item.part.id : l.item.accessory.id,
    );
    expect(ids.filter((id) => /joint/i.test(id))).toEqual([]);
    const names = [...PARTS, ...ACCESSORIES].map((item) => item.nameEn);
    expect(names.filter((name) => /joint/i.test(name))).toEqual([]);
  });
});

describe('itemVariantLabel', () => {
  it('reads an accessory colour and add-on from its source product', () => {
    expect(itemVariantLabel('charger:ride-charger', 'BR-12')).toBe('Blue · with Joint Lever');
    expect(itemVariantLabel('charger:ride-charger', 'BR-01')).toBe('Grey');
  });

  it("reads a part's variant colour from its source product", () => {
    expect(itemVariantLabel('cowl:storm-falcon', 'BR-01')).toBe('White');
  });

  it('is null without a source product, a mapping line, or a variant', () => {
    expect(itemVariantLabel('charger:ride-charger', null)).toBeNull();
    expect(itemVariantLabel('charger:ride-charger', 'BR-99')).toBeNull();
    expect(itemVariantLabel('cowl:ghost', 'BR-01')).toBeNull();
    const plain = [
      { productCode: 'BR-01', parts: [{ partId: 'cowl:storm-falcon', quantity: 1 }], source: 't' },
    ];
    expect(itemVariantLabel('cowl:storm-falcon', 'BR-01', plain)).toBeNull();
  });
});

describe('findAccessorySources', () => {
  it('lists every charger product in catalog order', () => {
    expect(findAccessorySources('charger:ride-charger').map((s) => s.product.code)).toEqual([
      'BR-01',
      'BR-02',
      'BR-03',
      'BR-04',
      'BR-05',
      'BR-06',
      'BR-11',
      'BR-12',
    ]);
  });

  it('is empty for an unknown accessory', () => {
    expect(findAccessorySources('charger:ghost')).toEqual([]);
  });
});

describe('purchasableProducts', () => {
  it('offers only mapped products, in code order', () => {
    expect(purchasableProducts().map((p) => p.code)).toEqual([
      'BR-01',
      'BR-02',
      'BR-03',
      'BR-04',
      'BR-05',
      'BR-06',
      'BR-07',
      'BR-08',
      'BR-09',
      'BR-10',
      'BR-11',
      'BR-12',
      'BR-13',
      'BR-14',
    ]);
  });

  it('drops a product with no mapping entry', () => {
    const unmapped = purchasableProducts(undefined, []);
    expect(unmapped).toEqual([]);
  });
});

describe('isPartBearing and hasUnpublishedContents', () => {
  const byCode = (code: string) => PRODUCTS.find((p) => p.code === code)!;

  it.each([
    ['BR-01', true, false],
    ['BR-10', false, false],
    ['BR-11', true, true],
    ['BR-12', true, true],
    ['BR-14', false, false],
  ])('classes %s', (code, partBearing, unpublished) => {
    expect(isPartBearing(byCode(code))).toBe(partBearing);
    expect(hasUnpublishedContents(byCode(code))).toBe(unpublished);
  });
});

// Inline booster pack fixtures, so these cases do not depend on the curated BR-14 data.
const pack = (code: string, overrides: Partial<Product> = {}): Product => ({
  code,
  nameEn: `Pack ${code}`,
  nameJa: code,
  type: 'booster-pack',
  style: null,
  price: { amount: 550, currency: 'JPY', taxIncluded: true },
  releaseDate: '2026-12-05',
  contents: { tire: 4, sticker: 1 },
  images: ['/assets/baraba-ride/products/X/1.jpg'],
  shotSize: 1200,
  sourceId: '01_00000',
  sourceUrl: 'https://example.com/',
  ...overrides,
});
const packProducts: Product[] = [
  { ...pack('BR-07'), type: 'starter-set', nameEn: 'Starter' },
  pack('BR-90'),
];
const packParts: Part[] = [
  { id: 'tire:h36', slot: 'tire', nameEn: 'H36', nameJa: 'H36' },
  { id: 'tire:p36', slot: 'tire', nameEn: 'P36', nameJa: 'P36' },
  { id: 'tire:p32', slot: 'tire', nameEn: 'P32', nameJa: 'P32' },
];
const packMapping: ProductParts[] = [
  {
    productCode: 'BR-07',
    parts: [{ partId: 'tire:h36', quantity: 4, variant: { color: 'Black' } }],
    source: 'test',
  },
  {
    productCode: 'BR-90',
    parts: [],
    // Out of order on purpose: lookups sort by id.
    assortments: [
      {
        id: '6',
        color: 'Pink',
        parts: [{ partId: 'tire:h36', quantity: 4, variant: { color: 'Pink' } }],
      },
      {
        id: '1',
        color: 'Purple',
        remarks: 'Rare',
        parts: [
          { partId: 'tire:p32', quantity: 2, variant: { color: 'Purple' } },
          { partId: 'tire:p36', quantity: 2, variant: { color: 'Purple' } },
        ],
      },
      {
        id: '3',
        color: 'Green',
        parts: [{ partId: 'tire:h36', quantity: 4, variant: { color: 'Green' } }],
      },
    ],
    source: 'test',
  },
];

describe('variant source keys', () => {
  it('builds and splits a plain product code', () => {
    expect(variantSourceKey('BR-01')).toBe('BR-01');
    expect(parseVariantSourceKey('BR-01')).toEqual({ productCode: 'BR-01', assortmentId: null });
  });

  it('builds and splits a product code with an assortment', () => {
    expect(variantSourceKey('BR-14', '3')).toBe('BR-14/3');
    expect(parseVariantSourceKey('BR-14/3')).toEqual({ productCode: 'BR-14', assortmentId: '3' });
  });

  it('resolves a plain code to its product with no assortment', () => {
    expect(resolveVariantSource('BR-07', packProducts, packMapping)).toMatchObject({
      product: { code: 'BR-07' },
      assortment: null,
    });
  });

  it('resolves a pack key to its product and assortment', () => {
    expect(resolveVariantSource('BR-90/3', packProducts, packMapping)).toMatchObject({
      product: { code: 'BR-90' },
      assortment: { id: '3', color: 'Green' },
    });
  });

  it('returns null for an unknown product or assortment', () => {
    expect(resolveVariantSource(null, packProducts, packMapping)).toBeNull();
    expect(resolveVariantSource('BR-99', packProducts, packMapping)).toBeNull();
    expect(resolveVariantSource('BR-90/9', packProducts, packMapping)).toBeNull();
  });

  it('labels a source with its product, and set when there is one', () => {
    expect(variantSourceLabel('BR-07', packProducts)).toBe('BR-07 Starter');
    expect(variantSourceLabel('BR-90/3', packProducts)).toBe('BR-90 Pack BR-90 · Set 3');
    expect(variantSourceLabel('BR-99/1', packProducts)).toBe('BR-99/1');
  });
});

describe('booster pack assortments', () => {
  it('gives one item colour per assortment for the same part', () => {
    expect(itemVariantLabel('tire:h36', 'BR-90/3', packMapping)).toBe('Green');
    expect(itemVariantLabel('tire:h36', 'BR-90/6', packMapping)).toBe('Pink');
    expect(itemVariantLabel('tire:h36', 'BR-90', packMapping)).toBeNull();
    expect(itemVariantLabel('tire:h36', 'BR-90/9', packMapping)).toBeNull();
  });

  it('lists assortments in id order', () => {
    expect(productAssortments('BR-90', packMapping).map((a) => a.id)).toEqual(['1', '3', '6']);
    expect(productAssortments('BR-07', packMapping)).toEqual([]);
  });

  it('expands an assortment into one item id per unit', () => {
    expect(assortmentItemIds('BR-90', '1', packParts, packMapping)).toEqual([
      'tire:p32',
      'tire:p32',
      'tire:p36',
      'tire:p36',
    ]);
    expect(assortmentItemIds('BR-90', '9', packParts, packMapping)).toBeNull();
  });

  it('lists a part once per assortment among its sources, after earlier products', () => {
    expect(
      findPartSources('tire:h36', packProducts, packMapping).map((s) => [
        s.product.code,
        s.assortment?.id ?? null,
        s.quantity,
      ]),
    ).toEqual([
      ['BR-07', null, 4],
      ['BR-90', '3', 4],
      ['BR-90', '6', 4],
    ]);
  });

  it('lists a variant per assortment in product then assortment order', () => {
    expect(
      findPartVariants('tire:h36', packProducts, packMapping).map((v) => [
        v.product.code,
        v.assortment?.id ?? null,
        v.variant.color,
      ]),
    ).toEqual([
      ['BR-07', null, 'Black'],
      ['BR-90', '3', 'Green'],
      ['BR-90', '6', 'Pink'],
    ]);
  });

  it('finds a part that only a pack contains', () => {
    expect(
      findPartVariants('tire:p36', packProducts, packMapping).map((v) => [
        v.assortment?.id,
        v.variant.color,
      ]),
    ).toEqual([['1', 'Purple']]);
  });
});
