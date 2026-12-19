import { describe, it, expect } from 'vitest';
import { validateCatalog } from './validate';
import {
  ACCESSORIES,
  PARTS,
  PRODUCTS,
  PRODUCT_PARTS,
  findPartVariants,
  resolveProductParts,
  variantShot,
} from './catalog';
import type { Accessory, CropBox, Part, Product, ProductParts } from './types';

const product = (
  code: string,
  contents: Product['contents'],
  overrides: Partial<Product> = {},
): Product => ({
  code,
  nameEn: code,
  nameJa: code,
  type: 'starter-set',
  style: 'upper',
  price: { amount: 3300, currency: 'JPY', taxIncluded: true },
  releaseDate: '2026-09-19',
  contents,
  images: [1, 2, 3, 4, 5].map((n) => `/assets/baraba-ride/products/${code}/${n}.jpg`),
  shotSize: 1500,
  sourceId: '01_00000',
  sourceUrl: 'https://example.com/',
  ...overrides,
});

const products = [
  product('BR-01', { cowl: 1, tire: 4, sticker: 1, charger: 1 }),
  product('BR-10', { body: 1 }, { type: 'tool', style: null }),
];
const accessories: Accessory[] = [
  {
    id: 'charger:ride-charger',
    kind: 'charger',
    nameEn: 'Ride Charger',
    nameJa: 'ライドチャージャー',
  },
  {
    id: 'colosseum:fold-colosseum',
    kind: 'colosseum',
    nameEn: 'Fold Colosseum',
    nameJa: 'フォールドコロシアム',
  },
];
const parts: Part[] = [
  { id: 'cowl:storm-falcon', slot: 'cowl', nameEn: 'Storm Falcon', nameJa: 'ストームファルコン' },
  { id: 'tire:h36', slot: 'tire', nameEn: 'H36', nameJa: 'H36' },
];
const mapping: ProductParts[] = [
  {
    productCode: 'BR-01',
    parts: [
      { partId: 'cowl:storm-falcon', quantity: 1 },
      { partId: 'tire:h36', quantity: 4 },
    ],
    source: 'test',
  },
];

