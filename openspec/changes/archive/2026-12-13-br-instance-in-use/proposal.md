# Proposal

## Why

Parts show whether they are in use because a built build holds them, but chargers and colosseums can never be held by a build, so the inventory always reports every one of them as free. The user wants to see which chargers and colosseums are in active use, and the same need will arise for any other non-part item the catalog tracks later.

## What Changes

- An active instance of any non-part item (today every accessory: chargers and colosseums) can be marked in use and marked free again. The mark is a plain yes/no with no link to builds, no location and no date.
- Which items take the mark is decided by a rule, not a list: every item that is not a part. A new accessory kind added to the catalog gets the mark with no code change. Parts keep using builds and can never be marked directly.
- The Items view shows "N in use · M free" for an item (and for each of its variant rows) when any of its active instances is marked, the same way parts show in-builds and free counts.
- Instance lists show the mark on a marked instance, in both the Items and Purchases views.
- Retiring a marked instance clears the mark in the same write; reactivating leaves it cleared. Deleting a marked instance, or a purchase containing one, is not blocked by the mark.
- The database refuses the mark on a retired instance and on a part instance.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-inventory`: adds marking non-part instances in use; changes retiring to clear the mark; changes the Items view counts to show in-use and free counts for marked items.

## Impact

- Database: new migration adding `in_use BOOLEAN NOT NULL DEFAULT false` to `br_instances`, with check constraints tying it to active, non-part instances. Existing rows default to not in use; no backfill.
- Code: `src/lib/br/inventory-types.ts` (row mapping), `src/services/br/inventory.ts` (select list, new in-use write, retire clears the mark), `src/hooks/useBrInventory.ts` (new action), `src/lib/br/` (the rule for which items take the mark, in-use counting), `src/pages/baraba-ride/InstanceList.tsx`, `InventoryItems.tsx`, `InventoryPurchases.tsx`, test helpers in `src/test/br-inventory.ts`, stories, and `CLAUDE.md`'s inventory architecture note.
- Builds are untouched.
