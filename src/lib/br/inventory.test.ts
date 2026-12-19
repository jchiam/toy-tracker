import { describe, it, expect } from 'vitest';
import {
  countByStatus,
  countInUse,
  groupByVariant,
  groupInstancesByItem,
  sortPurchases,
  takesInUseMark,
  openingHolders,
  packCounts,
  purchaseOpenings,
} from './inventory';
import { resolveItem, type CatalogItem } from './catalog';
import type { Instance, InstanceStatus, Purchase, PackOpening } from './inventory-types';

let seq = 0;
const instance = (itemId: string, status: InstanceStatus = 'active'): Instance => ({
  id: `i${++seq}`,
  profileId: 'u',
  itemId,
  variantProductCode: null,
  purchaseId: null,
  openingId: null,
  status,
  inUse: false,
  condition: null,
  note: '',
  createdAt: '2026-10-01T00:00:00Z',
  updatedAt: '2026-10-01T00:00:00Z',
});

describe('takesInUseMark', () => {
  it('accepts every accessory kind', () => {
    expect(takesInUseMark(resolveItem('charger:ride-charger'))).toBe(true);
    expect(takesInUseMark(resolveItem('colosseum:fold-colosseum'))).toBe(true);
  });

  it('accepts an accessory of a kind the catalog does not have yet', () => {
    const launcher = {
      kind: 'accessory',
      accessory: { id: 'launcher:test', kind: 'launcher', nameEn: 'Test', nameJa: 'テスト' },
    } as unknown as CatalogItem;
    expect(takesInUseMark(launcher)).toBe(true);
  });

  it('refuses parts and unknown ids', () => {
    expect(takesInUseMark(resolveItem('tire:rw32'))).toBe(false);
    expect(takesInUseMark(resolveItem('cowl:storm-falcon'))).toBe(false);
    expect(takesInUseMark(null)).toBe(false);
  });
});

describe('countInUse', () => {
  it('counts only active instances marked in use', () => {
    const marked = { ...instance('charger:ride-charger'), inUse: true };
    const unmarked = instance('charger:ride-charger');
    const retired = { ...instance('charger:ride-charger', 'retired'), inUse: true };
    expect(countInUse([marked, unmarked, retired])).toBe(1);
    expect(countInUse([])).toBe(0);
  });
});

describe('countByStatus', () => {
  it('counts active and retired separately', () => {
    expect(
      countByStatus([
        instance('tire:rw32'),
        instance('tire:rw32'),
        instance('tire:rw32', 'retired'),
      ]),
    ).toEqual({ active: 2, retired: 1 });
  });

  it('is zero for nothing', () => {
    expect(countByStatus([])).toEqual({ active: 0, retired: 0 });
  });
});

describe('groupInstancesByItem', () => {
  it('groups by item with counts, sections by slot then accessory kind, omitting empties', () => {
    const sections = groupInstancesByItem([
      instance('charger:ride-charger'),
      instance('tire:rw32'),
      instance('tire:rw32', 'retired'),
      instance('cowl:storm-falcon'),
      instance('tire:rw32'),
    ]);
    expect(sections.map((s) => s.key)).toEqual(['cowl', 'tire', 'charger']);
    const tires = sections[1];
    expect(tires.groups).toHaveLength(1);
    expect(tires.groups[0]).toMatchObject({
      itemId: 'tire:rw32',
      counts: { active: 2, retired: 1 },
    });
    expect(tires.groups[0].instances).toHaveLength(3);
    expect(sections[2].groups[0].item).toMatchObject({ kind: 'accessory' });
  });

  it('orders items within a section by English name', () => {
    const [cowls] = groupInstancesByItem([
      instance('cowl:storm-falcon'),
      instance('cowl:fury-lizard'),
      instance('cowl:lash-stallion'),
    ]);
    expect(cowls.groups.map((g) => g.item && g.item.kind === 'part' && g.item.part.nameEn)).toEqual(
      ['Fury Lizard', 'Lash Stallion', 'Storm Falcon'],
    );
  });

  it('keeps instances the catalog no longer knows under an unknown section with the raw id', () => {
    const sections = groupInstancesByItem([instance('tire:rw32'), instance('cowl:ghost')]);
    expect(sections.map((s) => s.key)).toEqual(['tire', 'unknown']);
    expect(sections[1].groups[0]).toMatchObject({ itemId: 'cowl:ghost', item: null });
  });

  it('is empty for no instances', () => {
    expect(groupInstancesByItem([])).toEqual([]);
  });

  it('splits an item by the colour its source product records, no colour last', () => {
    const from = (code: string | null) => ({
      ...instance('charger:ride-charger'),
      variantProductCode: code,
    });
    const [chargers] = groupInstancesByItem([
      from(null),
      from('BR-12'),
      from('BR-01'),
      from('BR-02'),
    ]);
    const [group] = chargers.groups;
    expect(group.counts).toEqual({ active: 4, retired: 0 });
    expect(group.variants.map((v) => [v.label, v.counts.active])).toEqual([
      ['Blue · with Joint Lever', 1],
      ['Grey', 2],
      [null, 1],
    ]);
  });

  it('keeps a single colour bucket when every instance shares it', () => {
    const [cowls] = groupInstancesByItem([instance('cowl:storm-falcon')]);
    expect(cowls.groups[0].variants).toEqual([
      { label: null, instances: cowls.groups[0].instances, counts: { active: 1, retired: 0 } },
    ]);
  });
});

