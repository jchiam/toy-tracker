# Tasks

## 1. Routes and slot helper

- [x] 1.1 Add `brRoutes.partSlot(slot)` to `src/lib/br/routes.ts`; verify a `routes.test.ts` case expects `/baraba-ride/catalog/parts/tire` for `tire`
- [x] 1.2 Add `slotsWithParts(parts)` to `src/lib/br/catalog.ts`, returning the slots with at least one part in `SLOTS` order; verify unit tests cover the full catalog (`cowl`, `bumper`, `tire`, `chassis`) and a parts list missing a slot

## 2. Slot view

- [x] 2.1 Give `PartCatalog` a `slot` prop: render the `Part slots` `br-tabs` nav (one link per `slotsWithParts` entry, `SLOT_HEADINGS` labels, `aria-current` on the current slot), then only that slot's section; verify `PartCatalog.test.tsx` asserts tab order, the current tab, and that a bumper view shows the three bumpers and no cowl, tire or chassis
- [x] 2.2 Rework the remaining `PartCatalog.test.tsx` cases (variants, sources, unknown source, accessories) to render the slot that holds their part; verify `npx vitest run src/pages/baraba-ride/PartCatalog.test.tsx` passes
- [x] 2.3 Update `PartCatalog.stories.tsx` to pass a `slot` (one story per slot, or a `slot` control); verify each story renders in `npm run storybook`

## 3. Routing in BrPage

- [x] 3.1 Change the `parts` route in `CatalogSegment` to `parts/*` with a `PartsRoute`: an index `Navigate replace` to the first slot, and a `:slot` route that renders `PartCatalog` for a slot with parts and otherwise `Navigate replace` to `brRoutes.parts`; verify `BrPage.test.tsx` cases for `/catalog/parts` → `/catalog/parts/cowl`, `/catalog/parts/wing` → `/catalog/parts/cowl`, and `/catalog/parts/tire` showing the tires
- [x] 3.2 Mark the Catalog Parts tab current on `${brRoutes.parts}/*`; verify a `BrPage.test.tsx` case shows Parts current on `/catalog/parts/tire` and Products not current
- [x] 3.3 Update the existing `BrPage.test.tsx` parts cases (the `?view=parts` redirect table, "shows the parts view and links from a part to its product", "opens the parts view by address") to the slot addresses; verify selecting Tires in the slot nav moves the address to `/catalog/parts/tire`, and `npx vitest run src/pages/baraba-ride/BrPage.test.tsx` passes

## 4. End-to-end

- [x] 4.1 Update `tests/baraba-ride.spec.ts`: the parts-view case lands on `/catalog/parts/cowl`, selects Chassis before following `Alpha found in`, and checks back returns to the Cowls tab; the earlier-links case expects `/catalog/parts/cowl` and the Cowls heading; the image case opens `/catalog/parts/cowl`. Verify `npx playwright test --project=chromium` passes
- [x] 4.2 Extend the phone-width case to open `/catalog/parts/cowl` and assert the `Part slots` nav is visible with no horizontal overflow; verify it passes in all three browsers with `npm run test:e2e`

## 5. Integration

- [x] 5.1 Run `npx openspec validate br-parts-slot-tabs --strict`, `npm run format:check`, `npm run lint`, `npm run test` and `npm run build`; verify all pass

## Workflow follow-up

- Implement on a branch named for this change. toy-tracker is currently on `feat/br-release-date-label`, which has nothing to do with it.
- Archive the change after merge with `npx openspec archive br-parts-slot-tabs`. CI fails on an active change with incomplete tasks.