describe('validateCatalog', () => {
  it('accepts a consistent catalog', () => {
    expect(validateCatalog(products, parts, mapping)).toEqual({
      errors: [],
      unmapped: [],
      unpublished: [],
      missingImages: ['BR-01 cowl:storm-falcon', 'BR-01 tire:h36'],
    });
  });

  it('rejects a mapping for an unknown product code, naming it', () => {
    const { errors } = validateCatalog(products, parts, [{ ...mapping[0], productCode: 'BR-99' }]);
    expect(errors).toEqual(['Mapping references unknown product "BR-99"']);
  });

  it('rejects an unknown part id, naming it', () => {
    const bad = [{ ...mapping[0], parts: [{ partId: 'cowl:ghost', quantity: 1 }] }];
    const { errors } = validateCatalog(products, parts, bad);
    expect(errors).toContain('BR-01 references unknown part "cowl:ghost"');
  });

  it('rejects quantities that disagree with the box contents', () => {
    const bad = [
      {
        ...mapping[0],
        parts: [
          { partId: 'cowl:storm-falcon', quantity: 1 },
          { partId: 'tire:h36', quantity: 2 },
        ],
      },
    ];
    const { errors } = validateCatalog(products, parts, bad);
    expect(errors).toEqual(['BR-01 maps 2 tire part(s) but the box contains 4']);
  });

  it('rejects duplicate part ids and ids that do not match their slot', () => {
    const { errors } = validateCatalog(
      products,
      [...parts, parts[0], { ...parts[1], id: 'bumper:h36' }],
      mapping,
    );
    expect(errors).toContain('Duplicate part id "cowl:storm-falcon"');
    expect(errors).toContain('Part id "bumper:h36" does not match its slot "tire"');
  });

  it('rejects a blank subtitle, naming the part', () => {
    const { errors } = validateCatalog(
      products,
      [parts[0], { ...parts[1], subtitle: '  ' }],
      mapping,
    );
    expect(errors).toEqual(['Part "tire:h36" has an empty subtitle']);
  });

  it('accepts a part with a subtitle and one without', () => {
    const { errors } = validateCatalog(
      products,
      [parts[0], { ...parts[1], subtitle: 'Horn' }],
      mapping,
    );
    expect(errors).toEqual([]);
  });

  it('reports part-bearing products with no mapping without failing', () => {
    expect(validateCatalog(products, parts, [])).toEqual({
      errors: [],
      unmapped: ['BR-01'],
      unpublished: [],
      missingImages: [],
    });
  });

  it('does not report products that contain no parts', () => {
    expect(validateCatalog(products, parts, mapping).unmapped).not.toContain('BR-10');
  });

  describe('remarks', () => {
    const withRemarks = (partRemarks?: string, chargerRemarks?: string): ProductParts[] => [
      {
        ...mapping[0],
        parts: [
          { partId: 'cowl:storm-falcon', quantity: 1, remarks: partRemarks },
          { partId: 'tire:h36', quantity: 4 },
        ],
        accessories: [
          { accessoryId: 'charger:ride-charger', quantity: 1, remarks: chargerRemarks },
        ],
      },
    ];

    it('accepts remarks on part and accessory lines', () => {
      const { errors } = validateCatalog(
        products,
        parts,
        withRemarks('Bonus sticker', 'Blue. Includes a Joint Lever.'),
        accessories,
      );
      expect(errors).toEqual([]);
    });

    it('rejects blank remarks, naming the product and item', () => {
      const { errors } = validateCatalog(products, parts, withRemarks('', '  '), accessories);
      expect(errors).toEqual([
        'BR-01 "cowl:storm-falcon" has empty remarks',
        'BR-01 "charger:ride-charger" has empty remarks',
      ]);
    });
  });

  describe('unpublished contents', () => {
    const bodyOnly = product('BR-11', { body: 1 });
    const withBodyOnly = [...products, bodyOnly];
    const fullMachine: ProductParts = {
      productCode: 'BR-11',
      parts: [
        { partId: 'cowl:storm-falcon', quantity: 1 },
        { partId: 'tire:h36', quantity: 4 },
      ],
      source: 'test',
    };

    it('reports a body-only starter set as unmapped and unpublished', () => {
      const result = validateCatalog(withBodyOnly, parts, mapping);
      expect(result.errors).toEqual([]);
      expect(result.unmapped).toEqual(['BR-11']);
      expect(result.unpublished).toEqual(['BR-11']);
    });

    it('accepts its mapping without comparing printed slot counts', () => {
      const result = validateCatalog(withBodyOnly, parts, [...mapping, fullMachine]);
      expect(result.errors).toEqual([]);
      expect(result.unmapped).toEqual([]);
      expect(result.unpublished).toEqual(['BR-11']);
    });

    it('rejects a mapping that lists only accessories, naming the product', () => {
      const set = product('BR-12', { body: 1 }, { type: 'set' });
      const { errors } = validateCatalog(
        [...products, set],
        parts,
        [
          ...mapping,
          {
            productCode: 'BR-12',
            parts: [],
            accessories: [{ accessoryId: 'charger:ride-charger', quantity: 1 }],
            source: 'test',
          },
        ],
        accessories,
      );
      expect(errors).toEqual([
        'BR-12 has unpublished contents, so its mapping must list its parts',
      ]);
    });

    it('does not report a tool', () => {
      const result = validateCatalog(products, parts, mapping);
      expect(result.unmapped).toEqual([]);
      expect(result.unpublished).toEqual([]);
    });

    it('reports an unmapped booster pack as unmapped, never as unpublished', () => {
      const pack = product('BR-14', { tire: 4, sticker: 1 }, { type: 'booster-pack', style: null });
      const result = validateCatalog([...products, pack], parts, mapping);
      expect(result.unmapped).toEqual(['BR-14']);
      expect(result.unpublished).toEqual([]);
    });
  });

  describe('accessories', () => {
    const withCharger: ProductParts[] = [
      {
        ...mapping[0],
        accessories: [{ accessoryId: 'charger:ride-charger', quantity: 1 }],
      },
    ];
    const colosseum: ProductParts = {
      productCode: 'BR-10',
      parts: [],
      accessories: [{ accessoryId: 'colosseum:fold-colosseum', quantity: 1 }],
      source: 'test',
    };

    it('accepts a charger alongside parts without counting it toward a slot', () => {
      expect(validateCatalog(products, parts, withCharger, accessories).errors).toEqual([]);
    });

    it('accepts a product whose only content is an accessory', () => {
      const result = validateCatalog(products, parts, [...withCharger, colosseum], accessories);
      expect(result.errors).toEqual([]);
      expect(result.unmapped).toEqual([]);
    });

    it('rejects an unknown accessory id, naming it', () => {
      const { errors } = validateCatalog(products, parts, withCharger, []);
      expect(errors).toEqual(['BR-01 references unknown accessory "charger:ride-charger"']);
    });

    const withChargerVariant = (variant: unknown): ProductParts[] =>
      [
        {
          ...mapping[0],
          accessories: [{ accessoryId: 'charger:ride-charger', quantity: 1, variant }],
        },
      ] as unknown as ProductParts[];

    it('accepts a colour-only accessory variant', () => {
      const ok = withChargerVariant({ color: 'Grey' });
      expect(validateCatalog(products, parts, ok, accessories).errors).toEqual([]);
    });

    it('rejects an accessory variant that carries an image, naming it', () => {
      const bad = withChargerVariant({
        color: 'Grey',
        image: { shot: 1, crop: { x: 0, y: 0, w: 10, h: 10 } },
      });
      expect(validateCatalog(products, parts, bad, accessories).errors).toEqual([
        'BR-01 "charger:ride-charger" is an accessory and cannot have a variant image',
      ]);
    });

    it('accepts an accessory variant with an add-on', () => {
      const ok = withChargerVariant({ color: 'Blue', addOn: 'Joint Lever' });
      expect(validateCatalog(products, parts, ok, accessories).errors).toEqual([]);
    });

    it('rejects a blank accessory add-on, naming it', () => {
      const bad = withChargerVariant({ color: 'Blue', addOn: '' });
      expect(validateCatalog(products, parts, bad, accessories).errors).toEqual([
        'BR-01 "charger:ride-charger" variant has an empty add-on',
      ]);
    });

    it('rejects a blank accessory colour, naming it', () => {
      const bad = withChargerVariant({ color: ' ' });
      expect(validateCatalog(products, parts, bad, accessories).errors).toEqual([
        'BR-01 "charger:ride-charger" variant has no colour',
      ]);
    });

    it('rejects an item listed on two lines of one product, naming it', () => {
      const bad: ProductParts[] = [
        {
          ...mapping[0],
          accessories: [
            { accessoryId: 'charger:ride-charger', quantity: 1 },
            { accessoryId: 'charger:ride-charger', quantity: 1 },
          ],
        },
      ];
      expect(validateCatalog(products, parts, bad, accessories).errors).toEqual([
        'BR-01 lists "charger:ride-charger" on more than one line',
      ]);
    });

    it('rejects non-positive accessory quantities', () => {
      const bad: ProductParts[] = [
        { ...mapping[0], accessories: [{ accessoryId: 'charger:ride-charger', quantity: 0 }] },
      ];
      expect(validateCatalog(products, parts, bad, accessories).errors).toEqual([
        'BR-01 has invalid quantity 0 for "charger:ride-charger"',
      ]);
    });

    it('rejects duplicate accessory ids and ids that do not match their kind', () => {
      const bad: Accessory[] = [
        ...accessories,
        accessories[0],
        { id: 'charger:arena', kind: 'colosseum', nameEn: 'x', nameJa: 'x' },
      ];
      const { errors } = validateCatalog(products, parts, withCharger, bad);
      expect(errors).toContain('Duplicate accessory id "charger:ride-charger"');
      expect(errors).toContain('Accessory id "charger:arena" does not match its kind "colosseum"');
    });
  });
});

