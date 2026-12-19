# br-part-catalog Specification

## Purpose

Lets a signed-in user browse Baraba Ride parts by slot and see which products contain each part.

## Requirements

### Requirement: Parts are browsable by slot

The Catalog segment of the Baraba Ride page SHALL provide a parts view that shows the catalogued parts of one slot at a time: cowl, bumper, tire, or chassis. Each slot SHALL be served at `/baraba-ride/catalog/parts/<slot>`, where `<slot>` is `cowl`, `bumper`, `tire` or `chassis`, and SHALL list every catalogued part of that slot under the slot's heading. Each part SHALL show its name and slot.

#### Scenario: Parts grouped

- **WHEN** a signed-in user opens `/baraba-ride/catalog/parts/bumper`
- **THEN** every bumper is shown under the Bumpers heading and no cowl, tire or chassis is shown

#### Scenario: Parts view opened by URL

- **WHEN** a signed-in user opens `/baraba-ride/catalog/parts/tire` directly
- **THEN** the parts view is shown with the tires

### Requirement: Parts show which products contain them

Each part SHALL list the products that include it, with the quantity per product, linking to those products. For a booster pack, the part SHALL be listed once per set that includes it, with the set id and the quantity in that set.

#### Scenario: Part availability

- **WHEN** the user views a part contained in one or more mapped products
- **THEN** those products are listed with quantities

#### Scenario: Part with no known product

- **WHEN** a part is not referenced by any product mapping
- **THEN** it is shown with a "source product unknown" note

#### Scenario: Product link opens its detail

- **WHEN** the user selects BR-03 in a part's product list
- **THEN** the address becomes `/baraba-ride/catalog/products/BR-03` and that product's detail is shown

#### Scenario: Part in two sets of a booster pack

- **WHEN** the user views H36
- **THEN** its sources include BR-14 set 3 ×4 and BR-14 set 6 ×4, each linking to BR-14

### Requirement: Parts show their variants across releases

Each part in the parts view SHALL show one variant per product that contains it and records a variant, as an image with the variant's colour label and the product's code, linking to that product. A booster pack SHALL contribute one variant per set that contains the part, labelled with the colour and `<product code>/<set id>`. Variants SHALL be ordered by product code, then set id. A part's first variant image SHALL serve as the part's own image.

#### Scenario: Part released in several colours

- **WHEN** the user views a part that three mapped products contain, each with a recorded variant
- **THEN** three variant images are shown in product-code order, each labelled with its colour and product code

#### Scenario: Variant links to its product

- **WHEN** the user selects a variant
- **THEN** the detail view of the product that variant ships in is shown

#### Scenario: Part with no recorded variant

- **WHEN** no mapping entry for a part records a variant
- **THEN** the part is shown with a placeholder image and its product list as before

#### Scenario: Booster pack set variants

- **WHEN** the user views LW32
- **THEN** its variants include Blue `BR-14/2` and Yellow `BR-14/5`, after the variants of products before BR-14

#### Scenario: Part only in a booster pack

- **WHEN** the user views P36
- **THEN** its only variant is Purple `BR-14/1`, which also serves as its image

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

### Requirement: Parts show their subtitle

The catalog SHALL let a part record an optional English subtitle that explains its name, such as the meaning of a tire code. The parts view SHALL show the subtitle directly under the part's name, styled as secondary text and grouped with the name: the subtitle SHALL sit closer to the name than to the variant images below it. A part with no subtitle SHALL be shown without one. The tires SHALL carry these subtitles: RW32 "Right Wing", LW32 "Left Wing", H36 "Horn", C36 "Claw".

#### Scenario: Tire code explained

- **WHEN** a signed-in user opens the tires in the parts view
- **THEN** H36 is shown with the subtitle "Horn", C36 with "Claw", RW32 with "Right Wing" and LW32 with "Left Wing"

#### Scenario: Subtitle sits with the name

- **WHEN** a signed-in user views H36 in the parts view
- **THEN** the gap between the H36 name and its subtitle "Horn" is smaller than the gap between "Horn" and H36's variant images

#### Scenario: Part without a subtitle

- **WHEN** the user views a part whose catalog entry records no subtitle, such as the Storm Falcon cowl
- **THEN** no subtitle line is shown for it

#### Scenario: Empty subtitle rejected

- **WHEN** a part's catalog entry records a subtitle that is empty or only whitespace
- **THEN** catalog validation reports an error naming that part
