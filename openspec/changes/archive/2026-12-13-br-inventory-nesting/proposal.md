# Proposal

## Why

When an inventory item is expanded, its colour rows and instance rows sit at the same left edge, in the same text size, with the same dividers as the item row above them, so the item reads as the first entry of a flat list rather than a heading. The deepest level is also the loudest: every instance row carries three bordered buttons, which draws the eye to the leaves instead of the headings. The summary rows lay out with `display: flex`, which drops the browser's disclosure triangle, so nothing shows which rows open or how deep the user is.

## What Changes

- Inventory lists show three visually distinct levels: the item or purchase row as a header, colour rows inside an inset panel beneath it, and instance rows as indented leaves with a guide rail.
- Every expandable row (item, colour, purchase) shows a disclosure chevron that turns when the row is open.
- Each nested level is indented by the chevron's width, so a level's text starts where its parent's label starts.
- Colour rows and instance rows use smaller text than the row above them; the header row keeps the item's totals the most prominent counts.
- Instance actions (mark in use or free, retire, reactivate, delete) become quiet buttons: no border or fill until hovered or focused, Delete still in the danger colour, tap target unchanged.
- On narrow screens (640px and below) the inset panel spans the full width of its card, so the indentation costs no more width than it does on desktop.
- The Purchases view gets the same treatment, since it shares the instance list.
- No change to what is listed, to counts, or to any action's behaviour.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-inventory`: adds a requirement that the nested levels of an inventory list are visually distinguishable and that expandable rows show whether they are open.

## Impact

- `src/pages/baraba-ride/BrPage.css`: item, colour, purchase and instance list styles; a shared chevron for summary rows; quiet instance buttons; a narrow-screen rule in the existing 640px breakpoint.
- `src/pages/baraba-ride/InventoryItems.tsx`, `InventoryPurchases.tsx`: wrapper elements or class names where the inset panel needs one. `InstanceList.tsx` markup unchanged unless a hook class is needed.
- Stories for `InventoryItems`, `InventoryPurchases` and `InstanceList` gain an expanded state to check the levels.
- No data, service, hook or database change. Existing tests query by role and name and should pass unchanged.
