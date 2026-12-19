import type {
  Accessory,
  CropBox,
  Part,
  Product,
  ProductPartQuantity,
  ProductParts,
  Slot,
} from './types';
// The extension lets the data pipeline, which runs this file on plain Node, resolve it.
import { hasRandomContents, hasUnpublishedContents, isPartBearing } from './contents.ts';

const PART_SLOTS: Slot[] = ['cowl', 'bumper', 'tire', 'chassis'];

export interface CatalogValidation {
  /** Problems that make the curated data unusable. Empty when valid. */
  errors: string[];
  /** Codes of part-bearing products and booster packs that have no mapping yet. */
  unmapped: string[];
  /** Codes of part-bearing products whose page prints no part slot (only a body label). */
  unpublished: string[];
  /** Mapping entries with no variant image, as `<product code> <part id>`. */
  missingImages: string[];
}

const ASSORTMENT_ID = /^[0-9]+$/;

/**
 * Checks part lines (a fixed mapping's, or one assortment's) and returns their
 * per-slot quantities. `where` names the lines in messages, e.g. `BR-14 set 3`.
 */
function checkPartLines(
  where: string,
  lines: ProductPartQuantity[],
  product: Product,
  partsById: Map<string, Part>,
  errors: string[],
  missingImages: string[],
): Map<Slot, number> {
  const perSlot = new Map<Slot, number>();
  for (const { partId, quantity, variant } of lines) {
    const part = partsById.get(partId);
    if (!part) {
      errors.push(`${where} references unknown part "${partId}"`);
      continue;
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      errors.push(`${where} has invalid quantity ${quantity} for "${partId}"`);
      continue;
    }
    perSlot.set(part.slot, (perSlot.get(part.slot) ?? 0) + quantity);

    const image = variant?.image;
    const shots = product.images.length;
    if (!image) {
      missingImages.push(`${where} ${partId}`);
    } else if (!Number.isInteger(image.shot) || image.shot < 1 || image.shot > shots) {
      errors.push(
        `${where} "${partId}" variant uses shot ${image.shot} but the product has ${shots}`,
      );
    } else if (!isValidCrop(image.crop, product.shotSize)) {
      errors.push(`${where} "${partId}" variant crop is not inside the ${product.shotSize}px shot`);
    }
  }
  return perSlot;
}

/** Fails each part slot whose mapped quantity differs from the printed contents. */
function checkSlotCounts(
  where: string,
  perSlot: Map<Slot, number>,
  product: Product,
  errors: string[],
): void {
  for (const slot of PART_SLOTS) {
    const expected = product.contents[slot] ?? 0;
    const actual = perSlot.get(slot) ?? 0;
    if (actual !== expected) {
      errors.push(`${where} maps ${actual} ${slot} part(s) but the box contains ${expected}`);
    }
  }
}

/** Fails an item listed on more than one line: colour is looked up by source and item. */
function checkOneLinePerItem(where: string, items: string[], errors: string[]): void {
  const listed = new Set<string>();
  for (const item of items) {
    if (listed.has(item)) errors.push(`${where} lists "${item}" on more than one line`);
    listed.add(item);
  }
}

function isValidCrop({ x, y, w, h }: CropBox, size: number): boolean {
  return (
    [x, y, w, h].every((n) => Number.isInteger(n) && n >= 0) &&
    w > 0 &&
    h > 0 &&
    x + w <= size &&
    y + h <= size
  );
}

/**
 * Checks the hand-curated parts and accessories data against the generated
 * product catalog. Unknown references and unusable variant images are errors;
 * products without a mapping and entries without a variant image are only
 * reported. Slot counts are checked for parts only; accessories never count
 * toward a slot.
 */
