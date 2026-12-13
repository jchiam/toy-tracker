# Proposal

## Why

BR-11, BR-12 and BR-13 were released in November and early December 2026. None of them can be recorded as a purchase, and nothing reported it. Their official item pages still list only `・本体…1` after release, so the pipeline stores `contents: {"body": 1}`. Validation decides whether a product carries parts from its printed contents, so it treated these products as part-free and never listed them as unmapped. The weekly update PR also says nothing about released products that still need a mapping. The CLAUDE.md claim that these pages list `本体` "only until released" turned out to be wrong.

## What Changes

- Validation decides whether a product carries parts from its `type`, not from its printed contents. `starter-set`, `booster-set` and `set` carry parts. `tool` does not. `booster-pack` is excluded because its contents are random. A product whose printed contents name no part slot is reported as having unpublished contents.
- The slot-count check is skipped for products with unpublished contents, so a curated mapping can be added for them. Printed counts are still enforced wherever they exist.
- Each product records the pixel size of its official shots: 1500 for the launch host, 1200 for the second-wave host. Variant crop boxes are validated against that size instead of a fixed 1500.
- A pure check, given a date, lists products that are released by that date and part-carrying but have no mapping. For each one it drafts a mapping skeleton: positions and quantities from the printed contents or the type's established shape, plus a cowl guessed from the product name for starter sets. Every unknown is marked as such. Skeletons are never written to `product-parts.json`.
- The catalog update fails while a released product lacks a mapping. The weekly run checks against its run date. When the catalog changed, the PR opens as a draft that lists the products with their skeletons. When it did not change, the run itself fails and lists them in the job summary. On a catalog-update PR branch, CI runs the same release check against today's date, so pushing the missing mappings onto the PR turns it green. The release check never runs in the unit suite or on `main`, so committed data cannot start failing on its own when a date passes.
- Mapping lines may carry `remarks`, free text shown with the item on the product detail. BR-12 uses this to note the Joint Lever, a bonus launcher variation, on its charger line, and the white colourway of its colosseum.
- Product detail stops showing `本体 × 1` for a part-carrying product with unpublished contents. It shows counts from the mapping when one exists, and a "contents not published" note when none does.
- New curated data: mappings for BR-11 (Abyss Shark), BR-12 (DX Starter Set) and BR-13 (Iron Crust). These need new parts `cowl:abyss-shark`, `bumper:razor-fin`, `tire:b32`, `cowl:iron-crust` and `bumper:fiddler-edge`, read from the official breakdown shots. They are delivered for review in the PR.
- CLAUDE.md is corrected.

**Decision (user).** An unmapped release fails the catalog update. The maintainer completes the update by pushing mappings onto its PR. The date check stays out of the unit suite and `main` CI. It runs only in the update workflow and on catalog-update PR branches.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-data-pipeline`: part-carrying is decided by type, with unpublished contents recognised. Shot size is recorded per product, and crops are validated against it. A dated check for released products without a mapping drafts their skeletons. The catalog update fails on such products. Mapping remarks are validated.
- `br-accessory-catalog`: the `body` label rule covers part-bearing products with unpublished contents, tracked through their mapping.
- `br-product-catalog`: product detail for a part-carrying product with unpublished contents, and display of mapping remarks.

## Impact

- `src/lib/br/validate.ts`, `src/lib/br/types.ts` (`Product.shotSize`) and a new pure skeleton module under `src/lib/br/`.
- `scripts/br/catalog.ts` and `scripts/br/pipeline.ts` (shot size, report output), `scripts/br/fetch-catalog.ts`.
- `src/data/br/products.json` (regenerated with `shotSize`), plus `parts.json` and `product-parts.json` (new curated entries).
- `src/pages/baraba-ride/ProductDetail.tsx`.
- `.github/workflows/update-br-data.yml` (release check step, draft and summary) and `.github/workflows/ci.yml` (release check on catalog-update branches). A new `npm run check:br-releases` script.
- CLAUDE.md.
- No database change. New catalog ids are frozen once a purchase is recorded against them, so the new part ids must be reviewed before merge.
