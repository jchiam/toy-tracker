import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { ensureProfile } from '@/services/profile';
import {
  PRODUCTS,
  assortmentItemIds,
  hasRandomContents,
  resolveProductContents,
} from '@/lib/br/catalog';
import {
  instanceFromRow,
  packOpeningFromRow,
  purchaseFromRow,
  type Instance,
  type InstanceRow,
  type InstanceStatus,
  type NewInstance,
  type PackOpening,
  type PackOpeningRow,
  type Purchase,
  type PurchaseRow,
} from '@/lib/br/inventory-types';

const PURCHASE_COLUMNS = 'id, profile_id, product_code, quantity, acquired_at, note, created_at';
const INSTANCE_COLUMNS =
  'id, profile_id, item_id, variant_product_code, purchase_id, opening_id, status, in_use, condition, note, created_at, updated_at';
const OPENING_COLUMNS = 'id, profile_id, purchase_id, variant_source, opened_at, created_at';

/** Most packs one booster pack purchase can record. */
export const MAX_PACKS = 100;

function fail(action: string, message: string): never {
  throw new Error(`Could not ${action}: ${message}`);
}

export async function listPurchases(
  userId: string,
  client: SupabaseClient = supabase,
): Promise<Purchase[]> {
  const { data, error } = await client
    .from('br_purchases')
    .select(PURCHASE_COLUMNS)
    .eq('profile_id', userId)
    .order('acquired_at', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) fail('load purchases', error.message);
  return (data as PurchaseRow[]).map(purchaseFromRow);
}

export async function listInstances(
  userId: string,
  client: SupabaseClient = supabase,
): Promise<Instance[]> {
  const { data, error } = await client
    .from('br_instances')
    .select(INSTANCE_COLUMNS)
    .eq('profile_id', userId)
    .order('created_at', { ascending: true });
  if (error) fail('load inventory', error.message);
  return (data as InstanceRow[]).map(instanceFromRow);
}

export async function listPackOpenings(
  userId: string,
  client: SupabaseClient = supabase,
): Promise<PackOpening[]> {
  const { data, error } = await client
    .from('br_pack_openings')
    .select(OPENING_COLUMNS)
    .eq('profile_id', userId)
    .order('opened_at', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) fail('load pack openings', error.message);
  return (data as PackOpeningRow[]).map(packOpeningFromRow);
}

export interface RecordPurchaseInput {
  productCode: string;
  /** ISO date, `YYYY-MM-DD`. */
  acquiredAt: string;
  note?: string;
  /** Packs bought; required for a booster pack and refused for any other product. */
  packs?: number;
}

/**
 * Records a purchase. A booster pack purchase records its number of packs,
 * all sealed, and creates no instances: each pack is opened later. Any other
 * purchase expands the product's mapped contents into one instance per unit.
 * Not atomic: if the instances cannot be written the purchase is deleted
 * again and the error surfaces.
 */
export async function recordPurchase(
  userId: string,
  input: RecordPurchaseInput,
  client: SupabaseClient = supabase,
): Promise<Purchase> {
  const product = PRODUCTS.find((p) => p.code === input.productCode);
  if (product && hasRandomContents(product)) return recordPackPurchase(userId, input, client);
  if (input.packs !== undefined) {
    fail('record purchase', `${input.productCode} is not sold in packs`);
  }
  const contents = resolveProductContents(input.productCode);
  if (!contents) fail('record purchase', `${input.productCode} has no contents mapping`);

  await ensureProfile(userId, client);

  const { data, error } = await client
    .from('br_purchases')
    .insert({
      profile_id: userId,
      product_code: input.productCode,
      acquired_at: input.acquiredAt,
      note: input.note ?? '',
    })
    .select(PURCHASE_COLUMNS)
    .single();
  if (error) fail('record purchase', error.message);
  const purchase = purchaseFromRow(data as PurchaseRow);

  const rows = contents.flatMap(({ item, quantity }) =>
    Array.from({ length: quantity }, () => ({
      profile_id: userId,
      item_id: item.kind === 'part' ? item.part.id : item.accessory.id,
      variant_product_code: input.productCode,
      purchase_id: purchase.id,
    })),
  );
  if (rows.length > 0) {
    const { error: instanceError } = await client.from('br_instances').insert(rows);
    if (instanceError) {
      await client.from('br_purchases').delete().eq('id', purchase.id);
      fail('record purchase', instanceError.message);
    }
  }
  return purchase;
}

