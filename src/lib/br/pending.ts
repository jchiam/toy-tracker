/**
 * Released products that still need a hand-curated mapping, and a draft
 * skeleton of each mapping for a person to complete. Pure: the date is always
 * passed in, never read from the clock, so committed data cannot start failing
 * a check as time passes. Free of the catalog JSON so the data pipeline (plain
 * Node) can import it.
 */
import type { Part, Product, ProductParts, ProductType, Slot } from './types';
// The extension lets the data pipeline, which runs this file on plain Node, resolve it.
import { hasRandomContents, isPartBearing } from './contents.ts';

const PART_SLOTS: Slot[] = ['cowl', 'bumper', 'tire', 'chassis'];

const SLOT_NAMES: Record<Slot, string> = {
  cowl: 'Cowl',
  bumper: 'Bumper',
  tire: 'Tire',
  chassis: 'Chassis',
};

const TYPE_NAMES: Record<ProductType, string> = {
  'starter-set': 'starter set',
  'booster-set': 'booster set',
  set: 'set',
  'booster-pack': 'booster pack',
  tool: 'tool',
};

/**
 * Part-bearing products and booster packs released on or before `asOf`
 * (`YYYY-MM-DD`) with no mapping, by code.
 */
export function pendingMappings(
  products: Product[],
  productParts: ProductParts[],
  asOf: string,
): Product[] {
  const mapped = new Set(productParts.map((e) => e.productCode));
  return products.filter(
    (p) =>
      (isPartBearing(p) || hasRandomContents(p)) && p.releaseDate <= asOf && !mapped.has(p.code),
  );
}

/**
 * How sure a skeleton line is. `guess`: inferred, to be confirmed. `unknown`:
 * nothing in the data says; a person must read it from the box or the shots.
 */
export type SkeletonStatus = 'guess' | 'unknown';

export interface SkeletonLine {
  /** A part slot, or `accessory` for a non-part box item. */
  position: Slot | 'accessory';
  quantity: number;
  /** Suggested catalog id, or null when unknown. */
  id: string | null;
  status: SkeletonStatus;
  /** Whether `id` already exists in the curated parts. */
  existing?: boolean;
}

export interface Skeleton {
  product: Product;
  /** Where the positions came from. `none`: nothing to go on. */
  shape: 'printed' | 'type' | 'none';
  lines: SkeletonLine[];
  /** A booster pack: the lines describe one set, and every set needs its own entry. */
  perAssortment?: true;
}

interface Shape {
  slots: Partial<Record<Slot, number>>;
  accessories: { accessoryId: string; quantity: number }[];
}

function shapeOf(entry: ProductParts, partsById: Map<string, Part>): Shape {
  const slots: Partial<Record<Slot, number>> = {};
  for (const { partId, quantity } of entry.parts) {
    const slot = partsById.get(partId)?.slot;
    if (slot) slots[slot] = (slots[slot] ?? 0) + quantity;
  }
  const accessories = (entry.accessories ?? [])
    .map(({ accessoryId, quantity }) => ({ accessoryId, quantity }))
    .sort((a, b) => a.accessoryId.localeCompare(b.accessoryId));
  return { slots, accessories };
}

/** The shape every mapped product of a type shares, or null when none is mapped or two disagree. */
function typeShape(
  type: ProductType,
  products: Product[],
  productParts: ProductParts[],
  parts: Part[],
): Shape | null {
  const partsById = new Map(parts.map((p) => [p.id, p]));
  const shapes = productParts
    .filter((e) => products.find((p) => p.code === e.productCode)?.type === type)
    .map((e) => shapeOf(e, partsById));
  if (shapes.length === 0) return null;
  const key = (s: Shape) =>
    JSON.stringify([PART_SLOTS.map((slot) => s.slots[slot] ?? 0), s.accessories]);
  return shapes.every((s) => key(s) === key(shapes[0])) ? shapes[0] : null;
}

