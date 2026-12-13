# Spec Delta

## MODIFIED Requirements

### Requirement: Product detail shows contents

Selecting a product SHALL show its slot-level contents and, when a part mapping exists, the named parts it contains, with a link to the official product page. A part-bearing product whose printed contents name no part slot SHALL NOT show its generic body label as contents: it SHALL show slot counts derived from its mapping when one exists, and otherwise state that the contents are not yet published. Each product's detail SHALL have its own URL, `/baraba-ride/catalog/products/<code>`, and SHALL offer a link back to the product list.

#### Scenario: Mapped product

- **WHEN** the user opens a product that has a part mapping
- **THEN** its named cowl, bumper, tires, and chassis (where included) are listed

#### Scenario: Unmapped product

- **WHEN** the user opens a product with no part mapping
- **THEN** only slot-level counts are shown, with no guessed part names

#### Scenario: Unpublished contents, mapped

- **WHEN** the user opens BR-11, whose printed contents are `body: 1` and whose mapping lists one cowl, one bumper, four tires, and one chassis
- **THEN** the contents show those slot counts, not "Body × 1", and the named parts are listed

#### Scenario: Unpublished contents, unmapped

- **WHEN** the user opens a starter set whose printed contents are `body: 1` and which has no mapping
- **THEN** the contents section states that the contents are not yet published, with no guessed part names

#### Scenario: Tool keeps its printed contents

- **WHEN** the user opens BR-10, a tool whose printed contents are `body: 1`
- **THEN** its printed contents are shown as before

#### Scenario: Product selected from the list

- **WHEN** the user selects BR-07 in the product list
- **THEN** the address becomes `/baraba-ride/catalog/products/BR-07` and that product's detail is shown

#### Scenario: Detail opened by URL

- **WHEN** a signed-in user opens `/baraba-ride/catalog/products/BR-01` directly
- **THEN** the detail of BR-01 is shown

#### Scenario: Back to the list

- **WHEN** the user activates the link back to the product list from a product's detail
- **THEN** the address becomes `/baraba-ride/catalog` and the product list is shown

#### Scenario: Unknown product code

- **WHEN** a signed-in user opens `/baraba-ride/catalog/products/BR-99` and no product has that code
- **THEN** a message naming the code is shown together with the product list

## ADDED Requirements

### Requirement: Product detail shows mapping remarks

When a mapping line carries remarks, the product detail SHALL show them with that item in the product's named contents.

#### Scenario: Charger remark shown

- **WHEN** the user opens BR-12, whose charger line remarks that a Joint Lever is included
- **THEN** the charger is listed with that remark

#### Scenario: No remark

- **WHEN** a mapping line has no remarks
- **THEN** the item is listed as before, with no empty remark
