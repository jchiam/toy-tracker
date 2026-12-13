# Tasks

## 1. Database

- [x] 1.1 Add migration `supabase/migrations/20261213000000_add_br_instance_in_use.sql`: `in_use BOOLEAN NOT NULL DEFAULT false` on `br_instances`, plus `br_instances_in_use_active_check` and `br_instances_in_use_not_part_check` as in design.md. The header carries a manual checklist covering: mark an active charger (succeeds), mark a retired instance (check violation), mark a part (check violation), retire a marked instance without clearing it (check violation), retire while clearing it (succeeds), delete a marked instance (succeeds). Verify the file applies cleanly with `npm run db:push` against the dev project and that each checklist step gives its expected result. (Verified against the local stack: the migration applied with `supabase start` and all six steps gave their expected result in a rolled-back transaction. The remote push stays a deploy step.)

## 2. Domain and data access

- [x] 2.1 Add `inUse: boolean` to `Instance` and `in_use` to `InstanceRow` in `src/lib/br/inventory-types.ts`, map it in `instanceFromRow`, and default it to `false` in `makeInstance` (`src/test/br-inventory.ts`). Verify with `npx tsc -b` and the existing inventory-types tests.
- [x] 2.2 Add `takesInUseMark(item)` to `src/lib/br/` (true for accessories, false for parts and unknown ids) and `countInUse(instances)` to `src/lib/br/inventory.ts` (active and marked only). Verify with unit tests covering a charger, a colosseum, an accessory of an invented kind, a part, `null`, and counts that ignore retired and unmarked instances.
- [x] 2.3 In `src/services/br/inventory.ts`, add `in_use` to the instance select list, add `setInstanceInUse(id, inUse)` failing as "mark item in use" or "mark item free", and make `setInstanceStatus(id, 'retired')` send `in_use: false` in the same patch. Verify with MSW service tests: the in-use patch body, the retire patch body carrying `in_use: false`, the reactivate patch body not touching `in_use`, and the failure messages.
- [x] 2.4 Add `setInstanceInUse` to `BrInventoryActions` and `useBrInventory`, refetching after the write like the other actions, and to `makeActions`. Verify with the hook test that the action calls the service and refetches.

## 3. Inventory UI

- [x] 3.1 In `InstanceList.tsx`, add `onSetInUse` to `InstanceListActions`. On active instances whose item takes the mark, show "Mark in use" or "Mark free". Show an "In use" badge on a marked instance. Offer no mark action on parts, retired instances or unknown items. Verify with `InstanceList.test.tsx` cases for each spec scenario under "Non-part instances can be marked in use" and "Instance lists show the in-use mark".
- [x] 3.2 Wire `onSetInUse` in `InventoryItems.tsx` and `InventoryPurchases.tsx`. Extend `ItemCounts` to show "N in use · M free" from `countInUse`, per item and per variant row. Verify with `InventoryItems.test.tsx` cases "In use and free", "Nothing in use" and "Colour counts in use", and an `InventoryPurchases.test.tsx` case showing a marked instance.
- [x] 3.3 Cover the retire path in the UI. Retiring a marked charger leaves it retired with no badge, and reactivating shows it active and unmarked. Verify with `InventoryItems.test.tsx` against `makeInventory` state.
- [x] 3.4 Update stories (`InstanceList.stories.tsx`, `InventoryItems.stories.tsx`) with marked chargers and a marked colosseum. Verify they render in Storybook at desktop and phone widths.

## 4. Documentation and checks

- [x] 4.1 Update `CLAUDE.md`'s inventory architecture note. It should cover the `in_use` column, its two check constraints, that any non-part item takes the mark through `takesInUseMark`, and that retire clears it. Verify by reading the note against design.md.
- [x] 4.2 Run `npm run format:check`, `npm run lint`, `npm test`, `npm run build` and `npx openspec validate br-instance-in-use`. Verify all pass.

## Workflow follow-up

- Verify with `/opsx:verify`, then archive with `/opsx:archive` after review.
