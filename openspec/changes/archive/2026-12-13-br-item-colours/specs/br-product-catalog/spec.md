# Spec Delta

## MODIFIED Requirements

### Requirement: Product detail shows mapping remarks

When a mapping line carries remarks, the product detail SHALL show them with that item in the product's named contents. When an accessory line carries a variant, the product detail SHALL show its colour, followed by `with <add-on>` when one is recorded, with that accessory and before any remarks.

#### Scenario: Charger remark shown

- **WHEN** the user opens a product whose charger line carries a remark
- **THEN** the charger is listed with that remark

#### Scenario: No remark

- **WHEN** a mapping line has no remarks
- **THEN** the item is listed as before, with no empty remark

#### Scenario: Accessory colour shown

- **WHEN** the user opens BR-12, whose charger line has the colour Blue and the add-on Joint Lever
- **THEN** the charger is listed with "Blue · with Joint Lever"

#### Scenario: Accessory colour on a printed line

- **WHEN** the user opens BR-10, a tool whose colosseum line has the colour Black
- **THEN** the printed contents line it accounts for shows Black
