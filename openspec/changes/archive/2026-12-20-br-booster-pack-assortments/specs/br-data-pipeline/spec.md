# Spec Delta

## MODIFIED Requirements

### Requirement: Curated parts data is validated against the product catalog

Parts, accessories, and the product-to-contents mapping SHALL be maintained as hand-edited JSON under `src/data/br/`. Validation SHALL fail when a mapping references an unknown product code, part id, or accessory id, when an accessory line carries a variant, or when a part id or accessory id does not start with its own slot or kind, and SHALL report products that have no mapping. Whether a product bears parts SHALL be decided by its type: starter sets, booster sets, and sets bear parts; tools and booster packs do not. A part-bearing product whose printed contents name no part slot has unpublished contents; its mapping SHALL NOT be compared against printed slot counts but SHALL list at least one part. A booster pack has random contents and is mapped by its sets; it SHALL be reported as unmapped when it has no mapping entry.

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

- **WHEN** a booster pack with random contents, such as BR-14, has a mapping entry listing its sets
- **THEN** it is not listed as unmapped

#### Scenario: Booster pack reported

- **WHEN** a booster pack with random contents, such as a future Vol.2, has no mapping entry
- **THEN** validation succeeds but lists the product as unmapped

### Requirement: Released products without a mapping are listed

Given a date, the system SHALL list every part-bearing product and every booster pack released on or before that date that has no mapping entry. The result SHALL depend only on the catalog data and the given date, never on the current clock, so committed data cannot start failing checks as time passes.

#### Scenario: Released product listed

- **WHEN** the check runs for 2026-12-13 and BR-11, a starter set released 2026-11-07, has no mapping
- **THEN** BR-11 is listed

#### Scenario: Unreleased product not listed

- **WHEN** the check runs for 2026-12-13 and BR-15 releases on 2026-12-26 with no mapping
- **THEN** BR-15 is not listed

#### Scenario: Same data, later date

- **WHEN** the check runs for 2026-12-26 on the same data
- **THEN** BR-15 is listed

#### Scenario: Released booster pack listed

- **WHEN** the check runs for 2026-12-13 on data where BR-14, a booster pack released 2026-12-05, has no mapping
- **THEN** BR-14 is listed

#### Scenario: Mapped booster pack not listed

- **WHEN** the check runs for 2026-12-13 and BR-14 is mapped with its sets
- **THEN** BR-14 is not listed

### Requirement: A mapping skeleton is drafted for each listed product

For each listed product the system SHALL draft a mapping skeleton for a person to complete. It SHALL give positions and quantities from printed part counts, or from the shape that every mapped product of the same type shares when contents are unpublished, and SHALL mark every unknown as unknown. The cowl of a starter set SHALL be suggested from the product name and marked as a guess. A booster pack's skeleton SHALL state that its positions describe one set and that every set needs its own entry. A skeleton SHALL NOT be written into the curated mapping.

#### Scenario: Starter set with unpublished contents

- **WHEN** BR-11 "Abyss Shark", a starter set with contents `body: 1`, is listed and all mapped starter sets share one cowl, one bumper, four tires, one chassis, and a charger
- **THEN** its skeleton has those positions, suggests `cowl:abyss-shark` as a guess, and marks the bumper, tires, and chassis unknown

#### Scenario: Type with no established shape

- **WHEN** a listed set has unpublished contents and no mapped product of its type exists
- **THEN** its skeleton states that the contents are unknown

#### Scenario: Skeleton not purchasable

- **WHEN** a skeleton is drafted for a product
- **THEN** the product is still not offered for purchase recording

#### Scenario: Booster pack skeleton

- **WHEN** a booster pack with printed contents `tire: 4, sticker: 1` is listed
- **THEN** its skeleton has one tire position of quantity 4 marked unknown and states that it describes one set

## ADDED Requirements

### Requirement: Booster pack sets are validated

A booster pack's mapping SHALL list one or more sets and no parts or accessories of its own; any other product's mapping SHALL list no sets. Each set SHALL have a digits-only id unique within its product and a non-empty colour label. Validation SHALL fail naming the product, and the set where there is one, for any breach.

#### Scenario: BR-14 sets accepted

- **WHEN** BR-14, printed `tire: 4, sticker: 1`, maps six sets of four tires each
- **THEN** validation reports no error for it

#### Scenario: Duplicate set id rejected

- **WHEN** two sets of one product share an id
- **THEN** validation fails naming the product and the id

#### Scenario: Sets on a fixed-contents product rejected

- **WHEN** a starter set's mapping lists sets
- **THEN** validation fails naming the product

#### Scenario: Booster pack with fixed parts rejected

- **WHEN** a booster pack's mapping lists parts outside any set
- **THEN** validation fails naming the product

### Requirement: Each booster pack set is checked like a fixed mapping

Each set's per-slot part counts SHALL equal the product's printed slot contents, each item SHALL appear on at most one line per set, and its variant images SHALL be checked as for any part line. The same item MAY appear in several sets of one product.

#### Scenario: Set with the wrong tire count rejected

- **WHEN** one BR-14 set lists two tires
- **THEN** validation fails naming BR-14 and that set

#### Scenario: Same tire in two sets accepted

- **WHEN** BR-14 sets 3 and 6 each list H36 ×4 in different colours
- **THEN** validation reports no error for it

#### Scenario: Item listed twice in one set rejected

- **WHEN** one set lists H36 on two lines
- **THEN** validation fails naming the product, the set and H36