describe('groupByVariant', () => {
  it('counts each variant label separately and keeps instance order', () => {
    const a = instance('tire:rw32');
    const b = instance('tire:rw32', 'retired');
    const c = instance('tire:rw32');
    const colors = { [a.id]: 'Red', [b.id]: 'Red', [c.id]: 'Black' };
    expect(groupByVariant([a, b, c], (i) => colors[i.id])).toEqual([
      { label: 'Black', instances: [c], counts: { active: 1, retired: 0 } },
      { label: 'Red', instances: [a, b], counts: { active: 1, retired: 1 } },
    ]);
  });
});

describe('groupInstancesByItem with booster pack sets', () => {
  it('splits a tire opened from two sets into one colour row per set', () => {
    const from = (variantProductCode: string): Instance => ({
      ...instance('tire:lw32'),
      variantProductCode,
    });
    const sections = groupInstancesByItem([from('BR-14/2'), from('BR-14/5'), from('BR-14/2')]);
    const lw32 = sections.flatMap((s) => s.groups).find((g) => g.itemId === 'tire:lw32')!;
    expect(lw32.variants.map((v) => [v.label, v.instances.length])).toEqual([
      ['Blue', 2],
      ['Yellow', 1],
    ]);
  });
});

describe('sortPurchases', () => {
  const purchase = (id: string, acquiredAt: string, createdAt: string): Purchase => ({
    id,
    profileId: 'u',
    productCode: 'BR-01',
    quantity: 1,
    acquiredAt,
    note: '',
    createdAt,
  });

  it('orders newest acquisition first, then newest record first, without mutating', () => {
    const input = [
      purchase('old', '2026-09-01', '2026-09-01T00:00:00Z'),
      purchase('new-early', '2026-10-01', '2026-10-01T08:00:00Z'),
      purchase('new-late', '2026-10-01', '2026-10-01T09:00:00Z'),
    ];
    expect(sortPurchases(input).map((p) => p.id)).toEqual(['new-late', 'new-early', 'old']);
    expect(input.map((p) => p.id)).toEqual(['old', 'new-early', 'new-late']);
  });
});

describe('booster pack helpers', () => {
  const purchase: Purchase = {
    id: 'p1',
    profileId: 'u',
    productCode: 'BR-14',
    quantity: 12,
    acquiredAt: '2026-12-19',
    note: '',
    createdAt: '2026-12-19T00:00:00Z',
  };
  const opening = (id: string, purchaseId: string, openedAt: string): PackOpening => ({
    id,
    profileId: 'u',
    purchaseId,
    variantSource: 'BR-14/3',
    openedAt,
    createdAt: `${openedAt}T00:00:00Z`,
  });
  const openings = [
    opening('o2', 'p1', '2026-12-21'),
    opening('o1', 'p1', '2026-12-20'),
    opening('o3', 'p1', '2026-12-22'),
    opening('x1', 'p2', '2026-12-20'),
  ];

  it('counts packs, opened and sealed for one purchase only', () => {
    expect(packCounts(purchase, openings)).toEqual({ packs: 12, opened: 3, sealed: 9 });
  });

  it('lists a purchase’s openings oldest first', () => {
    expect(purchaseOpenings(purchase, openings).map((o) => o.id)).toEqual(['o1', 'o2', 'o3']);
  });

  it('names each distinct build holding an opening’s instances', () => {
    const tires = ['a', 'b', 'c'].map((id) => ({ ...instance('tire:h36'), id, openingId: 'o1' }));
    const other = { ...instance('tire:h36'), id: 'd', openingId: 'o2' };
    const held = new Map([
      ['a', 'Red Dash'],
      ['b', 'Red Dash'],
      ['c', 'Blue Spin'],
      ['d', 'Elsewhere'],
    ]);
    expect(openingHolders(openings[1], [...tires, other], held)).toEqual(['Red Dash', 'Blue Spin']);
    expect(openingHolders(openings[1], tires, undefined)).toEqual([]);
  });
});
