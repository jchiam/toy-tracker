# Tasks

## 1. Catalog data and validation

- [x] 1.1 Add `AccessoryVariant { color: string }` and an optional `variant` on `ProductAccessoryQuantity` in `src/lib/br/types.ts`. In `validateCatalog`, accept a colour-only accessory variant, reject an image or a blank colour, and reject a product listing one item id on two lines. Verify with `validate.test.ts` cases for each `br-data-pipeline` scenario.
- [x] 1.2 Record the colours in `src/data/br/product-parts.json`: Grey on the seven non-BR-12 charger lines, Blue on BR-12's charger (remark reduced to the Joint Lever), White on BR-12's colosseum (remark dropped), Black on BR-10's colosseum. Note the owner's confirmation in each `source`. Verify `validateCatalog` reports no errors.
- [x] 1.3 Carry accessory variants through `resolveProductAccessories` and `resolveProductContents`, and add `itemColor(itemId, productCode)` returning the recorded colour or null. Verify with `catalog.test.ts` cases: BR-12 charger Blue, BR-01 charger Grey, a part's variant colour, null for no product code and for a line without a variant.

## 2. Inventory and product detail

- [x] 2.1 In `src/lib/br/inventory.ts`, give each `ItemGroup` colour buckets (`color`, instances, counts), recorded colours by name and no colour last. Verify with `inventory.test.ts` cases for chargers split by colour, the no-colour bucket last, and a single bucket.
- [x] 2.2 In `InventoryItems.tsx`, render one expandable row per bucket with its own counts when an item has more than one bucket, else the flat list with the colour beside the name. Verify with `InventoryItems.test.tsx` cases matching the four new `br-inventory` scenarios.
- [x] 2.3 In `ProductDetail.tsx`, show an accessory's colour before its remarks on mapped and printed box lines. Verify with `ProductDetail.test.tsx` cases for BR-12 and BR-10.

## 3. Accessory add-on

This group supersedes parts of tasks 1.2 and 1.3. BR-12's Joint Lever moved from the charger remark into `variant.addOn`, and `itemColor` became `itemVariantLabel`.

- [x] 3.1 Add optional `addOn` to `AccessoryVariant`, reject a blank one in `validateCatalog`, and move BR-12's Joint Lever from its charger remark to `variant.addOn`. Verify with `validate.test.ts` cases for an accepted and a blank add-on.
- [x] 3.2 Replace `itemColor` with `itemVariantLabel` (colour, then `with <add-on>`), and group and render inventory rows by that label. Show the same label on product detail box lines. Verify with `catalog.test.ts`, `inventory.test.ts`, `InventoryItems.test.tsx` and `ProductDetail.test.tsx` cases for BR-12's charger.
