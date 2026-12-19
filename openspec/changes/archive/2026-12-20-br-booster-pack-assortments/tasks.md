# Tasks

## 1. Catalog model and BR-14 data

- [x] 1.1 Add `ProductAssortment` (`id`, `color`, `remarks?`, `parts`) and optional `assortments` on `ProductParts` in `src/lib/br/types.ts`. Add `hasRandomContents(product)` (true for `booster-pack`) to `src/lib/br/contents.ts`. Verify that `npx tsc -b` passes.
- [x] 1.2 Add `variantSourceKey(code, setId)` and `resolveVariantSource(key)` to `src/lib/br/catalog.ts`. Make `itemVariantLabel` resolve a set's line for a `<code>/<id>` key. Verify with `catalog.test.ts` cases using inline fixtures:
  - a plain code resolves as before;
  - `BR-14/3` resolves to the product and set 3;
  - an unknown set returns null;
  - H36 under `/3` and `/6` returns two different colours.
- [x] 1.3 Make `findPartSources` and `findPartVariants` return one row per set for a booster pack, with an optional `assortment`, ordered by product code then set id. Verify with `catalog.test.ts` cases for a part in two sets and for a part in a pack only.
- [x] 1.4 Add a booster-pack branch to `validateCatalog` (`src/lib/br/validate.ts`), and report unmapped booster packs. Verify with a `validate.test.ts` case for each `br-data-pipeline` "Booster pack sets are validated" scenario, and with "Booster pack reported".
- [x] 1.5 Include released booster packs in `pendingMappings`, and mark their skeleton `perAssortment`. Print that note in the `check:br-releases` output. Replace the "BR-14 never listed" case in `pending.test.ts` with the released-and-unmapped and mapped cases. Verify with `npx vitest run src/lib/br/pending.test.ts` and `npm run check:br-releases`.
- [x] 1.6 Add `tire:p32` and `tire:p36` to `src/data/br/parts.json` with the subtitle "Plate" (provisional, chosen by the collection owner on 2026-12-19). Add the BR-14 entry to `product-parts.json` with 6 sets in the shot-3 lineup order. Set 1 carries remarks marking it rare. Read crops from shot 1 at 1200px as design decision 6 describes: 7 crops, with LW32 and RW32 sharing one crop in sets 2 and 5. Record the source (official lineup shots 1, 3 and 4). Verify that the catalog validation unit test passes with BR-14 mapped and no errors.
- [x] 1.7 Check each of the 7 crops visually: open its CDN URL and confirm it frames only the named tire(s). Each one is a metered `e-bgremove` transform. Verify by listing the 7 URLs checked in the PR description.

## 2. Database

- [x] 2.1 Write `supabase/migrations/<timestamp>_add_br_pack_openings.sql`. It adds:
  - `br_purchases.quantity`;
  - the `br_pack_openings` table with its index and the four RLS policies;
  - `br_instances.opening_id` with its index;
  - `br_open_pack` as design decision 4 describes, with its grants.

  Put a manual checklist in the header covering: open within the count, open beyond the count, another user's purchase, undo, undo while a tire is claimed, purchase-delete cascade, and two concurrent opens. Verify by applying the full migration history to a throwaway `postgres:16` container with a stub `auth` schema and running every checklist line, each giving its expected outcome.

- [x] 2.2 Add `quantity` to `Purchase`/`PurchaseRow`. Add `PackOpening`/`PackOpeningRow` and `opening_id` to `src/lib/br/inventory-types.ts`. Extend the `src/test/br-inventory.ts` builders. Verify that `npx tsc -b` passes.

## 3. Inventory services and hook

- [x] 3.1 In `src/services/br/inventory.ts`, add these functions:
  - `listPackOpenings`;
  - an explicit pack path in `recordPurchase` that takes `packs` and writes no instances;
  - `openPack(purchaseId, product, setId)`, which expands the set into item ids and calls `br_open_pack`;
  - `undoPackOpening(openingId)`.

  Verify with `inventory.test.ts` MSW cases for the request shapes and the error messages, and that a fixed-contents purchase is unchanged.

- [x] 3.2 Load openings in `useBrInventory`, expose `openPack`/`undoPackOpening`, and refetch after each one. Add pure helpers to `src/lib/br/inventory.ts`: sealed and opened counts per purchase, and the builds that hold an opening's instances. Verify with `useBrInventory.test.ts` and `inventory.test.ts` cases.

## 4. UI

- [x] 4.1 `RecordPurchaseDialog`: show a Packs field (1 to 100) for a booster pack and pass it through. Add BR-14 to the purchasable options and update the exact option count in `RecordPurchaseDialog.test.tsx`. Verify with a test that records 12 packs.
- [x] 4.2 `InventoryPurchases`:
  - Show packs, sealed and opened counts.
  - Add an _Open a pack_ dialog that lists the sets with colour, id, tire summary and crop image.
  - List openings under the expanded purchase, with _Undo_ behind a confirmation. Refuse undo with the held build names.

  Add stories for a sealed, a partly opened and a fully opened purchase. Verify with `InventoryPurchases.test.tsx` cases for each `br-inventory` added scenario that the UI can reach.

- [x] 4.3 Route every source lookup through `resolveVariantSource`: `partDisplay.ts`, `InstanceList.tsx`, `BuildPosition.tsx` and the `AddItemsDialog` source picker. A source label reads `BR-14 Random Tire Collection Vol.1 · Set 3`. Verify with tests for an instance and a build position from `BR-14/3`, and confirm that `grep -rn "code === .*variantProductCode" src` finds nothing outside `catalog.ts`.
- [x] 4.4 `ProductDetail`: list a booster pack's sets, with the "each pack holds one set" note. Add a story for BR-14. Verify with `ProductDetail.test.tsx` cases for "BR-14 sets shown" and "Set part shows its set's variant".
- [x] 4.5 `PartCatalog`: show set-level sources and variants labelled `<code>/<id>`. `PlanPartPicker`: offer set-level variants. Verify with `PartCatalog.test.tsx` cases for H36, LW32 and P36, and with a `PlanPartPicker.test.tsx` case that fills all tires with H36 `BR-14/6`.

## 5. Docs and integration

- [x] 5.1 Update `CLAUDE.md`:
  - booster packs are mapped by sets;
  - `variant_product_code` holds a variant source, `<code>` or `<code>/<set id>`;
  - sealed packs, openings and `br_open_pack`.

  Update the README inventory section if it describes purchase recording. Verify by reading the changed paragraphs against design decisions 2 to 4.

- [x] 5.2 Run `npm run lint`, `npm run format:check`, `npm run test`, `npm run build`, `npx playwright test --project=chromium` and `npx openspec validate --all`. All must pass.
- [x] 5.3 In the running app, signed in against the dev project:
  - record a 12-pack BR-14 purchase;
  - open 2 packs as sets 2 and 5;
  - confirm that the Items view splits LW32 and RW32 into Blue and Yellow rows;
  - plan and mark built a machine with `BR-14/2` tires;
  - confirm that undo is refused for that opening and allowed for the other.

## Workflow follow-up

- Apply the migration with `npm run db:push` (with the user's go-ahead: it changes the live project), then rerun the checklist's read-only lines against it.

- Open the pull request only once every task is checked: CI fails on an active change with unchecked tasks.
- Archive the change after review.
