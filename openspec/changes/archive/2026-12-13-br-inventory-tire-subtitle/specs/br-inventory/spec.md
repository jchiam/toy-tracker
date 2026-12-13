# Spec Delta

## ADDED Requirements

### Requirement: Items view shows a part's subtitle

In the Items view, an item whose part records a subtitle SHALL show that subtitle as a sub-label after the item's name, alongside the Japanese name sub-label. The Japanese name SHALL come first when both are shown. An item whose part records no subtitle, and any accessory, SHALL show no subtitle.

#### Scenario: Tire shows its subtitle

- **WHEN** the user owns an RW32 tire, whose subtitle is "Right Wing" and whose Japanese name equals its name
- **THEN** the RW32 item shows "Right Wing" as its sub-label and no Japanese name

#### Scenario: Part without a subtitle

- **WHEN** the user owns a Storm Falcon cowl, which records no subtitle
- **THEN** the item shows its Japanese name sub-label and no subtitle

#### Scenario: B32 shows its provisional subtitle

- **WHEN** the user owns a B32 tire, whose subtitle is "Blade"
- **THEN** the B32 item shows "Blade" as its sub-label and no Japanese name

#### Scenario: Accessory unchanged

- **WHEN** the user owns a Ride Charger
- **THEN** the item shows its Japanese name sub-label and no subtitle
