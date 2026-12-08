# Proposal

## Why

The Baraba Ride parts view lists every slot (Cowls, Bumpers, Tires, Chassis) on one long page. Each part card carries a variant strip and a product list, so reaching the chassis or tires means scrolling past every cowl and bumper. The page grows with each product wave. Splitting it by slot lets the user go straight to the slot they are filling.

## What Changes

- The Parts view of the Catalog segment gains a slot sub-navigation: one tab per slot that has parts (Cowls, Bumpers, Tires, Chassis, in that order), styled like the existing Products / Parts and Items / Purchases tabs.
- Each slot has its own address, `/baraba-ride/catalog/parts/<slot>` (`cowl`, `bumper`, `tire`, `chassis`), and shows only that slot's parts. Opening the address directly shows that slot.
- `/baraba-ride/catalog/parts` redirects to the first slot that has parts (`/baraba-ride/catalog/parts/cowl` today). A slot path that names no slot, or a slot with no parts, redirects to the same place. Both redirects replace the history entry.
- The Catalog sub-navigation keeps Parts marked current on every slot address.
- The earlier `?view=parts` link now ends on the first slot's address, through the same redirect.
- Part cards, variant strips and product links are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-part-catalog`: "Parts are browsable by slot" changes from one grouped page to one view per slot, with a slot sub-navigation, per-slot addresses and default / unknown-slot redirects.
- `br-segments`: "Catalog offers Products and Parts views" keeps Parts current on slot addresses; "Earlier query-string links redirect" now ends on the first slot's address.

## Impact

- `src/lib/br/routes.ts`: new `brRoutes.partSlot(slot)` helper.
- `src/pages/baraba-ride/BrPage.tsx`: the `parts` route becomes `parts/*` with an index redirect and a `:slot` route; the Parts tab matches any slot path.
- `src/pages/baraba-ride/PartCatalog.tsx`: renders the slot sub-navigation and one slot's parts.
- Tests and stories: `routes.test.ts`, `BrPage.test.tsx`, `PartCatalog.test.tsx`, `PartCatalog.stories.tsx`, `tests/baraba-ride.spec.ts`.
- No data, catalog, database or dependency changes.
