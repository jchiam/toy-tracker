# br-product-catalog Specification

## Purpose

Lets a signed-in user browse the released Baraba Ride products, filter them by type and style, and see what each box contains.

## Requirements

### Requirement: Baraba Ride page lists released products

The Catalog segment of the signed-in Baraba Ride page SHALL list every product in the catalog at `/baraba-ride/catalog`, ordered by product code, each showing its code, English name, product type, style, price, and release date. The list SHALL be rendered from the committed catalog data; the only third-party requests it makes SHALL be image requests to the image CDN.

#### Scenario: Launch lineup shown

- **WHEN** a signed-in user opens `/baraba-ride/catalog`
- **THEN** products BR-01 through BR-14 are listed in code order with their type and style

#### Scenario: Second-wave types labelled

- **WHEN** the list shows BR-12 and BR-14
- **THEN** BR-12 carries the type label "Set" and BR-14 the type label "Booster Pack"

#### Scenario: Tool has no style

- **WHEN** a product has no style (e.g. BR-10 Fold Colosseum or BR-14 Random Tire Collection Vol.1)
- **THEN** it is listed without a style badge

### Requirement: Products can be filtered by type and style

The product list SHALL offer filters for product type and for style. The type filter SHALL offer every product type the catalog model defines: Starter Set, Booster Set, Set, Booster Pack, and Tool. Filters SHALL combine, and clearing them SHALL restore the full list.

#### Scenario: Filter by style

- **WHEN** the user selects the Spin style filter
- **THEN** only Spin-style products are shown

#### Scenario: Filter by a second-wave type

- **WHEN** the user selects the Booster Pack type filter
- **THEN** only BR-14 is shown

#### Scenario: No matches

- **WHEN** the active filters match no product
- **THEN** an empty-state message is shown instead of an empty grid

### Requirement: Product detail shows contents

Selecting a product SHALL show its slot-level contents and, when a part mapping exists, the named parts it contains, with a link to the official product page. A part-bearing product whose printed contents name no part slot SHALL NOT show its generic body label as contents: it SHALL show slot counts derived from its mapping when one exists, and otherwise state that the contents are not yet published. Each product's detail SHALL have its own URL, `/baraba-ride/catalog/products/<code>`, and SHALL offer a link back to the product list.

#### Scenario: Mapped product

- **WHEN** the user opens a product that has a part mapping
- **THEN** its named cowl, bumper, tires, and chassis (where included) are listed

#### Scenario: Unmapped product

- **WHEN** the user opens a product with no part mapping
- **THEN** only slot-level counts are shown, with no guessed part names

#### Scenario: Unpublished contents, mapped

- **WHEN** the user opens BR-11, whose printed contents are `body: 1` and whose mapping lists one cowl, one bumper, four tires, and one chassis
- **THEN** the contents show those slot counts, not "Body × 1", and the named parts are listed

#### Scenario: Unpublished contents, unmapped

- **WHEN** the user opens a starter set whose printed contents are `body: 1` and which has no mapping
- **THEN** the contents section states that the contents are not yet published, with no guessed part names

#### Scenario: Tool keeps its printed contents

- **WHEN** the user opens BR-10, a tool whose printed contents are `body: 1`
- **THEN** its printed contents are shown as before

#### Scenario: Product selected from the list

- **WHEN** the user selects BR-07 in the product list
- **THEN** the address becomes `/baraba-ride/catalog/products/BR-07` and that product's detail is shown

#### Scenario: Detail opened by URL

- **WHEN** a signed-in user opens `/baraba-ride/catalog/products/BR-01` directly
- **THEN** the detail of BR-01 is shown

#### Scenario: Back to the list

- **WHEN** the user activates the link back to the product list from a product's detail
- **THEN** the address becomes `/baraba-ride/catalog` and the product list is shown

#### Scenario: Unknown product code

- **WHEN** a signed-in user opens `/baraba-ride/catalog/products/BR-99` and no product has that code
- **THEN** a message naming the code is shown together with the product list

### Requirement: Product detail links to the official manual

The product detail view SHALL show a link to the product's official instruction manual when the catalog records one. The link SHALL open the official Bandai page in a new browser tab and SHALL NOT embed or proxy the manual. A product with no recorded manual SHALL show no manual link.

#### Scenario: Product with a manual

- **WHEN** the user opens a product that has a recorded manual URL
- **THEN** an "Instruction manual" link is shown that opens that URL in a new tab

#### Scenario: Product without a manual

- **WHEN** the user opens a product that has no recorded manual URL
- **THEN** no manual link is shown and the rest of the detail view is unchanged

### Requirement: Products show their official shots

Each product in the list SHALL show its first recorded shot as a thumbnail. The product detail view SHALL show all of the product's recorded shots, in order, each with alternative text naming the product and the shot's position. Named parts in the detail view SHALL each show their variant image and colour label when the mapping records them.

#### Scenario: Thumbnail in the list

- **WHEN** a signed-in user opens `/baraba-ride/catalog` with the image CDN configured
- **THEN** each product card shows that product's first shot

#### Scenario: Gallery in the detail view

- **WHEN** the user opens a product with five recorded shots
- **THEN** all five shots are shown in order

#### Scenario: Named part with a variant

- **WHEN** the user opens a product whose mapping records a variant for a part
- **THEN** that part is listed with its variant image and colour label

#### Scenario: Named part without a variant

- **WHEN** a mapped part has no recorded variant
- **THEN** it is listed by name and quantity as before, with no image or colour

### Requirement: Catalog images load only from allowlisted origins

The catalog SHALL load images only from the app's own origin and the configured image CDN origin. It SHALL NOT load images from Bandai's hosts or any other origin. The production Content Security Policy SHALL allow the image CDN origin in `img-src`.

#### Scenario: CSP compliant

- **WHEN** the catalog renders in production
- **THEN** every image request goes to the app's own origin or the image CDN origin, and none is blocked by the Content Security Policy

#### Scenario: No source-site hotlinks

- **WHEN** the product list, a product detail, and the parts view are rendered
- **THEN** no image request is made to a Bandai host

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

### Requirement: Product detail shows a booster pack's sets

The detail of a booster pack with a mapping SHALL list its sets in set-id order, each with its id, colour label, remarks when present, and named parts with quantity, colour and variant image. It SHALL state that each pack holds one of the sets. A booster pack with no mapping SHALL show only its printed slot counts.

#### Scenario: BR-14 sets shown

- **WHEN** the user opens BR-14
- **THEN** six sets are listed in order 1 to 6, and set 1, Purple, lists P32 ×2 and P36 ×2 with its remarks naming it the rare set

#### Scenario: Set part shows its set's variant

- **WHEN** the user views set 4, Red, of BR-14
- **THEN** it lists C36 ×4 with the set's Red variant image