async function recordPackPurchase(
  userId: string,
  input: RecordPurchaseInput,
  client: SupabaseClient,
): Promise<Purchase> {
  const packs = input.packs;
  if (packs === undefined || !Number.isInteger(packs) || packs < 1 || packs > MAX_PACKS) {
    fail('record purchase', `the number of packs must be a whole number from 1 to ${MAX_PACKS}`);
  }
  await ensureProfile(userId, client);
  const { data, error } = await client
    .from('br_purchases')
    .insert({
      profile_id: userId,
      product_code: input.productCode,
      quantity: packs,
      acquired_at: input.acquiredAt,
      note: input.note ?? '',
    })
    .select(PURCHASE_COLUMNS)
    .single();
  if (error) fail('record purchase', error.message);
  return purchaseFromRow(data as PurchaseRow);
}

/**
 * Opens one sealed pack of a booster pack purchase as one of its product's
 * sets: records the opening and creates the set's items in one transaction.
 * The database refuses an opening beyond the purchase's pack count.
 */
export async function openPack(
  purchase: Pick<Purchase, 'id' | 'productCode'>,
  setId: string,
  client: SupabaseClient = supabase,
): Promise<string> {
  const itemIds = assortmentItemIds(purchase.productCode, setId);
  if (!itemIds || itemIds.length === 0) {
    fail('open pack', `${purchase.productCode} has no set ${setId}`);
  }
  const { data, error } = await client.rpc('br_open_pack', {
    p_purchase_id: purchase.id,
    p_set_id: setId,
    p_item_ids: itemIds,
  });
  if (error) fail('open pack', error.message);
  return data as string;
}

/**
 * Undoes a pack opening: deletes it, and the database cascades to its items.
 * Refused by the database while a build holds any of them.
 */
export async function undoPackOpening(
  openingId: string,
  client: SupabaseClient = supabase,
): Promise<void> {
  const { error } = await client.from('br_pack_openings').delete().eq('id', openingId);
  if (error) fail('undo pack opening', error.message);
}

/** Adds `quantity` standalone instances of one item. */
export async function addInstances(
  userId: string,
  item: NewInstance,
  quantity: number,
  client: SupabaseClient = supabase,
): Promise<void> {
  if (!Number.isInteger(quantity) || quantity < 1) fail('add items', 'quantity must be at least 1');
  await ensureProfile(userId, client);
  const rows = Array.from({ length: quantity }, () => ({
    profile_id: userId,
    item_id: item.itemId,
    variant_product_code: item.variantProductCode,
  }));
  const { error } = await client.from('br_instances').insert(rows);
  if (error) fail('add items', error.message);
}

export async function setInstanceStatus(
  instanceId: string,
  status: InstanceStatus,
  note: string | undefined,
  client: SupabaseClient = supabase,
): Promise<void> {
  const patch: Partial<InstanceRow> = { status, updated_at: new Date().toISOString() };
  // A retired instance is never in use; the database refuses the pair.
  if (status === 'retired') patch.in_use = false;
  if (note !== undefined) patch.note = note;
  const { error } = await client.from('br_instances').update(patch).eq('id', instanceId);
  if (error) fail(status === 'retired' ? 'retire item' : 'reactivate item', error.message);
}

/** Marks a non-part instance in use or free. The database refuses parts and retired instances. */
export async function setInstanceInUse(
  instanceId: string,
  inUse: boolean,
  client: SupabaseClient = supabase,
): Promise<void> {
  const { error } = await client
    .from('br_instances')
    .update({ in_use: inUse, updated_at: new Date().toISOString() })
    .eq('id', instanceId);
  if (error) fail(inUse ? 'mark item in use' : 'mark item free', error.message);
}

export async function updateInstanceNote(
  instanceId: string,
  note: string,
  client: SupabaseClient = supabase,
): Promise<void> {
  const { error } = await client
    .from('br_instances')
    .update({ note, updated_at: new Date().toISOString() })
    .eq('id', instanceId);
  if (error) fail('update note', error.message);
}

export async function deleteInstance(
  instanceId: string,
  client: SupabaseClient = supabase,
): Promise<void> {
  const { error } = await client.from('br_instances').delete().eq('id', instanceId);
  if (error) fail('delete item', error.message);
}

/** Deletes a purchase; the database cascades to its instances. */
export async function deletePurchase(
  purchaseId: string,
  client: SupabaseClient = supabase,
): Promise<void> {
  const { error } = await client.from('br_purchases').delete().eq('id', purchaseId);
  if (error) fail('delete purchase', error.message);
}
