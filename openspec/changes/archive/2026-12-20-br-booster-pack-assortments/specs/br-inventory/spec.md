# Spec Delta

## MODIFIED Requirements

### Requirement: Recording a purchase expands a product into instances

The user SHALL be able to record a purchase of any catalogued product that has a mapping entry, with an acquisition date defaulting to today and an optional note. Recording it SHALL create one purchase and, for each mapped item in the box, as many instances as the mapping's quantity, each tagged with the product as its source and linked to the purchase. Unmapped contents SHALL create nothing. A booster pack is the exception: its purchase records a number of packs and creates no instances until a pack is opened.

#### Scenario: Starter set purchase

- **WHEN** the user records a purchase of a mapped starter set whose mapping lists one cowl, one bumper, two tires, one chassis, and one charger
- **THEN** one purchase and six active instances linked to it are created, each with that product as source

#### Scenario: Colosseum purchase

- **WHEN** the user records a purchase of BR-10 Fold Colosseum
- **THEN** one purchase and one active colosseum instance linked to it are created

#### Scenario: Product without a mapping

- **WHEN** the user looks for a product that has no mapping entry in the purchase picker
- **THEN** the product is not offered for purchase recording

#### Scenario: Stickers are ignored

- **WHEN** the user records a purchase of a product whose printed contents include stickers
- **THEN** no sticker instance is created and no error is shown

#### Scenario: Booster pack purchase

- **WHEN** the user records a purchase of 12 packs of BR-14
- **THEN** one purchase of 12 sealed packs is created, with no instances

### Requirement: Purchases view lists recorded purchases

The Inventory segment SHALL show a Purchases view at `/baraba-ride/inventory/purchases` listing every recorded purchase, most recent acquisition date first, with product code, name, acquisition date, note, and the number of linked instances. A booster pack purchase SHALL also show its number of packs and how many are sealed and opened. Expanding a purchase SHALL list its instances with status and SHALL offer delete on the purchase. Expanding a booster pack purchase SHALL also list its opened packs with their sets.

#### Scenario: Purchases listed

- **WHEN** the user has recorded BR-01 on one date and BR-03 on a later date
- **THEN** BR-03 is listed before BR-01, each with its date and instance count

#### Scenario: Purchase opened by URL

- **WHEN** a signed-in user opens `/baraba-ride/inventory/purchases` directly
- **THEN** the Purchases view is shown with Purchases indicated as current

#### Scenario: Booster pack purchase listed

- **WHEN** the user has a BR-14 purchase of 12 packs, 3 of them opened
- **THEN** it is listed with 12 packs, 9 sealed, 3 opened, and 12 instances

## ADDED Requirements

### Requirement: A sealed pack can be opened into one of its product's sets

On a booster pack purchase with a sealed pack, the user SHALL be able to open one pack by choosing the set it held from that product's sets. Opening SHALL, in one step that wholly succeeds or wholly fails, record the opening and create the set's items as active instances. Each instance SHALL be linked to the purchase and record the source `<product code>/<set id>`. A purchase SHALL never have more openings than packs.

#### Scenario: Open a pack

- **WHEN** the user opens a pack of a BR-14 purchase and chooses set 3, Green
- **THEN** four H36 instances are created with source `BR-14/3`, and the purchase has one pack fewer sealed

#### Scenario: Colour follows the set

- **WHEN** the user has opened one BR-14 pack as set 2, Blue, and another as set 5, Yellow
- **THEN** the Items view shows LW32 and RW32 each split into a Blue row and a Yellow row

#### Scenario: No sealed pack left

- **WHEN** every pack of a purchase has been opened
- **THEN** opening is not offered for that purchase, and the database refuses an opening beyond its pack count

#### Scenario: Opening fails

- **WHEN** creating the instances of an opening fails
- **THEN** no opening is recorded, no instance is created, and an error is shown

### Requirement: A pack opening can be undone

The user SHALL be able to undo an opening, after confirming, to correct a wrongly chosen set. Undoing SHALL remove the opening and every instance it created, and SHALL return the pack to sealed. Undoing SHALL be refused while a built build holds any of those instances, naming every such build; the database SHALL refuse it as well.

#### Scenario: Undo an opening

- **WHEN** the user undoes an opening of set 3 and confirms
- **THEN** its four H36 instances are removed and the purchase has one more pack sealed

#### Scenario: Undo refused while in a build

- **WHEN** one tire of an opening is held by the built build "Red Dash"
- **THEN** the opening is not undone and the message names "Red Dash"

### Requirement: Booster pack openings are private to their owner

Pack openings SHALL be stored per user and be readable and writable only by their owner. An opening SHALL belong to a purchase of the same owner, and deleting the purchase SHALL delete its openings and their instances.

#### Scenario: Other user's openings hidden

- **WHEN** a second signed-in user reads pack openings
- **THEN** none of the first user's openings are returned

#### Scenario: Delete a booster pack purchase

- **WHEN** the user deletes a BR-14 purchase with two opened packs, none of whose tires is in a built build, and confirms
- **THEN** the purchase, its openings and their eight instances are removed
