# Spec Delta

## MODIFIED Requirements

### Requirement: Only mapped contents are trackable

Contents printed on a product page that have no corresponding mapping line SHALL NOT be trackable. The generic `body` contents label SHALL NOT become an item; a tool listing it is tracked only through a bespoke accessory line, and a part-bearing product listing it (unpublished contents) is tracked only through the part and accessory lines of its mapping. Stickers SHALL NOT be catalogued.

#### Scenario: Sticker not an item

- **WHEN** a product's printed contents include stickers and its mapping lists no sticker line
- **THEN** no item exists for the stickers and the product's resolved contents omit them

#### Scenario: Body label not an item

- **WHEN** a product's printed contents are `body: 1` and it has no mapping entry
- **THEN** the product's resolved contents are empty and it is not offered for purchase recording

#### Scenario: Unpublished contents tracked through the mapping

- **WHEN** BR-11's printed contents are `body: 1` and its mapping lists a cowl, a bumper, four tires, a chassis, and a charger
- **THEN** its resolved contents are those mapped lines, no item exists for the body label, and it is offered for purchase recording
