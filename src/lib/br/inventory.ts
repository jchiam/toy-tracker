import { itemVariantLabel, resolveItem, type CatalogItem } from './catalog';
import { ACCESSORY_KINDS, SLOTS, type AccessoryKind, type Slot } from './types';
import type { Instance, PackOpening, Purchase } from './inventory-types';

export interface StatusCounts {
  active: number;
  retired: number;
}

/** Instances of one item that share a variant label, with counts by status. */
export interface VariantGroup {
  /**
   * The variant label the source product's mapping records, such as
   * `Blue · with Joint Lever`, or null when none is recorded.
   */
  label: string | null;
  instances: Instance[];
  counts: StatusCounts;
}

/** Every instance of one catalogued item, with counts by status. */
export interface ItemGroup {
  itemId: string;
  /** Null when the catalog no longer knows the id; the raw id is still shown. */
  item: CatalogItem | null;
  instances: Instance[];
  counts: StatusCounts;
  /** Instances split by variant label: recorded labels by name, then none. Never empty. */
  variants: VariantGroup[];
}

/** Items of one slot or accessory kind, in catalog order. */
export interface ItemSection {
  key: Slot | AccessoryKind | 'unknown';
  groups: ItemGroup[];
}

export function countByStatus(instances: Instance[]): StatusCounts {
  return instances.reduce(
    (counts, instance) => ({ ...counts, [instance.status]: counts[instance.status] + 1 }),
    { active: 0, retired: 0 },
  );
}

/**
 * Whether instances of an item can be marked in use directly: any catalogued
 * item that is not a part, so a new accessory kind takes the mark unchanged.
 * Parts are in use only through builds; an unknown id takes no mark.
 */
export function takesInUseMark(item: CatalogItem | null): boolean {
  return item !== null && item.kind !== 'part';
}

/** How many of the given instances are active and marked in use. */
export function countInUse(instances: Instance[]): number {
  return instances.filter((i) => i.status === 'active' && i.inUse).length;
}

function sectionKey(item: CatalogItem | null): ItemSection['key'] {
  if (!item) return 'unknown';
  return item.kind === 'part' ? item.part.slot : item.accessory.kind;
}

function displayName(group: ItemGroup): string {
  if (!group.item) return group.itemId;
  return group.item.kind === 'part' ? group.item.part.nameEn : group.item.accessory.nameEn;
}

/**
 * Splits one item's instances by the variant label their source product
 * records: recorded labels by name, then the instances with none. Instances
 * keep their given order within a label.
 */
export function groupByVariant(
  instances: Instance[],
  labelOf: (instance: Instance) => string | null,
): VariantGroup[] {
  const byLabel = new Map<string | null, Instance[]>();
  for (const instance of instances) {
    const label = labelOf(instance);
    const list = byLabel.get(label);
    if (list) list.push(instance);
    else byLabel.set(label, [instance]);
  }
  return [...byLabel]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : a.localeCompare(b)))
    .map(([label, list]) => ({ label, instances: list, counts: countByStatus(list) }));
}

const defaultLabelOf = (instance: Instance) =>
  itemVariantLabel(instance.itemId, instance.variantProductCode);

/**
 * Groups instances by item id, then arranges the groups into sections: the
 * four part slots, then accessory kinds, then anything the catalog no longer
 * resolves. Sections with no instances are omitted. Within a section, items
 * are ordered by name; within an item, instances keep their given order and
 * are also split by variant label.
 */
export function groupInstancesByItem(
  instances: Instance[],
  resolve: (itemId: string) => CatalogItem | null = resolveItem,
  labelOf: (instance: Instance) => string | null = defaultLabelOf,
): ItemSection[] {
  const byItem = new Map<string, Instance[]>();
  for (const instance of instances) {
    const list = byItem.get(instance.itemId);
    if (list) list.push(instance);
    else byItem.set(instance.itemId, [instance]);
  }

  const groups: ItemGroup[] = [...byItem].map(([itemId, list]) => ({
    itemId,
    item: resolve(itemId),
    instances: list,
    counts: countByStatus(list),
    variants: groupByVariant(list, labelOf),
  }));

  const keys: ItemSection['key'][] = [...SLOTS, ...ACCESSORY_KINDS, 'unknown'];
  return keys.flatMap((key) => {
    const members = groups
      .filter((group) => sectionKey(group.item) === key)
      .sort((a, b) => displayName(a).localeCompare(displayName(b)));
    return members.length > 0 ? [{ key, groups: members }] : [];
  });
}

/** Newest acquisition first; ties broken by creation time, newest first. */
export function sortPurchases(purchases: Purchase[]): Purchase[] {
  return [...purchases].sort(
    (a, b) => b.acquiredAt.localeCompare(a.acquiredAt) || b.createdAt.localeCompare(a.createdAt),
  );
}

export interface PackCounts {
  packs: number;
  opened: number;
  sealed: number;
}

/** How many of a purchase's packs are opened and how many are still sealed. */
export function packCounts(purchase: Purchase, openings: PackOpening[]): PackCounts {
  const opened = openings.filter((o) => o.purchaseId === purchase.id).length;
  return { packs: purchase.quantity, opened, sealed: Math.max(0, purchase.quantity - opened) };
}

/** A purchase's openings, oldest first. */
export function purchaseOpenings(purchase: Purchase, openings: PackOpening[]): PackOpening[] {
  return openings
    .filter((o) => o.purchaseId === purchase.id)
    .sort((a, b) => a.openedAt.localeCompare(b.openedAt) || a.createdAt.localeCompare(b.createdAt));
}

/**
 * The distinct holders of an opening's instances, in instance order: while any
 * exist the opening cannot be undone. `claims` maps instance id to its holder.
 */
export function openingHolders<T>(
  opening: PackOpening,
  instances: Instance[],
  claims: Map<string, T> | undefined,
): T[] {
  const holders = instances
    .filter((i) => i.openingId === opening.id)
    .flatMap((i) => {
      const holder = claims?.get(i.id);
      return holder === undefined ? [] : [holder];
    });
  return [...new Set(holders)];
}