function kebab(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * A draft mapping for a person to complete. Positions and quantities come from
 * the printed part counts, else from the shape every mapped product of the same
 * type shares. A starter set's cowl is guessed from the product name (starter
 * sets are named after their machine). Bumpers, tires, and chassis are never
 * guessed: nothing in the data names them.
 */
export function draftSkeleton(
  product: Product,
  products: Product[],
  productParts: ProductParts[],
  parts: Part[],
): Skeleton {
  const shape = typeShape(product.type, products, productParts, parts);
  const printed = PART_SLOTS.some((slot) => (product.contents[slot] ?? 0) > 0);
  const slots = printed ? product.contents : shape?.slots;
  const perAssortment = hasRandomContents(product) ? { perAssortment: true as const } : {};
  if (!slots) return { product, shape: 'none', lines: [], ...perAssortment };

  const partIds = new Set(parts.map((p) => p.id));
  const lines = PART_SLOTS.flatMap((slot): SkeletonLine[] => {
    const quantity = slots[slot] ?? 0;
    if (quantity === 0) return [];
    if (slot === 'cowl' && product.type === 'starter-set') {
      const id = `cowl:${kebab(product.nameEn)}`;
      return [{ position: slot, quantity, id, status: 'guess', existing: partIds.has(id) }];
    }
    return [{ position: slot, quantity, id: null, status: 'unknown' }];
  });
  for (const { accessoryId, quantity } of shape?.accessories ?? []) {
    lines.push({ position: 'accessory', quantity, id: accessoryId, status: 'guess' });
  }
  return { product, shape: printed ? 'printed' : 'type', lines, ...perAssortment };
}

const SHAPE_NOTES: Record<Skeleton['shape'], (type: string) => string> = {
  printed: () => 'Positions from the printed contents.',
  type: (type) => `Contents unpublished; positions from every mapped ${type}.`,
  none: (type) =>
    `Contents unknown: the page prints no part slots and no mapped ${type} establishes a shape.`,
};

const PER_ASSORTMENT_NOTE =
  'Each pack holds one of several sets: these positions describe one set. Map every set as its own entry under `assortments`, with ids in the official lineup order.';

function itemCell(line: SkeletonLine): string {
  if (!line.id) return 'unknown';
  const note = line.existing ? 'existing id' : 'new id';
  return line.position === 'accessory' ? `\`${line.id}\`` : `\`${line.id}\` (${note})`;
}

/**
 * The skeletons as Markdown, for a pull request body or a job summary. Empty
 * when nothing is pending.
 */
export function renderPendingReport(skeletons: Skeleton[], asOf: string): string {
  if (skeletons.length === 0) return '';
  const sections = skeletons.map(({ product, shape, lines, perAssortment }) => {
    const head = [
      `### ${product.code} ${product.nameEn}`,
      '',
      `Released ${product.releaseDate} · [official page](${product.sourceUrl}). ${SHAPE_NOTES[shape](TYPE_NAMES[product.type])}`,
      ...(perAssortment ? ['', PER_ASSORTMENT_NOTE] : []),
    ];
    if (lines.length === 0) return head.join('\n');
    const rows = lines.map(
      (line) =>
        `| ${line.position === 'accessory' ? 'Accessory' : SLOT_NAMES[line.position]} | ${line.quantity} | ${itemCell(line)} | ${line.status} |`,
    );
    return [
      ...head,
      '',
      '| Position | Quantity | Item | Status |',
      '| --- | --- | --- | --- |',
      ...rows,
      '',
      'Tire quantities are totals: split handed pairs (e.g. RW/LW) into separate lines. Colours and crops are always to be read from the shots.',
    ].join('\n');
  });
  return [
    `## Released without a part mapping (as of ${asOf})`,
    '',
    'The catalog update fails until each is mapped in `src/data/br/parts.json` and `src/data/br/product-parts.json`.',
    '',
    sections.join('\n\n'),
    '',
  ].join('\n');
}