export function validateCatalog(
  products: Product[],
  parts: Part[],
  productParts: ProductParts[],
  accessories: Accessory[] = [],
): CatalogValidation {
  const errors: string[] = [];
  const productsByCode = new Map(products.map((p) => [p.code, p]));
  const partsById = new Map<string, Part>();
  const accessoriesById = new Map<string, Accessory>();

  for (const part of parts) {
    if (partsById.has(part.id)) errors.push(`Duplicate part id "${part.id}"`);
    if (!part.id.startsWith(`${part.slot}:`)) {
      errors.push(`Part id "${part.id}" does not match its slot "${part.slot}"`);
    }
    if (part.subtitle !== undefined && part.subtitle.trim() === '') {
      errors.push(`Part "${part.id}" has an empty subtitle`);
    }
    partsById.set(part.id, part);
  }

  for (const accessory of accessories) {
    if (accessoriesById.has(accessory.id)) {
      errors.push(`Duplicate accessory id "${accessory.id}"`);
    }
    if (!accessory.id.startsWith(`${accessory.kind}:`)) {
      errors.push(`Accessory id "${accessory.id}" does not match its kind "${accessory.kind}"`);
    }
    accessoriesById.set(accessory.id, accessory);
  }

  const mapped = new Set<string>();
  const missingImages: string[] = [];
  for (const entry of productParts) {
    const product = productsByCode.get(entry.productCode);
    if (!product) {
      errors.push(`Mapping references unknown product "${entry.productCode}"`);
      continue;
    }
    if (mapped.has(entry.productCode)) {
      errors.push(`Product "${entry.productCode}" is mapped more than once`);
    }
    mapped.add(entry.productCode);

    if (hasRandomContents(product)) {
      checkAssortments(entry, product, partsById, errors, missingImages);
      continue;
    }
    if (entry.assortments !== undefined) {
      errors.push(`${entry.productCode} is not a booster pack, so its mapping cannot list sets`);
    }

    // Colour is looked up by product and item, so each item has one line per product.
    checkOneLinePerItem(
      entry.productCode,
      [...entry.parts, ...(entry.accessories ?? [])].map((line) =>
        'partId' in line ? line.partId : line.accessoryId,
      ),
      errors,
    );
    for (const line of [...entry.parts, ...(entry.accessories ?? [])]) {
      const item = 'partId' in line ? line.partId : line.accessoryId;
      if (line.remarks !== undefined && line.remarks.trim() === '') {
        errors.push(`${entry.productCode} "${item}" has empty remarks`);
      }
    }

    const perSlot = checkPartLines(
      entry.productCode,
      entry.parts,
      product,
      partsById,
      errors,
      missingImages,
    );

    for (const line of entry.accessories ?? []) {
      const { accessoryId, quantity } = line;
      if (!accessoriesById.has(accessoryId)) {
        errors.push(`${entry.productCode} references unknown accessory "${accessoryId}"`);
        continue;
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        errors.push(`${entry.productCode} has invalid quantity ${quantity} for "${accessoryId}"`);
      }
      // Hand-edited JSON can hold fields the type forbids, so check the raw shape.
      const variant = line.variant as Record<string, unknown> | undefined;
      if (variant && 'image' in variant) {
        errors.push(
          `${entry.productCode} "${accessoryId}" is an accessory and cannot have a variant image`,
        );
      }
      if (variant && (typeof variant.color !== 'string' || variant.color.trim() === '')) {
        errors.push(`${entry.productCode} "${accessoryId}" variant has no colour`);
      }
      if (
        variant &&
        'addOn' in variant &&
        (typeof variant.addOn !== 'string' || variant.addOn.trim() === '')
      ) {
        errors.push(`${entry.productCode} "${accessoryId}" variant has an empty add-on`);
      }
    }

    // Unpublished contents print no slot counts to check: the mapping is the record.
    if (hasUnpublishedContents(product)) {
      if (entry.parts.length === 0) {
        errors.push(
          `${entry.productCode} has unpublished contents, so its mapping must list its parts`,
        );
      }
      continue;
    }
    checkSlotCounts(entry.productCode, perSlot, product, errors);
  }

  const unmapped = products
    .filter((p) => (isPartBearing(p) || hasRandomContents(p)) && !mapped.has(p.code))
    .map((p) => p.code);
  const unpublished = products.filter(hasUnpublishedContents).map((p) => p.code);

  return { errors, unmapped, unpublished, missingImages };
}

/**
 * A booster pack is mapped by its assortments: one or more, each checked like
 * a fixed mapping against the printed contents, and nothing outside them.
 */
function checkAssortments(
  entry: ProductParts,
  product: Product,
  partsById: Map<string, Part>,
  errors: string[],
  missingImages: string[],
): void {
  const code = entry.productCode;
  if (entry.parts.length > 0 || (entry.accessories ?? []).length > 0) {
    errors.push(`${code} is a booster pack, so its mapping must list its contents in sets only`);
  }
  const assortments = entry.assortments ?? [];
  if (assortments.length === 0) {
    errors.push(`${code} is a booster pack, so its mapping must list at least one set`);
  }
  const ids = new Set<string>();
  for (const assortment of assortments) {
    const where = `${code} set ${assortment.id}`;
    if (typeof assortment.id !== 'string' || !ASSORTMENT_ID.test(assortment.id)) {
      errors.push(`${code} has a set with invalid id "${String(assortment.id)}"`);
    } else if (ids.has(assortment.id)) {
      errors.push(`${code} lists set id "${assortment.id}" more than once`);
    }
    ids.add(assortment.id);
    if (typeof assortment.color !== 'string' || assortment.color.trim() === '') {
      errors.push(`${where} has no colour`);
    }
    if (assortment.remarks !== undefined && assortment.remarks.trim() === '') {
      errors.push(`${where} has empty remarks`);
    }
    const lines = Array.isArray(assortment.parts) ? assortment.parts : [];
    checkOneLinePerItem(
      where,
      lines.map((l) => l.partId),
      errors,
    );
    for (const line of lines) {
      if (line.remarks !== undefined && line.remarks.trim() === '') {
        errors.push(`${where} "${line.partId}" has empty remarks`);
      }
    }
    const perSlot = checkPartLines(where, lines, product, partsById, errors, missingImages);
    checkSlotCounts(where, perSlot, product, errors);
  }
}
