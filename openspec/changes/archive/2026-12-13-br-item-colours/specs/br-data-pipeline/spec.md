# Spec Delta

## MODIFIED Requirements

### Requirement: Mapping lines may carry remarks

A part or accessory line in a mapping MAY carry remarks: free text about that item in that product, such as a bonus variation. Validation SHALL fail when remarks are present but blank.

#### Scenario: Remark on a charger line

- **WHEN** a charger line carries a remark about a bonus variation
- **THEN** validation accepts it

#### Scenario: Blank remark rejected

- **WHEN** a mapping line carries remarks that are empty or only whitespace
- **THEN** validation fails naming the product and item

## ADDED Requirements

### Requirement: Accessory variant data is validated

An accessory line's variant SHALL carry a non-blank colour label and MAY carry a non-blank add-on name. Validation SHALL fail when an accessory variant has an image, a blank colour, or a blank add-on. Validation SHALL fail when one product's mapping lists the same part or accessory id on more than one line.

#### Scenario: Accessory colour accepted

- **WHEN** a charger line carries a variant with the colour Grey
- **THEN** validation succeeds

#### Scenario: Accessory image rejected

- **WHEN** a charger line's variant carries an image
- **THEN** validation fails naming the product and accessory

#### Scenario: Blank accessory colour rejected

- **WHEN** a charger line's variant has an empty colour
- **THEN** validation fails naming the product and accessory

#### Scenario: Accessory add-on accepted

- **WHEN** a charger line carries a variant with the colour Blue and the add-on Joint Lever
- **THEN** validation succeeds

#### Scenario: Blank accessory add-on rejected

- **WHEN** a charger line's variant has an empty add-on
- **THEN** validation fails naming the product and accessory

#### Scenario: Duplicate line rejected

- **WHEN** a product's mapping lists the same item id on two lines
- **THEN** validation fails naming the product and item
