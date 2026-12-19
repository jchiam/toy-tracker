/** Rows of the Baraba Ride inventory tables, as the app reads them. */

export type InstanceStatus = 'active' | 'retired';

/** Reserved for condition tracking; no flow sets it yet. */
export type Condition = 'mint' | 'used' | 'worn';

/** One recorded purchase of a catalogued product. */
export interface Purchase {
  id: string;
  profileId: string;
  productCode: string;
  /** Boxes bought: 1, except for a booster pack, whose packs start sealed. */
  quantity: number;
  /** ISO date, `YYYY-MM-DD`. */
  acquiredAt: string;
  note: string;
  createdAt: string;
}

/**
 * Most packs one booster pack purchase can record. Kept here, not in the
 * service, so the purchase dialog can read it without loading Supabase.
 */
export const MAX_PACKS = 100;

/** One opened booster pack of a purchase, and the set it held. */
export interface PackOpening {
  id: string;
  profileId: string;
  purchaseId: string;
  /** The set's variant source, `<product code>/<set id>`, e.g. `BR-14/3`. */
  variantSource: string;
  /** ISO date, `YYYY-MM-DD`. */
  openedAt: string;
  createdAt: string;
}

/** One physical item the user owns. */
export interface Instance {
  id: string;
  profileId: string;
  /** Part id (`cowl:…`) or accessory id (`charger:…`). */
  itemId: string;
  /**
   * Variant source the item came from, when known: a product code, or
   * `<product code>/<set id>` for an item from an opened booster pack.
   */
  variantProductCode: string | null;
  /** Purchase it was expanded from, when any. */
  purchaseId: string | null;
  /** Pack opening it came from, when it came from a booster pack. */
  openingId: string | null;
  status: InstanceStatus;
  /** Marked in active use. Only an active, non-part instance can be marked; parts are in use through builds. */
  inUse: boolean;
  condition: Condition | null;
  note: string;
  createdAt: string;
  updatedAt: string;
}

/** What the user supplies when adding instances outside a purchase. */
export interface NewInstance {
  itemId: string;
  variantProductCode: string | null;
}

/** Database column shapes, snake_case as PostgREST returns them. */
export interface PurchaseRow {
  id: string;
  profile_id: string;
  product_code: string;
  quantity: number;
  acquired_at: string;
  note: string;
  created_at: string;
}

export interface InstanceRow {
  id: string;
  profile_id: string;
  item_id: string;
  variant_product_code: string | null;
  purchase_id: string | null;
  opening_id: string | null;
  status: InstanceStatus;
  in_use: boolean;
  condition: Condition | null;
  note: string;
  created_at: string;
  updated_at: string;
}

export function purchaseFromRow(row: PurchaseRow): Purchase {
  return {
    id: row.id,
    profileId: row.profile_id,
    productCode: row.product_code,
    quantity: row.quantity,
    acquiredAt: row.acquired_at,
    note: row.note,
    createdAt: row.created_at,
  };
}

export function instanceFromRow(row: InstanceRow): Instance {
  return {
    id: row.id,
    profileId: row.profile_id,
    itemId: row.item_id,
    variantProductCode: row.variant_product_code,
    purchaseId: row.purchase_id,
    openingId: row.opening_id,
    status: row.status,
    inUse: row.in_use,
    condition: row.condition,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface PackOpeningRow {
  id: string;
  profile_id: string;
  purchase_id: string;
  variant_source: string;
  opened_at: string;
  created_at: string;
}

export function packOpeningFromRow(row: PackOpeningRow): PackOpening {
  return {
    id: row.id,
    profileId: row.profile_id,
    purchaseId: row.purchase_id,
    variantSource: row.variant_source,
    openedAt: row.opened_at,
    createdAt: row.created_at,
  };
}
