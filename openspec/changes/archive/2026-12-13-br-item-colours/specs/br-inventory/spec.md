# Spec Delta

## MODIFIED Requirements

### Requirement: Items view groups instances by catalogued item

The Inventory segment SHALL show an Items view at `/baraba-ride/inventory` listing every catalogued item the user has at least one instance of, grouped by slot for parts and by accessory kind for accessories, with the item's name, its active count, and its retired count when non-zero. When any active instance of an item is held by a built build, the item SHALL also show how many are in builds and how many are free. An instance's variant label SHALL be the colour its source product's mapping line records for that item, followed by `with <add-on>` when the line records an add-on; an instance with no source product, or whose line records no colour, SHALL have no recorded colour. When an item's instances span more than one bucket (each recorded variant label, plus one bucket for no recorded colour), the item SHALL list one row per bucket, recorded labels by name and the no-colour bucket last, each with its own active, in-builds, free, and retired counts, and each expanding to its own instances. When an item's instances share a single bucket, the item SHALL list its instances directly and show that variant label beside its name when recorded. Expanding an item or colour row SHALL list its instances with source product, purchase date when linked, status, and note, and SHALL offer retire, reactivate, and delete on each.

#### Scenario: Grouped with counts

- **WHEN** the user has two active and one retired instance of a tire and one active charger
- **THEN** the tire appears under its slot showing two active and one retired, and the charger appears under chargers showing one active

#### Scenario: Expand an item

- **WHEN** the user expands an item
- **THEN** each of its instances is listed with its source product (or "unknown"), status, and note

#### Scenario: Empty inventory

- **WHEN** the user has no instances
- **THEN** a message says the inventory is empty and offers to record a purchase or add items

#### Scenario: In builds and free

- **WHEN** the user has six active instances of a tire, four of them held by a built build
- **THEN** the tire shows six active, four in builds and two free

#### Scenario: Nothing in builds

- **WHEN** none of an item's instances is held by a built build
- **THEN** the item shows its active count with no in-builds or free count

#### Scenario: Chargers split by colour

- **WHEN** the user has Ride Chargers from BR-01 and BR-02 and one from BR-12
- **THEN** the Ride Charger shows three active, with a "Blue · with Joint Lever" row showing one active and a Grey row showing two active

#### Scenario: Colour counts in builds

- **WHEN** the user has a blue and two white instances of a cowl, one white instance held by a built build
- **THEN** the White row shows two active, one in builds and one free, and the Blue row shows one active with no in-builds count

#### Scenario: No recorded colour listed last

- **WHEN** the user has a grey charger from BR-01 and a charger added with an unknown source
- **THEN** the Ride Charger shows a Grey row followed by a row for no recorded colour

#### Scenario: Single colour shown beside the name

- **WHEN** every Ride Charger the user owns is grey
- **THEN** the Ride Charger lists its instances directly and shows Grey beside its name