describe('validateCatalog variants', () => {
  const withImage = (image: { shot: number; crop: CropBox }): ProductParts[] => [
    {
      ...mapping[0],
      parts: [
        { partId: 'cowl:storm-falcon', quantity: 1, variant: { color: 'White', image } },
        { partId: 'tire:h36', quantity: 4, variant: { color: 'Red' } },
      ],
    },
  ];
  const crop = { x: 0, y: 0, w: 300, h: 300 };

  it('accepts a variant image inside one of the product shots', () => {
    const result = validateCatalog(products, parts, withImage({ shot: 3, crop }));
    expect(result.errors).toEqual([]);
  });

  it('reports entries that have no variant image without failing', () => {
    const result = validateCatalog(products, parts, withImage({ shot: 3, crop }));
    expect(result.missingImages).toEqual(['BR-01 tire:h36']);
  });

  it('rejects a shot the product does not have, naming product, part and shot', () => {
    const { errors } = validateCatalog(products, parts, withImage({ shot: 6, crop }));
    expect(errors).toEqual(['BR-01 "cowl:storm-falcon" variant uses shot 6 but the product has 5']);
    expect(validateCatalog(products, parts, withImage({ shot: 0, crop })).errors).toHaveLength(1);
  });

  it.each([
    ['extends past the right edge', { x: 1300, y: 0, w: 300, h: 300 }],
    ['extends past the bottom edge', { x: 0, y: 1300, w: 300, h: 300 }],
    ['has a negative origin', { x: -1, y: 0, w: 300, h: 300 }],
    ['has no area', { x: 0, y: 0, w: 0, h: 300 }],
    ['is not whole pixels', { x: 0.5, y: 0, w: 300, h: 300 }],
  ])('rejects a crop box that %s', (_, bad) => {
    const { errors } = validateCatalog(products, parts, withImage({ shot: 3, crop: bad }));
    expect(errors).toEqual([
      'BR-01 "cowl:storm-falcon" variant crop is not inside the 1500px shot',
    ]);
  });
});

