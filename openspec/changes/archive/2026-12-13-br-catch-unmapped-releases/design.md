# Design

## Context

See proposal.md (Why). Current state that constrains the approach:

- `validateCatalog` (`src/lib/br/validate.ts`) computes `unmapped` from printed contents: `PART_SLOTS.some(slot => contents[slot] > 0)`. BR-11 to BR-13 have `{"body": 1}`, so they drop out. The same function compares every mapping's per-slot totals with printed counts. A BR-11 mapping would currently fail with "maps 1 cowl part(s) but the box contains 0".
- `products.json` is generated, and `contents` mirrors the item page. It cannot be hand-corrected.
- `SHOT_SIZE = 1500` is fixed. The source shots measure 1500×1500 for BR-01 (`assets-toy.bandai.co.jp`) and 1200×1200 for BR-11 and BR-13 (`bandai-a.akamaihd.net`), checked 2026-12-13.
- `purchasableProducts` offers any product with a `product-parts.json` entry. Recording a purchase writes the entry's ids into `br_instances.item_id`, where they are frozen.
- `update-br-data.yml` opens a PR only when `git diff` is non-empty. Its suite step decides whether the PR is a draft.
- The breakdown shots label every part as `<slot>/<name>`, e.g. BR-11 shot 3: `カウル/アビスシャーク`, `シャーシ/アルファ`, `バンパー/レイザーフィン`, `タイヤ/B32`. BR-13 shot 3: `カウル/アイアンクラスト`, `バンパー/フィドラーエッジ`, `タイヤ/C36`. BR-12 shot 4 shows the BR-01 Storm Falcon parts (`カウル/ストームファルコン`, `シャーシ/アルファ`, `バンパー/デュアルブレード`, `タイヤ/RW32&LW32`). Shot 5 shows a `ジョイントレバー` charger add-on, and shots 1 and 6 show a white folding colosseum.

## Goals / Non-Goals

**Goals:**

- Never again let a released, part-bearing product go unmapped without a visible signal.
- Make the signal independent of the wall clock in anything that runs on `main` (tests, pre-commit, CI).
- Draft as much of a mapping as the data supports, with no chance of a draft becoming purchasable.

**Non-Goals:**

- Automatically writing curated mappings, or reading part names out of shots inside the pipeline (no OCR or vision step in CI).
- Parsing the manual viewer pages.
- Changing the inventory or builds model, or the database.
- Tracking the BR-12 Joint Lever as its own item. It is a remark (decision 6a).

## Decisions

**1. Part-bearing is decided by `type`.** `starter-set`, `booster-set` and `set` bear parts. `tool` and `booster-pack` do not. A `booster-pack` is random by definition (BR-14), which the fixed-mapping model cannot express, so a type rule replaces a per-product exemption list. _Alternative:_ an exemptions JSON listing BR-14. Rejected because it needs maintenance for every future pack, and the type already carries the meaning.

**2. Unpublished contents relax the slot check, not the data.** A part-bearing product whose printed contents name no part slot is "unpublished". For those products the mapping is the source of truth: the slot-count comparison is skipped, and the mapping must list at least one part. Printed counts stay authoritative wherever they exist. _Alternatives:_ a hand-curated contents override file, which duplicates the mapping and adds a second place to keep in sync. Or checking against the type's shape, which breaks for `set`, since BR-12 has no sibling of its type.

**3. `shotSize` is a generated product field, set by host.** `scripts/br/catalog.ts` already validates the host per shot. It maps `assets-toy.bandai.co.jp` → 1500 and `bandai-a.akamaihd.net` → 1200, and throws on a mixed-host product. `validateCatalog` reads `product.shotSize` in place of `SHOT_SIZE`. _Alternative:_ read the dimensions from image bytes. Rejected because the pipeline skips already-uploaded shots without fetching them, so the bytes are not always at hand. A host-to-size table is deterministic and matches every shot measured. If Bandai ever serves another size from a known host, that shows up as a wrong crop in review, not as silent corruption, because crops are hand-curated against the real image.

**4. A pure, dated check.** A new module `src/lib/br/pending.ts` exports two pure functions. `pendingMappings(products, productParts, asOf)` returns the released, part-bearing, unmapped products. `draftSkeleton(product, products, productParts, parts)` builds the skeleton. `asOf` is always passed in. Only the entry point `scripts/br/check-releases.ts` reads the clock, passing today's UTC date (decision 6); the data pipeline does not run the check. The unit tests pass fixed dates and never call `new Date()` (spec: "never on the current clock"). This keeps the committed catalog from failing tests on 2026-12-26.

**5. Skeleton derivation.** Positions and quantities come from printed part counts when they exist. Otherwise they come from the shape shared by _every_ mapped product of the same type: per-slot totals plus accessory ids. Today that gives starter-set = cowl 1, bumper 1, tire 4, chassis 1, `charger:ride-charger`, and booster-set = cowl 1, bumper 1, tire 4. If any two mapped products of a type disagree, there is no shape and the skeleton says so. The cowl suggestion for a starter set is `cowl:<kebab(nameEn)>`, marked as a guess. When that id already exists in `parts.json`, the skeleton marks it as an existing part. Tire codes, bumpers, chassis and colours are always marked unknown. The skeleton is rendered as Markdown, a table per product with "unknown" cells, by a pure `renderPendingReport` function, so it can be unit-tested.

