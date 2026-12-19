# Spec Delta

## ADDED Requirements

### Requirement: Product detail shows a booster pack's sets

The detail of a booster pack with a mapping SHALL list its sets in set-id order, each with its id, colour label, remarks when present, and named parts with quantity, colour and variant image. It SHALL state that each pack holds one of the sets. A booster pack with no mapping SHALL show only its printed slot counts.

#### Scenario: BR-14 sets shown

- **WHEN** the user opens BR-14
- **THEN** six sets are listed in order 1 to 6, and set 1, Purple, lists P32 ×2 and P36 ×2 with its remarks naming it the rare set

#### Scenario: Set part shows its set's variant

- **WHEN** the user views set 4, Red, of BR-14
- **THEN** it lists C36 ×4 with the set's Red variant image
