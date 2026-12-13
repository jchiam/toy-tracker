# Tasks

## 1. Inventory sub-label

- [x] 1.0 Add `"subtitle": "Blade"` to `tire:b32` in `src/data/br/parts.json` (provisional, chosen by the collection owner 2026-12-13). Verify `validateCatalog` reports no errors and the parts view test suite passes.
- [x] 1.1 In `src/pages/baraba-ride/InventoryItems.tsx`, render a part's `subtitle` after the Japanese name sub-label in the item summary, reusing the `br-part-subtitle` style or a matching inline class. Render nothing for parts without one and for accessories. Verify with `InventoryItems.test.tsx` cases for each `br-inventory` scenario: RW32 shows "Right Wing", Storm Falcon shows its Japanese name only, B32 shows "Blade", and Ride Charger shows its Japanese name only.
- [x] 1.2 Check that the subtitle sits on the summary line with the counts on wide and phone widths, using the `Populated` and `PhoneWidth` stories in `InventoryItems.stories.tsx`, which already include RW32. Verify by viewing both stories in Storybook, or by confirming that the existing summary flex layout, which wraps, needs no CSS change.
