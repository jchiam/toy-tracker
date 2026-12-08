# Spec Delta

## MODIFIED Requirements

### Requirement: Parts are browsable by slot

The Catalog segment of the Baraba Ride page SHALL provide a parts view that shows the catalogued parts of one slot at a time: cowl, bumper, tire, or chassis. Each slot SHALL be served at `/baraba-ride/catalog/parts/<slot>`, where `<slot>` is `cowl`, `bumper`, `tire` or `chassis`, and SHALL list every catalogued part of that slot under the slot's heading. Each part SHALL show its name and slot.

#### Scenario: Parts grouped

- **WHEN** a signed-in user opens `/baraba-ride/catalog/parts/bumper`
- **THEN** every bumper is shown under the Bumpers heading and no cowl, tire or chassis is shown

#### Scenario: Parts view opened by URL

- **WHEN** a signed-in user opens `/baraba-ride/catalog/parts/tire` directly
- **THEN** the parts view is shown with the tires

## ADDED Requirements

### Requirement: Parts view offers one tab per slot

The parts view SHALL show a slot sub-navigation with one tab for each slot that has at least one catalogued part, labelled Cowls, Bumpers, Tires and Chassis, in that order. Slots with no parts SHALL be omitted. The tab of the slot being shown SHALL be indicated as current. Selecting a tab SHALL open that slot's address without a full page reload.

#### Scenario: Tabs in slot order

- **WHEN** a signed-in user opens the parts view
- **THEN** the slot sub-navigation offers Cowls, Bumpers, Tires and Chassis, in that order

#### Scenario: Current slot indicated

- **WHEN** a signed-in user opens `/baraba-ride/catalog/parts/chassis`
- **THEN** Chassis is indicated as the current slot and the other tabs are not

#### Scenario: Switch slot

- **WHEN** the user selects Tires in the slot sub-navigation
- **THEN** the address becomes `/baraba-ride/catalog/parts/tire`, the tires are shown, and the page is not reloaded

#### Scenario: Slot with no parts omitted

- **WHEN** no catalogued part belongs to a slot
- **THEN** the slot sub-navigation offers no tab for that slot

#### Scenario: Absent outside the parts view

- **WHEN** a signed-in user opens the product list or a product's detail
- **THEN** no slot sub-navigation is shown

### Requirement: Parts view defaults to the first slot

Opening `/baraba-ride/catalog/parts` SHALL show the first slot, in cowl, bumper, tire, chassis order, that has at least one catalogued part, at that slot's address. A slot path that names no slot, or a slot with no parts, SHALL lead to the same address. These redirects SHALL replace the history entry rather than add one.

#### Scenario: Bare parts address

- **WHEN** a signed-in user opens `/baraba-ride/catalog/parts`
- **THEN** the address becomes `/baraba-ride/catalog/parts/cowl` and the cowls are shown

#### Scenario: Unknown slot

- **WHEN** a signed-in user opens `/baraba-ride/catalog/parts/wing`
- **THEN** the address becomes `/baraba-ride/catalog/parts/cowl` and the cowls are shown

#### Scenario: Back does not loop

- **WHEN** the user arrives at `/baraba-ride/catalog/parts/cowl` by redirect from `/baraba-ride/catalog/parts` and uses the browser's back control
- **THEN** the browser returns to the view before `/baraba-ride/catalog/parts`, not to the redirect
