# Spec Delta

## MODIFIED Requirements

### Requirement: Product catalog is generated from the official Bandai site

The system SHALL provide a manually run pipeline (`npm run data:br`) that reads the official Baraba Ride lineup page and each linked item page on `toy.bandai.co.jp`, and writes a normalized product catalog to `src/data/br/products.json`. Each product record SHALL contain: BR code, English name, Japanese name, product type (starter set, booster set, set, booster pack, tool), style (upper, spin, dash, or none), price with currency, release date in ISO format, slot-level contents counts, and the source item id and URL. A BR code is `BR-` followed by digits or capital letters.

#### Scenario: Launch lineup generated

- **WHEN** the pipeline runs against the official site
- **THEN** `products.json` contains one record per product code with no duplicates, including BR-01 through BR-16 and BR-CG

#### Scenario: Second-wave types recognised

- **WHEN** an item page names its product a セット (e.g. BR-12) or a ブースターパック (e.g. BR-14)
- **THEN** the product is written with the type `set` or `booster-pack` respectively

#### Scenario: Acronym kept in the English name

- **WHEN** the English item page prints a name containing the acronym `DX` in capitals (e.g. `DX STARTER SET`)
- **THEN** the English name is title-cased with `DX` left in capitals (`DX Starter Set`)

#### Scenario: Output is deterministic

- **WHEN** the pipeline runs twice with no upstream change
- **THEN** the second run produces a byte-identical file, sorted by product code

#### Scenario: Product listed without a style badge

- **WHEN** the lineup lists a product with no style badge (e.g. BR-14, BR-16)
- **THEN** the product is written with no style, and a badge naming an unknown style still fails the run

#### Scenario: Lettered code

- **WHEN** the lineup and item pages name a product with a lettered code (e.g. BR-CG)
- **THEN** the product is written under that code, after every numbered code
