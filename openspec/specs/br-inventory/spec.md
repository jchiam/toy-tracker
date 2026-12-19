# br-inventory Specification

## Purpose

Records what a signed-in user physically owns for Baraba Ride as individual item instances with provenance and status, and lets the user add, retire, and review them.

## Requirements

### Requirement: Each owned item is an instance

The inventory SHALL store every physical item the user owns as its own instance, referencing one catalogued item id (a part id or an accessory id). An instance SHALL record the product it came from when known, the purchase it was expanded from when any, a status of active or retired, a free-text note, and SHALL reserve a condition of mint, used, or worn that MAY be empty. Counts SHALL be derived from instances, never stored.

#### Scenario: Two tires are two instances

- **WHEN** the user owns two tires of the same catalogued part from the same product
- **THEN** the inventory holds two separate instances with the same item id and source product

#### Scenario: Condition absent by default

- **WHEN** an instance is created by any flow in this capability
- **THEN** its condition is empty and no condition is shown or editable

### Requirement: Inventory is private to its owner

Every inventory row SHALL belong to exactly one user and SHALL be readable and writable only by that user, enforced in the database with row-level security scoped the same way as the user profile. The owner's profile row SHALL be created on their first inventory write if it does not exist.

#### Scenario: Foreign rows invisible

- **WHEN** a signed-in user loads their inventory
- **THEN** only instances and purchases they own are returned, and writes against another user's rows fail

#### Scenario: First write creates the profile

- **WHEN** a signed-in user with no profile row records their first purchase or item
- **THEN** the write succeeds and a profile row for that user exists afterwards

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

### Requirement: Standalone items can be added

The user SHALL be able to add one or more instances of any catalogued part or accessory without a purchase, choosing a quantity of one or more and, optionally, the source product from among the products that contain that item. Instances added this way SHALL have no purchase link.

#### Scenario: Add loose tires with known source

- **WHEN** the user adds three of a part and selects BR-03 as the source
- **THEN** three active instances of that part with source BR-03 and no purchase are created

#### Scenario: Add a part of unknown origin

- **WHEN** the user adds one of a part and leaves the source empty
- **THEN** one active instance with no source product and no purchase is created

#### Scenario: Only catalogued items offered

- **WHEN** the user opens the item picker
- **THEN** every catalogued part and accessory is offered and nothing else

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

### Requirement: Instances and purchases can be deleted

The user SHALL be able to delete an instance outright. The user SHALL be able to delete a purchase, which SHALL also delete every instance linked to it, after confirming the number of instances that will be removed. Deleting is for correcting mistakes and SHALL require confirmation. Deleting an instance held by a built build SHALL be refused, naming the build. Deleting a purchase SHALL be refused while any of its instances is held by a built build, naming every such build. The database SHALL refuse both as well.

#### Scenario: Delete an instance

- **WHEN** the user deletes an instance and confirms
- **THEN** the instance no longer appears anywhere in the inventory

#### Scenario: Delete a purchase

- **WHEN** the user deletes a purchase with six linked instances and confirms
- **THEN** the purchase and all six instances are removed

#### Scenario: Delete refused while in a build

- **WHEN** the user views an instance held by the built build "Red Dash"
- **THEN** delete is not available for it and the reason names "Red Dash"

#### Scenario: Purchase delete refused

- **WHEN** the user tries to delete a purchase two of whose instances are in the built builds "Red Dash" and "Blue Spin"
- **THEN** the purchase is not deleted and the message names "Red Dash" and "Blue Spin"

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

### Requirement: Inventory loading and failure states

Each inventory view SHALL show a loading state while data is fetched and, when the fetch or a write fails, SHALL show an error message naming the action that failed and keep the previously shown data. A successful write SHALL be reflected in the view without a full page reload.

#### Scenario: Load failure

- **WHEN** the inventory fetch fails
- **THEN** an error message is shown instead of an empty-inventory message

#### Scenario: Write reflected

- **WHEN** the user records a purchase from the Items view
- **THEN** the new instances appear in the Items view without reloading the page

### Requirement: Instance lists name the holding build

Wherever instances are listed, an instance held by a built build SHALL show that build's name, linking to the build. An instance not held by a built build SHALL show no build.

#### Scenario: Held instance

- **WHEN** the user expands an item one of whose instances is in the built build "Red Dash"
- **THEN** that instance shows "Red Dash" as a link to the build and the others show no build

#### Scenario: Purchase instances

- **WHEN** the user expands a purchase one of whose instances is in a built build
- **THEN** that instance shows the build's name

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

### Requirement: Inventory lists show their nesting

Wherever the inventory nests one level of rows inside another (items, their colour rows, and instances; purchases and their instances), each level SHALL be visually distinguishable from the level that contains it, by indentation and by a quieter presentation than its parent. Every row that expands SHALL show whether it is open or closed. This SHALL hold on narrow screens as on wide ones.

#### Scenario: Colour rows read as part of their item

- **WHEN** the user expands an item whose instances span more than one colour
- **THEN** its colour rows are set inside the item, indented from it and in smaller text, and the item row reads as their heading

#### Scenario: Instances read as part of their colour row

- **WHEN** the user expands a colour row
- **THEN** its instances are indented from the colour row and joined to it by a guide line

#### Scenario: Instances of a single-colour item

- **WHEN** the user expands an item whose instances share one colour
- **THEN** its instances are indented from the item row and joined to it by a guide line

#### Scenario: Instances of a purchase

- **WHEN** the user expands a purchase
- **THEN** its instances are indented from the purchase row and joined to it by a guide line

#### Scenario: Open state is visible

- **WHEN** the user opens an item, a colour row or a purchase
- **THEN** that row's disclosure marker shows it open, and closed rows show theirs closed

#### Scenario: Instance actions stay quieter than headings

- **WHEN** the user views a list of instances
- **THEN** their actions are shown without a border or fill until hovered or focused, and delete keeps its danger colour

#### Scenario: Narrow screen keeps the levels

- **WHEN** the user views an expanded item with colour rows and an open colour row on a screen 375px wide
- **THEN** all three levels remain distinguishable and no level's text is pushed off the screen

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
