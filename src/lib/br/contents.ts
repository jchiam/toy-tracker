/**
 * What a product's box holds, as far as the printed contents can say. Kept free
 * of the catalog JSON so the data pipeline (plain Node) can import it.
 */
import type { Product, ProductType, Slot } from './types';

// Type-only imports: the pipeline runs this file on Node, which resolves no extensionless value import.
const PART_SLOTS: Slot[] = ['cowl', 'bumper', 'tire', 'chassis'];

/**
 * Types whose boxes hold a fixed set of named parts. Tools hold none, and a
 * booster pack's contents are random, which a fixed mapping cannot express.
 */
const PART_BEARING_TYPES: ProductType[] = ['starter-set', 'booster-set', 'set'];

/** Whether a product's box holds named parts, decided by its type. */
export function isPartBearing(product: Product): boolean {
  return PART_BEARING_TYPES.includes(product.type);
}

/**
 * A part-bearing product whose page prints no part slot (only the generic
 * `本体` label): Bandai has not published its breakdown, so its mapping, not
 * its printed contents, says what is in the box.
 */
export function hasUnpublishedContents(product: Product): boolean {
  return isPartBearing(product) && !PART_SLOTS.some((slot) => (product.contents[slot] ?? 0) > 0);
}

/**
 * A product whose every pack holds one of several fixed assortments, chosen at
 * random: a booster pack. Mapped by its assortments, never by fixed parts.
 */
export function hasRandomContents(product: Product): boolean {
  return product.type === 'booster-pack';
}
