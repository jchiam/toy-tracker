# Spec Delta

## MODIFIED Requirements

### Requirement: Curated parts data is validated against the product catalog

Parts, accessories, and the product-to-contents mapping SHALL be maintained as hand-edited JSON under `src/data/br/`. Validation SHALL fail when a mapping references an unknown product code, part id, or accessory id, when an accessory line carries a variant, or when a part id or accessory id does not start with its own slot or kind, and SHALL report products that have no mapping. Whether a product bears parts SHALL be decided by its type: starter sets, booster sets, and sets bear parts; tools and booster packs do not. A part-bearing product whose printed contents name no part slot has unpublished contents; its mapping SHALL NOT be compared against printed slot counts but SHALL list at least one part.

#### Scenario: Unknown reference rejected

- **WHEN** the mapping references a product code, part id, or accessory id that does not exist
- **THEN** validation fails and names the offending reference

#### Scenario: Accessory with a variant rejected

- **WHEN** a mapping line for an accessory id carries a variant
- **THEN** validation fails and names the product and accessory

#### Scenario: Unmapped products reported

- **WHEN** a part-bearing product has no mapping entry
- **THEN** validation succeeds but lists the product as unmapped

#### Scenario: Slot counts still checked for parts only

- **WHEN** a mapping lists parts and a charger for a product
- **THEN** the per-slot part counts are compared against the printed slot contents and the charger line is not counted toward any slot

#### Scenario: Starter set with only a body label reported

- **WHEN** a starter set's printed contents are `body: 1` and it has no mapping entry
- **THEN** validation succeeds but lists the product as unmapped and as having unpublished contents

#### Scenario: Mapping for unpublished contents accepted

- **WHEN** a starter set's printed contents are `body: 1` and its mapping lists a cowl, a bumper, four tires, and a chassis
- **THEN** validation reports no slot-count error for it

#### Scenario: Mapping for unpublished contents with no parts rejected

- **WHEN** a set's printed contents are `body: 1` and its mapping lists only accessories
- **THEN** validation fails naming the product

#### Scenario: Tool not reported

- **WHEN** a tool such as BR-10 has printed contents `body: 1`
- **THEN** it is neither listed as unmapped nor as having unpublished contents

#### Scenario: Booster pack not reported

- **WHEN** a booster pack with random contents, such as BR-14, has no mapping entry
- **THEN** it is not listed as unmapped

### Requirement: Part variant data is validated

Each product-to-part mapping entry MAY carry a variant: a colour label and an image reference made of a shot number and a crop box. Validation SHALL fail when a variant's shot number is not one of its product's recorded shots, when a crop box is not made of non-negative integers with positive width and height, or when the box extends beyond its product's recorded shot size. Validation SHALL report mapping entries that have no variant image.

#### Scenario: Shot out of range

- **WHEN** a variant references shot 6 of a product with five shots
- **THEN** validation fails naming the product, part, and shot

#### Scenario: Crop outside the shot

- **WHEN** a variant's crop box extends beyond the shot's bounds
- **THEN** validation fails naming the product and part

#### Scenario: Crop inside a launch shot but outside a second-wave shot

- **WHEN** a variant of a product whose shots are 1200 pixels square has a crop box reaching x = 1300
- **THEN** validation fails naming the product and part

#### Scenario: Variant image missing

- **WHEN** a mapping entry has no variant image
- **THEN** validation succeeds but lists the entry as lacking an image

## ADDED Requirements

### Requirement: Product shot size is recorded

The pipeline SHALL record on each product the pixel side length of its square official shots, determined by the shot host: 1500 for `assets-toy.bandai.co.jp` and 1200 for `bandai-a.akamaihd.net`. A product whose shots come from both hosts SHALL fail the run naming the product.

#### Scenario: Launch product

- **WHEN** a product's shots are served from `assets-toy.bandai.co.jp`
- **THEN** its record carries a shot size of 1500

