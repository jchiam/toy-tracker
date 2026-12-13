# Proposal

## Why

The Items view groups instances by item id. All Ride Chargers form one group, and each instance shows only its source product. The owner has grey chargers from the starter sets and a blue one from BR-12, and cannot tell at a glance how many of each they hold. Parts have the same problem: 48 mapping lines record a `variant.color`, but the inventory never shows it. Accessory colours exist only as free text in BR-12's remarks ("Blue.", "White."), and validation forbids variants on accessory lines.

## What Changes

- Accessory mapping lines may carry a variant made of a colour (`variant.color`) and optionally an add-on (`variant.addOn`): a piece that ships attached to that accessory in that product and is not tracked separately, such as BR-12's Joint Lever. The variant's label is its colour, followed by `with <add-on>` when one is recorded (`Blue · with Joint Lever`). A variant image stays parts-only, and validation rejects `image` on an accessory line. Validation also rejects a product that lists the same item on two lines, because colour is looked up by item and product.
- Curated data:
  - The Ride Charger is Grey in the seven products other than BR-12, and Blue in BR-12.
  - The Fold Colosseum is Black in BR-10 and White in BR-12.
  - BR-12's charger carries the add-on Joint Lever.
  - BR-12's colour and Joint Lever remarks are replaced by these variants.
  - Colours confirmed by the collection owner, 2026-12-13.
- An instance's variant label is derived from its item and source product through the mapping. It is not stored. An instance with no source, or one whose line has no variant, has no recorded colour.
- In the Items view, an item whose instances span more than one colour bucket shows one row per variant label, with its own active, in-builds, free and retired counts. Each row expands to its instances. An item with a single bucket keeps the flat list and shows its variant label beside the name when known.
- Product detail shows an accessory's variant label on its box line, as it already does for part colours.

**Decisions (user):**

- Colours appear as sub-groups with their own counts.
- The treatment covers parts as well as accessories.
- Grey is the generic charger colour.
- Black is the BR-10 colosseum colour.
- BR-12's Joint Lever belongs in the blue charger's label, not in a remark.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-accessory-catalog`: accessory lines may carry a variant of a colour and an optional add-on.
- `br-data-pipeline`: accessory variant validation, the duplicate-line check, and the remark example (BR-12's charger no longer carries one).
- `br-inventory`: the Items view sub-groups instances by colour.
- `br-product-catalog`: product detail shows accessory colours.

## Impact

- Code:
  - `src/lib/br/types.ts`, `src/lib/br/validate.ts`, `src/lib/br/catalog.ts`, `src/lib/br/inventory.ts`.
  - `src/pages/baraba-ride/InventoryItems.tsx`, `src/pages/baraba-ride/ProductDetail.tsx`, and their tests and stories.
- Data: `src/data/br/product-parts.json`.
- No database change and no id change. A loose item added without a source product has no colour.
