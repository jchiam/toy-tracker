# Proposal

## Why

The first run of the weekly catalog workflow failed: `BR-14: cannot parse style — unknown style ""`. Bandai changed the lineup page. BR-14 lost its style badge (it used to carry `-tool`), and the new BR-16 has none either. The lineup also lists three new products, one of them with a lettered code: BR-CG Garuda Eagle, a Crush Gear 25th-anniversary collab starter set. Every code pattern and the output sort assume `BR-` followed by digits, so BR-CG would fail next.

## What Changes

- A lineup entry with no style badge has no style (`null`). A badge naming an unknown style still fails the run.
- A product code is `BR-` followed by digits or capitals (`BR-01`, `BR-CG`), in the lineup and in both item-page title patterns.
- `products.json` is sorted with numbered codes first, in number order, then lettered codes alphabetically.
- The lineup fixture is refreshed from the live page, and trimmed BR-CG item fixtures are added.
- No data change here: the weekly workflow adds BR-15, BR-16 and BR-CG in its own pull request.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-data-pipeline`: "Product catalog is generated from the official Bandai site" covers lettered codes, products with no style badge, and the code sort order.

## Impact

- `scripts/br/catalog.ts`: lineup style reading, code patterns, sort.
- `scripts/br/catalog.test.ts`, `scripts/br/__fixtures__/`: tests and fixtures.
