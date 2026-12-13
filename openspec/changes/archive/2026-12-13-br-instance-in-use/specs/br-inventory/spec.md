## ADDED Requirements

### Requirement: Non-part instances can be marked in use

The user SHALL be able to mark an active instance of any catalogued item that is not a part as in use, and to mark it free again. Every accessory kind, including any added to the catalog later, SHALL take the mark without a change to this rule. A part instance SHALL never be marked; parts are in use only through builds. The mark SHALL be a yes/no with no further detail, and the database SHALL refuse it on a retired or part instance.

#### Scenario: Mark a charger in use

- **WHEN** the user marks one of their active Ride Charger instances in use
- **THEN** that instance is shown as in use and the others are not

#### Scenario: Mark it free again

- **WHEN** the user marks an in-use colosseum instance free
- **THEN** that instance is no longer shown as in use

#### Scenario: Parts offer no mark

- **WHEN** the user views the instances of a tire
- **THEN** no action to mark an instance in use is offered

#### Scenario: Retired instances offer no mark

- **WHEN** the user views a retired charger instance
- **THEN** no action to mark it in use is offered

#### Scenario: Database refuses a marked part

- **WHEN** a write tries to mark a part instance in use
- **THEN** the database refuses it and the instance is unchanged

#### Scenario: A new accessory kind takes the mark

- **WHEN** the catalog gains an accessory of a kind other than charger or colosseum and the user owns one
- **THEN** the user can mark that instance in use

#### Scenario: Deleting an in-use instance

- **WHEN** the user deletes an instance marked in use, or a purchase containing one, and confirms
- **THEN** the deletion proceeds as for any instance not held by a built build

### Requirement: Instance lists show the in-use mark

Wherever instances are listed, an instance marked in use SHALL show that it is in use, and an instance not marked SHALL show no mark. Wherever retire is offered on an active non-part instance, the action to mark it in use or free SHALL be offered too.

#### Scenario: Marked instance in the Items view

- **WHEN** the user expands the Ride Charger, one of whose instances is marked in use
- **THEN** that instance shows that it is in use, the others show no mark, and each active one offers the matching mark action

#### Scenario: Marked instance in the Purchases view

- **WHEN** the user expands a purchase whose charger instance is marked in use
- **THEN** that instance shows that it is in use

## MODIFIED Requirements

### Requirement: Instances can be retired

The user SHALL be able to retire an active instance, optionally recording why in its note. A retired instance SHALL remain in the inventory, SHALL be excluded from active counts, and SHALL be distinguishable from active instances wherever instances are listed. The user SHALL be able to reactivate a retired instance. Retiring an instance held by a built build SHALL be refused, naming the build, until the instance is swapped out of the build or the build is taken apart; the database SHALL refuse it as well. Retiring an instance marked in use SHALL clear the mark in the same write, and reactivating SHALL leave it cleared.

#### Scenario: Retire a broken tire

- **WHEN** the user retires one of two active instances of a part and notes "cracked"
- **THEN** that instance is shown as retired with the note, and the part's active count becomes one

#### Scenario: Reactivate

- **WHEN** the user reactivates a retired instance
- **THEN** it is shown as active again and counted

#### Scenario: Retire refused while in a build

- **WHEN** the user views an instance held by the built build "Red Dash"
- **THEN** retire is not available for it and the reason names "Red Dash"

#### Scenario: Retire clears the in-use mark

- **WHEN** the user retires a charger instance marked in use
- **THEN** the instance is retired and no longer marked in use

#### Scenario: Reactivated instance is free

- **WHEN** the user reactivates a charger instance that was marked in use before it was retired
- **THEN** the instance is active and not marked in use

### Requirement: Items view groups instances by catalogued item

The Inventory segment SHALL show an Items view at `/baraba-ride/inventory` listing every catalogued item the user has at least one instance of, grouped by slot for parts and by accessory kind for accessories, with the item's name, its active count, and its retired count when non-zero. When any active instance of an item is held by a built build, the item SHALL also show how many are in builds and how many are free. When any active instance of an item is marked in use, the item SHALL also show how many are in use and how many are free. An instance's variant label SHALL be the colour its source product's mapping line records for that item, followed by `with <add-on>` when the line records an add-on; an instance with no source product, or whose line records no colour, SHALL have no recorded colour. When an item's instances span more than one bucket (each recorded variant label, plus one bucket for no recorded colour), the item SHALL list one row per bucket, recorded labels by name and the no-colour bucket last, each with its own active, in-builds or in-use, free, and retired counts, and each expanding to its own instances. When an item's instances share a single bucket, the item SHALL list its instances directly and show that variant label beside its name when recorded. Expanding an item or colour row SHALL list its instances with source product, purchase date when linked, status, and note, and SHALL offer retire, reactivate, and delete on each.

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

#### Scenario: In use and free

- **WHEN** the user has five active Ride Chargers, two of them marked in use
- **THEN** the Ride Charger shows five active, two in use and three free

#### Scenario: Nothing in use

- **WHEN** none of an accessory's active instances is marked in use
- **THEN** the item shows its active count with no in-use or free count

#### Scenario: Chargers split by colour

- **WHEN** the user has Ride Chargers from BR-01 and BR-02 and one from BR-12
- **THEN** the Ride Charger shows three active, with a "Blue · with Joint Lever" row showing one active and a Grey row showing two active

#### Scenario: Colour counts in builds

- **WHEN** the user has a blue and two white instances of a cowl, one white instance held by a built build
- **THEN** the White row shows two active, one in builds and one free, and the Blue row shows one active with no in-builds count

#### Scenario: Colour counts in use

- **WHEN** the user has two grey Ride Chargers and one blue, one grey marked in use
- **THEN** the Grey row shows two active, one in use and one free, and the Blue row shows one active with no in-use count

#### Scenario: No recorded colour listed last

- **WHEN** the user has a grey charger from BR-01 and a charger added with an unknown source
- **THEN** the Ride Charger shows a Grey row followed by a row for no recorded colour

#### Scenario: Single colour shown beside the name

- **WHEN** every Ride Charger the user owns is grey
- **THEN** the Ride Charger lists its instances directly and shows Grey beside its name
