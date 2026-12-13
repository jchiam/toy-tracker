# Spec Delta

## MODIFIED Requirements

### Requirement: Mapping entries may reference accessories

A product's mapping entry SHALL be able to list accessory ids with quantities alongside part ids. An accessory line MAY carry a variant made of a colour label and, optionally, the name of an add-on that ships attached to the accessory in that product; the add-on SHALL NOT be a separate item. Accessory lines SHALL NOT carry variant images. A product whose printed contents are only accessories, such as BR-10, SHALL be mappable.

#### Scenario: Starter set with charger

- **WHEN** a starter set's mapping lists `charger:<slug>` with quantity one
- **THEN** resolving that product's contents yields its parts plus one charger

#### Scenario: BR-10 mapped as a colosseum

- **WHEN** BR-10's mapping lists one `colosseum:<slug>` and no parts
- **THEN** resolving BR-10's contents yields exactly one colosseum

#### Scenario: Accessory colour resolved

- **WHEN** BR-12's mapping lists the Ride Charger with the colour Blue
- **THEN** resolving BR-12's contents yields the charger with the colour Blue

#### Scenario: Accessory add-on resolved

- **WHEN** BR-12's mapping lists the Ride Charger with the add-on Joint Lever
- **THEN** resolving BR-12's contents yields the charger with the add-on Joint Lever, and no item exists for the Joint Lever