describe('validateCatalog shot size', () => {
  const reaching1300 = (shotSize: number) =>
    validateCatalog([product('BR-01', { cowl: 1, tire: 4 }, { shotSize })], parts, [
      {
        ...mapping[0],
        parts: [
          {
            partId: 'cowl:storm-falcon',
            quantity: 1,
            variant: {
              color: 'White',
              image: { shot: 3, crop: { x: 1000, y: 0, w: 300, h: 300 } },
            },
          },
          { partId: 'tire:h36', quantity: 4 },
        ],
      },
    ]).errors;

  it('checks crops against the shot size of the product', () => {
    expect(reaching1300(1500)).toEqual([]);
    expect(reaching1300(1200)).toEqual([
      'BR-01 "cowl:storm-falcon" variant crop is not inside the 1200px shot',
    ]);
  });
});

describe('committed catalog data', () => {
  it('is valid', () => {
    expect(validateCatalog(PRODUCTS, PARTS, PRODUCT_PARTS, ACCESSORIES).errors).toEqual([]);
  });

  it('pictures every mapped part', () => {
    expect(validateCatalog(PRODUCTS, PARTS, PRODUCT_PARTS, ACCESSORIES).missingImages).toEqual([]);
  });

  it('maps every charger product and the colosseum to accessories, with colours', () => {
    const byCode = new Map(PRODUCT_PARTS.map((e) => [e.productCode, e.accessories ?? []]));
    for (const code of ['BR-01', 'BR-02', 'BR-03', 'BR-04', 'BR-05', 'BR-06']) {
      expect(byCode.get(code)).toEqual([
        { accessoryId: 'charger:ride-charger', quantity: 1, variant: { color: 'Grey' } },
      ]);
    }
    expect(byCode.get('BR-10')).toEqual([
      { accessoryId: 'colosseum:fold-colosseum', quantity: 1, variant: { color: 'Black' } },
    ]);
  });

  it('records every variant of a part in product-code order', () => {
    expect(
      findPartVariants('cowl:storm-falcon').map((v) => [v.product.code, v.variant.color]),
    ).toEqual([
      ['BR-01', 'White'],
      ['BR-04', 'Red'],
      ['BR-07', 'Black'],
      ['BR-12', 'Blue'],
    ]);
  });

  it('resolves a product part with its variant and the shot picturing it', () => {
    const cowl = resolveProductParts('BR-07')!.find((p) => p.part.slot === 'cowl')!;
    expect(cowl.variant?.color).toBe('Black');
    expect(
      variantShot(
        PRODUCTS.find((p) => p.code === 'BR-07')!,
        cowl.variant,
      ),
    ).toEqual({
      path: '/assets/baraba-ride/products/BR-07/3.jpg',
      crop: cowl.variant!.image!.crop,
    });
  });

  it('gives a variant without an image no shot', () => {
    expect(variantShot(PRODUCTS[0], { color: 'Red' })).toBeNull();
    expect(variantShot(PRODUCTS[0], undefined)).toBeNull();
  });

  it('references images by asset path only, never a CDN or source URL', () => {
    const images = PRODUCTS.flatMap((p) => p.images);
    expect(images.length).toBeGreaterThan(0);
    for (const path of images) {
      expect(path).toMatch(/^\/assets\/baraba-ride\/products\/BR-[0-9A-Z]+\/\d+\.jpg$/);
    }
    expect(JSON.stringify([PRODUCTS, PRODUCT_PARTS])).not.toMatch(
      /https?:\/\/[^"]*\.(jpg|png|webp)/,
    );
  });

  it('contains one record per product code, including the launch lineup', () => {
    const codes = PRODUCTS.map((p) => p.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (let n = 1; n <= 10; n++) {
      expect(codes).toContain(`BR-${String(n).padStart(2, '0')}`);
    }
  });
});

describe('validateCatalog booster pack sets', () => {
  const pack = product('BR-14', { tire: 4, sticker: 1 }, { type: 'booster-pack', style: null });
  const packParts: Part[] = [
    ...parts,
    { id: 'tire:p32', slot: 'tire', nameEn: 'P32', nameJa: 'P32' },
    { id: 'tire:p36', slot: 'tire', nameEn: 'P36', nameJa: 'P36' },
  ];
  const crop = { shot: 1, crop: { x: 0, y: 0, w: 100, h: 100 } };
  const set = (id: string, color: string, lines: [string, number][]) => ({
    id,
    color,
    parts: lines.map(([partId, quantity]) => ({
      partId,
      quantity,
      variant: { color, image: crop },
    })),
  });
  const packEntry = (
    assortments: ProductParts['assortments'],
    extra: Partial<ProductParts> = {},
  ) => ({
    productCode: 'BR-14',
    parts: [],
    assortments,
    source: 'test',
    ...extra,
  });
  const run = (entry: ProductParts) =>
    validateCatalog([...products, pack], packParts, [...mapping, entry], accessories);

  it('accepts sets that each match the printed contents, sharing a tire across sets', () => {
    const result = run(
      packEntry([
        set('1', 'Purple', [
          ['tire:p32', 2],
          ['tire:p36', 2],
        ]),
        set('3', 'Green', [['tire:h36', 4]]),
        set('6', 'Pink', [['tire:h36', 4]]),
      ]),
    );
    expect(result.errors).toEqual([]);
    expect(result.unmapped).toEqual([]);
    expect(result.missingImages.filter((m) => m.startsWith('BR-14'))).toEqual([]);
  });

  it('rejects a set whose tire count differs from the box', () => {
    expect(run(packEntry([set('2', 'Blue', [['tire:h36', 2]])])).errors).toEqual([
      'BR-14 set 2 maps 2 tire part(s) but the box contains 4',
    ]);
  });

  it('rejects an item listed twice in one set', () => {
    expect(
      run(
        packEntry([
          set('3', 'Green', [
            ['tire:h36', 2],
            ['tire:h36', 2],
          ]),
        ]),
      ).errors,
    ).toEqual(['BR-14 set 3 lists "tire:h36" on more than one line']);
  });

  it('rejects a duplicate or malformed set id and a missing colour', () => {
    expect(
      run(
        packEntry([
          set('3', 'Green', [['tire:h36', 4]]),
          set('3', 'Pink', [['tire:h36', 4]]),
          set('x', 'Red', [['tire:h36', 4]]),
          set('4', ' ', [['tire:h36', 4]]),
        ]),
      ).errors,
    ).toEqual([
      'BR-14 lists set id "3" more than once',
      'BR-14 has a set with invalid id "x"',
      'BR-14 set 4 has no colour',
    ]);
  });

  it('rejects a pack with no sets, or with parts outside its sets', () => {
    expect(run(packEntry([])).errors).toEqual([
      'BR-14 is a booster pack, so its mapping must list at least one set',
    ]);
    expect(
      run(
        packEntry([set('3', 'Green', [['tire:h36', 4]])], {
          parts: [{ partId: 'tire:h36', quantity: 4 }],
        }),
      ).errors,
    ).toEqual(['BR-14 is a booster pack, so its mapping must list its contents in sets only']);
  });

  it('rejects sets on a product that is not a booster pack', () => {
    const errors = validateCatalog(
      products,
      parts,
      [{ ...mapping[0], assortments: [set('1', 'Red', [['tire:h36', 4]])] }],
      accessories,
    ).errors;
    expect(errors).toContain('BR-01 is not a booster pack, so its mapping cannot list sets');
  });

  it('checks set variant crops against the shot', () => {
    const bad = set('3', 'Green', [['tire:h36', 4]]);
    bad.parts[0].variant.image = { shot: 1, crop: { x: 1450, y: 0, w: 100, h: 100 } };
    expect(run(packEntry([bad])).errors).toEqual([
      'BR-14 set 3 "tire:h36" variant crop is not inside the 1500px shot',
    ]);
  });
});
