# Spec Delta

## MODIFIED Requirements

### Requirement: A plan position names a part and optionally a variant

In a plan, the user SHALL be able to set each position to any catalogued part of its slot, whether or not they own it, and optionally to one of that part's variants, identified by the product it ships in, or by the product and set for a booster pack. A position with no variant SHALL mean any variant. The user SHALL be able to clear a position and to set all four tire positions to one choice in a single action. A plan MAY have empty positions.

#### Scenario: Any variant

- **WHEN** the user sets the bumper position to Dual Blade without choosing a variant
- **THEN** the position shows Dual Blade, any variant

#### Scenario: Specific variant

- **WHEN** the user sets a tire position to H36 from BR-07
- **THEN** the position shows H36 with the BR-07 variant's colour label and image

#### Scenario: Part not owned

- **WHEN** the user sets the cowl position to a cowl they have no instance of
- **THEN** the plan saves with that cowl

#### Scenario: Fill all four tires

- **WHEN** the user chooses C36 from BR-03 with the fill-all-tires action
- **THEN** all four tire positions hold C36 from BR-03

#### Scenario: Variant from a booster pack set

- **WHEN** the user fills all four tires with H36 from BR-14 set 6, Pink
- **THEN** each tire position shows H36 Pink `BR-14/6`, and only H36 instances from BR-14 set 6 can fill it when the plan is marked built
