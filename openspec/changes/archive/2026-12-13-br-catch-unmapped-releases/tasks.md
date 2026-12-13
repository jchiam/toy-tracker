# Tasks

## 1. Shot size per product

- [x] 1.1 Add `shotSize: number` to `Product` in `src/lib/br/types.ts`. In `scripts/br/catalog.ts`, set it from the shot host (`assets-toy.bandai.co.jp` → 1500, `bandai-a.akamaihd.net` → 1200) and throw `CatalogParseError` naming the product when its shots mix hosts. Verify with new cases in `scripts/br/catalog.test.ts` for both hosts and the mixed case, using the existing fixtures.
- [x] 1.2 Replace the fixed `SHOT_SIZE` in `validateCatalog` with `product.shotSize`, and keep the error naming the size. Verify with a `validate.test.ts` case where a crop reaching x = 1300 fails on a 1200px product and passes on a 1500px one.
- [x] 1.3 Regenerate `src/data/br/products.json` with `npm run data:br`. Verify every product carries `shotSize`, BR-01 to BR-10 have 1500 and BR-11 onwards have 1200, and `npm test` passes.

## 2. Part-bearing by type and unpublished contents

- [x] 2.1 Add shared predicates to `src/lib/br/catalog.ts`: `isPartBearing(product)` (`starter-set`, `booster-set`, `set`) and `hasUnpublishedContents(product)` (part-bearing, with no part slot in `contents`). Verify with unit tests in `catalog.test.ts` covering BR-01, BR-10, BR-11, BR-12 and BR-14 from fixtures.
- [x] 2.2 In `validateCatalog`, compute `unmapped` with `isPartBearing`, add an `unpublished` list, skip the slot-count comparison for unpublished-contents products, and fail when such a product's mapping lists no part. Verify with `validate.test.ts` cases for each new `br-data-pipeline` scenario: body-only starter set reported, its mapping accepted, an accessory-only set mapping rejected, a tool not reported, and a booster pack not reported.
- [x] 2.3 Update `ProductDetail` so an unpublished-contents product shows slot counts summed from its mapping, or "Contents not yet published" when it has none, while tools keep their printed contents. Verify with `ProductDetail.test.tsx` cases matching the three new `br-product-catalog` scenarios, and update the story in `ProductDetail.stories.tsx` if one exists.

## 3. Pending mappings and skeletons

- [x] 3.1 Create `src/lib/br/pending.ts` with `pendingMappings(products, productParts, asOf)`, which is pure and never reads the clock. Verify with `pending.test.ts`: BR-11 is listed for 2026-12-13, BR-15 is not listed for 2026-12-13, BR-15 is listed for 2026-12-26, and BR-14 is never listed.
- [x] 3.2 Add `draftSkeleton(product, products, productParts, parts)`. It takes shape from printed part counts, or from the shape every mapped product of the type shares. It guesses a starter set's cowl as `cowl:<kebab(nameEn)>`, flags an existing id as such, and marks the rest unknown. Verify with tests: the BR-11 skeleton matches the starter-set shape with `cowl:abyss-shark` as a guess, a type whose mappings disagree yields "contents unknown", BR-15 uses its printed counts, and the skeleton output never appears in `PRODUCT_PARTS` or `purchasableProducts`.
- [x] 3.3 Add `renderPendingReport(entries)` that renders Markdown: one section per product with code, name, release date, item URL, and a skeleton table where unknown cells read "unknown". The output is empty when there are no entries. Verify with a snapshot-free test that asserts the headings and cells for BR-11, and the empty case.
- [x] 3.4 Add `scripts/br/check-releases.ts` and an `npm run check:br-releases` script. It loads the committed catalog, runs `pendingMappings` for the current UTC date, prints the report, writes it to `BR_PENDING_REPORT` when that is set, and exits 1 when the list is non-empty. Keep the date handling in a thin entry point over a tested function that takes `asOf`. Verify with a unit test of that function for a non-empty and an empty list, and by running the script locally, where it fails listing BR-11 to BR-13 until group 5 lands.
- [x] 3.5 Add optional `remarks` to mapping part and accessory lines (`types.ts`), carry it through the resolved parts and accessories in `catalog.ts`, and reject blank remarks in `validateCatalog`. Show remarks after the item name in `ProductDetail`. Verify with `validate.test.ts` (blank remarks rejected, real remarks accepted) and `ProductDetail.test.tsx` (remark shown, nothing rendered without one).

## 4. Workflows

- [x] 4.1 In `.github/workflows/update-br-data.yml`, run `npm run check:br-releases` after the pipeline as a `continue-on-error` step with `BR_PENDING_REPORT` set. When the catalog changed, open the PR as a draft if the tests or the release check failed, and append the report to the body. Replace the "New products arrive without part mappings…" line. When the catalog did not change, write the report to `$GITHUB_STEP_SUMMARY`. Finish with a step that fails the job whenever the release check failed. Verify with `actionlint` if available, and by walking through every scenario of "Catalog update fails while a released product has no mapping".
- [x] 4.2 In `.github/workflows/ci.yml`, run `npm run check:br-releases` only when `github.head_ref` starts with `chore/update-br-data-`. Verify that the step is skipped on a normal PR and on `main` pushes by reading the `if:`.

## 5. Curated data for BR-11 to BR-13

- [x] 5.1 Add parts `cowl:abyss-shark`, `bumper:razor-fin`, `tire:b32`, `cowl:iron-crust` and `bumper:fiddler-edge` to `parts.json`, with `nameJa` taken from the breakdown shot labels and `nameEn` from the official EN item page or the fan compilation. Verify that `validateCatalog` reports no errors, and list each new id and its source in the PR body for review.
- [x] 5.2 Add `product-parts.json` entries for BR-11, BR-12 and BR-13 per design decision 8. Set variant colours from the shots, put crop boxes on the 1200px source shots, and add a `source` line to each entry. BR-12 uses the details confirmed with the collection owner (decision 8): White `tire:rw32`/`tire:lw32` ×2 each, `colosseum:fold-colosseum` with a white-colourway remark, and a Joint Lever remark on its charger line. Verify `validateCatalog` errors and `missingImages` are both empty, and check each crop renders the intended part in the dev server catalog.
- [x] 5.3 Flag the B32 tire quantity split (4 identical vs 2+2 handed) as a review item in the PR body, and get confirmation from the collection owner before merge. Verify that the confirmation is recorded in the entry's `source`.
- [x] 5.4 Verify in the dev server that BR-11, BR-12 and BR-13 appear in Record purchase, that their detail pages show mapped counts, and that `npm run check:br-releases` passes.

## 6. Documentation and integration

- [x] 6.1 Update CLAUDE.md. Remove "BR-11 to BR-13 list `本体` only until released". Describe the type-based part-bearing rule, unpublished contents, `shotSize` (replacing the "`validateCatalog` still checks variant crops against 1500px" note), `npm run check:br-releases` and how it fails the update workflow and runs on `chore/update-br-data-` branches, and mapping `remarks`. Also update the CI section. Verify with `npm run format:check`.
- [x] 6.2 Run `npm run lint`, `npm test`, `npm run build` and `npx openspec validate --all`, and verify all pass.

## Workflow follow-up

- After merge, run the update workflow by `workflow_dispatch` and confirm it passes (every release mapped) and that `ci.yml` runs the release check on its next `chore/update-br-data-` branch. `actionlint` 1.7.12 passes on both workflows; shellcheck was not installed, so the `run:` scripts were not linted.
- Archive the change with `npx openspec archive br-catch-unmapped-releases` after the PR merges.