**6. The release check fails the update; it never runs on `main`.** A script `scripts/br/check-releases.ts` (`npm run check:br-releases`) loads the committed catalog, calls `pendingMappings` for the current UTC date, prints the rendered report, writes it to `BR_PENDING_REPORT` when that is set, and exits 1 when the list is non-empty. In `update-br-data.yml` it runs after the pipeline as a `continue-on-error` step. When the catalog changed, the PR is a draft if the tests _or_ the release check failed, and the body carries the report. A final step then fails the job whenever the release check failed, so the run is red. When the catalog did not change, the report goes to `$GITHUB_STEP_SUMMARY` and the job fails. `ci.yml` runs the same script only when `github.head_ref` starts with `chore/update-br-data-`, so pushing mappings onto the bot PR turns that check green. The unit suite never calls the clock (decision 4), so `main` and pre-commit cannot fail on a date. _Alternatives:_ a clock-based unit test, rejected because it breaks `main` on release day. Or a tracking issue, rejected because the user wants the update itself to fail and be completed on its PR.

**6a. Mapping remarks.** Part and accessory lines in `product-parts.json` gain an optional `remarks: string`, carried through `ResolvedPart` and the resolved accessories, and shown after the item name in `ProductDetail`. Validation rejects blank remarks. This holds facts that are not separate trackable items: BR-12's Joint Lever (a bonus launcher variation) on its charger line, and the white colourway of its colosseum. Accessory lines still cannot carry a `variant`.

**7. ProductDetail contents.** `ProductDetail` takes the resolved parts it already receives. For an unpublished-contents product with a mapping, it shows per-slot counts summed from the mapping, plus accessory names. Without a mapping it shows "Contents not yet published". Tools are unchanged. The "unpublished" predicate lives in `src/lib/br/contents.ts`, shared with validation so the two cannot drift, and is re-exported from `src/lib/br/catalog.ts`. It cannot live in `catalog.ts` itself: that module loads the catalog JSON through the `@/` alias, which the data pipeline (plain Node) cannot resolve.

**8. Curated data for BR-11 to BR-13, read from the shots, reviewed in the PR.**

- BR-11: `cowl:abyss-shark` (new), `bumper:razor-fin` (new, `レイザーフィン`), `tire:b32` ×4 (new; four identical tires, confirmed by the collection owner on 2026-12-13), `chassis:alpha`, `charger:ride-charger`.
- BR-13: `cowl:iron-crust` (new), `bumper:fiddler-edge` (new, `フィドラーエッジ`), `tire:c36` ×4.
- BR-12: details confirmed item by item with the collection owner. Known so far: `cowl:storm-falcon` in Blue, `bumper:dual-blade` in White, `chassis:alpha` in Navy, `tire:rw32` ×2 and `tire:lw32` ×2 in White, `charger:ride-charger` ×1 with remarks "Blue. Includes a Joint Lever.", and `colosseum:fold-colosseum` ×1 (same as BR-10) with remarks "White.". All BR-12 details confirmed by the collection owner on 2026-12-13.
- English names come from the official EN item page where it names the parts, otherwise from the fan compilation already cited in `source`. Each entry's `source` records where it came from.
- Crops are measured on the 1200px source shots, not on scaled previews.
- `tire:b32` gets a subtitle in line with the existing tire codes, only if the meaning of "B" can be sourced. Otherwise it gets none.

## Risks / Trade-offs

- [A guessed part id gets merged and a purchase is recorded against it, freezing it] → Ids enter `product-parts.json` only by hand, in a PR that lists each new id and its source. Skeletons live only in the report (PR body and job summary).
- [Tire quantity split for B32 (4 identical vs 2+2 handed) is unknown from the shot] → Resolved: the collection owner confirmed four identical tires from the box (2026-12-13), recorded in the BR-11 `source`.
- [Host-based shot size is wrong for some future product] → Crops into a wrongly sized shot look wrong in review. Validation stops crops that fall outside the recorded size.
- [A catalog-update branch name changes and CI stops running the release check] → The branch prefix is defined once in the workflow and matched in `ci.yml`. `scripts/br/workflows.test.ts` pins that the two agree, along with the other lines the release check depends on. No test runs the workflows themselves.
- [`products.json` regeneration adds `shotSize` to every product, a large diff] → One-time change, landed in this change's PR, so the next bot PR stays small.

## Migration Plan

1. Land the code, the regenerated `products.json` (with `shotSize`), the BR-11 to BR-13 data and the workflow change in one PR.
2. Rollback: revert the PR. `products.json` without `shotSize` is the previous shape, and no database change is involved. Purchases already recorded against the new ids stay valid only while those ids remain in `parts.json`, so reverting after purchases exist means keeping the data files.
