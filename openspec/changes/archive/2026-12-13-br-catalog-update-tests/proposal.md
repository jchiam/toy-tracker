# Proposal

## Why

The second run of the weekly catalog workflow fetched the new products (BR-15, BR-16, BR-CG). It then failed before opening a pull request. The bot's `git commit` ran the husky pre-commit hook, and the unit suite failed for two reasons:

- The committed-data test only accepted numbered codes in image paths, so BR-CG's shots failed it.
- The catalog page tests, and the catalog e2e spec, hardcoded the current product list and the per-filter counts.

Every new product would break them the same way, and the hook failure meant no pull request was opened, so nobody would see the new data.

## What Changes

- The image-path check in the committed-data test accepts lettered codes (`BR-CG`).
- The catalog page tests and the catalog e2e spec derive their expected lists and counts from the committed catalog. Each list is still pinned to known members, so an empty result cannot pass.
- The workflow skips the husky hooks on its own commit and runs the unit suite as a separate step. When the suite fails, the pull request still opens, as a draft whose body says the tests failed. A pull request opened with `GITHUB_TOKEN` does not trigger `ci.yml`, so the body also says how to start CI.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-data-pipeline`: "Catalog is refreshed by a weekly workflow" adds the unit-suite step and the draft pull request on failure.

## Impact

- `.github/workflows/update-br-data.yml`
- `src/lib/br/validate.test.ts`, `src/pages/baraba-ride/ProductCatalog.test.tsx`, `tests/baraba-ride.spec.ts`
- `CLAUDE.md`: CI section.
