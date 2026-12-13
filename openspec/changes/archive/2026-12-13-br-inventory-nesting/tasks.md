# Tasks

## 1. Chevrons and tiers

- [x] 1.1 Add a shared chevron to the item, colour-row and purchase summaries in `BrPage.css`: a `::before` in a `--spacing-md` gutter, hidden from screen readers, rotated on `details[open]` with `--transition-fast`. Verify in Storybook that closed rows point right and open rows point down, on Items and Purchases.
- [x] 1.2 Style the tier-2 inset panel: colour rows (`.br-variant-groups`) and, for single-colour items and purchases, the instance list sit in a rounded `--color-bg-elevated` panel inside the card, colour-row labels and counts in small text. Add a wrapper or class in `InventoryItems.tsx` / `InventoryPurchases.tsx` only if the panel needs one. Verify with `InventoryItems.test.tsx` and `InventoryPurchases.test.tsx` passing unchanged.
- [x] 1.3 Indent each nested level by the chevron gutter and give instance lists a left rail under the parent's chevron; remove the `padding-inline: 0` reset on `.br-variant-group .br-instance-list`. Verify in Storybook that a child's text starts where its parent's label starts, at depth 2 and depth 3.

## 2. Instance rows

- [x] 2.1 Make instance rows tier 3: small text for the source label, keep status and tag styles. Verify `InstanceList.test.tsx` passes unchanged.
- [x] 2.2 Give instance-row actions a quiet style, scoped to `.br-instance .br-instance-actions button` (the build views share `.br-instance-actions` and keep bordered buttons): no border or fill until `:hover` or `:focus-visible`, `min-height: 36px` kept, `.br-danger` colour kept. Leave `.br-instance-confirm` and `.br-purchase-actions` buttons bordered. Verify in Storybook that keyboard focus on an instance button shows a visible outline and that Delete is red.

## 3. Narrow screens

- [x] 3.1 In the existing `@media (max-width: 640px)` block, make the tier-2 panel span the card edge to edge (no side margin; square top corners, bottom corners following the card's), keeping the gutter indent and rail. Verify in a 375px Storybook screenshot that all three levels are distinguishable and nothing overflows horizontally.

## 4. Stories and checks

- [x] 4.1 Add expanded states to the stories: `InventoryItems` with the Ride Charger and one colour row open, `InventoryPurchases` with a purchase open. Verify both render at 1280px and 375px and match the spec scenarios under "Inventory lists show their nesting".
- [x] 4.2 Run `npm run format:check`, `npm run lint`, `npm test`, `npm run build` and `npx openspec validate br-inventory-nesting`. Verify all pass.
- [x] 4.3 Add a Playwright layout test to `tests/baraba-ride.spec.ts`, `inventory nesting reads as three levels`, at 1280px and 375px with mocked charger instances: levels indented, instance text aligned with its colour label, rail, smaller colour-row text, chevron turns on open, quiet instance buttons, no horizontal overflow. Verify it passes in chromium.

## Workflow follow-up

- Verify with `/opsx:verify`, then archive with `/opsx:archive` after review.