#### Scenario: Second-wave product

- **WHEN** a product's shots are served from `bandai-a.akamaihd.net`
- **THEN** its record carries a shot size of 1200

#### Scenario: Mixed hosts

- **WHEN** one product's shots come from both hosts
- **THEN** the run fails naming the product and writes nothing

### Requirement: Released products without a mapping are listed

Given a date, the system SHALL list every part-bearing product released on or before that date that has no mapping entry. The result SHALL depend only on the catalog data and the given date, never on the current clock, so committed data cannot start failing checks as time passes.

#### Scenario: Released product listed

- **WHEN** the check runs for 2026-12-13 and BR-11, a starter set released 2026-11-07, has no mapping
- **THEN** BR-11 is listed

#### Scenario: Unreleased product not listed

- **WHEN** the check runs for 2026-12-13 and BR-15 releases on 2026-12-26 with no mapping
- **THEN** BR-15 is not listed

#### Scenario: Same data, later date

- **WHEN** the check runs for 2026-12-26 on the same data
- **THEN** BR-15 is listed

### Requirement: A mapping skeleton is drafted for each listed product

For each listed product the system SHALL draft a mapping skeleton for a person to complete. It SHALL give positions and quantities from printed part counts, or from the shape that every mapped product of the same type shares when contents are unpublished, and SHALL mark every unknown as unknown. The cowl of a starter set SHALL be suggested from the product name and marked as a guess. A skeleton SHALL NOT be written into the curated mapping.

#### Scenario: Starter set with unpublished contents

- **WHEN** BR-11 "Abyss Shark", a starter set with contents `body: 1`, is listed and all mapped starter sets share one cowl, one bumper, four tires, one chassis, and a charger
- **THEN** its skeleton has those positions, suggests `cowl:abyss-shark` as a guess, and marks the bumper, tires, and chassis unknown

#### Scenario: Type with no established shape

- **WHEN** a listed set has unpublished contents and no mapped product of its type exists
- **THEN** its skeleton states that the contents are unknown

#### Scenario: Skeleton not purchasable

- **WHEN** a skeleton is drafted for a product
- **THEN** the product is still not offered for purchase recording

### Requirement: Catalog update fails while a released product has no mapping

The weekly workflow SHALL check, as of its run date, for released products without a mapping, and SHALL fail while any remain. When the catalog changed, it SHALL still open the pull request, as a draft whose body lists each such product with its skeleton. When the catalog did not change, the run SHALL fail and list them in its job summary. On a catalog-update pull request branch, CI SHALL run the same check as of the current date.

#### Scenario: New data with an unmapped release

- **WHEN** a weekly run changes the catalog while BR-11 is released and unmapped
- **THEN** the run fails and opens a draft pull request whose body lists BR-11 and its skeleton

#### Scenario: Product crosses its release date with no data change

- **WHEN** a weekly run finds no catalog change but BR-15 has passed its release date with no mapping
- **THEN** the run fails, its job summary lists BR-15 and its skeleton, and no pull request is created

#### Scenario: Mappings pushed onto the update pull request

- **WHEN** the maintainer pushes mappings for every listed product onto a catalog-update branch
- **THEN** the release check in CI passes on that branch

#### Scenario: Main unaffected by the date

- **WHEN** a commit lands on `main` after a product's release date while that product has no mapping
- **THEN** the unit suite and `main` CI do not fail because of it

### Requirement: Mapping lines may carry remarks

A part or accessory line in a mapping MAY carry remarks: free text about that item in that product, such as a bonus variation or a colourway. Validation SHALL fail when remarks are present but blank.

#### Scenario: Remark on a charger line

- **WHEN** BR-12's charger line carries the remark that a Joint Lever is included as a bonus launcher variation
- **THEN** validation accepts it

#### Scenario: Blank remark rejected

- **WHEN** a mapping line carries remarks that are empty or only whitespace
- **THEN** validation fails naming the product and item
