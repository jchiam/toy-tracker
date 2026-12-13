import { describe, it, expect } from 'vitest';
import {
  ACCESSORIES,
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
