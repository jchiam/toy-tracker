# br-data-pipeline Specification

## Purpose

Where Baraba Ride catalog data comes from: a pipeline, run by hand or by a weekly workflow, that reads the official Bandai site into a committed product catalog, plus hand-curated parts data validated against it.

## Requirements

### Requirement: Product catalog is generated from the official Bandai site

The system SHALL provide a manually run pipeline (`npm run data:br`) that reads the official Baraba Ride lineup page and each linked item page on `toy.bandai.co.jp`, and writes a normalized product catalog to `src/data/br/products.json`. Each product record SHALL contain: BR code, English name, Japanese name, product type (starter set, booster set, set, booster pack, tool), style (upper, spin, dash, or none), price with currency, release date in ISO format, slot-level contents counts, and the source item id and URL. A BR code is `BR-` followed by digits or capital letters.

#### Scenario: Launch lineup generated

- **WHEN** the pipeline runs against the official site
- **THEN** `products.json` contains one record per product code with no duplicates, including BR-01 through BR-16 and BR-CG

#### Scenario: Second-wave types recognised

- **WHEN** an item page names its product a セット (e.g. BR-12) or a ブースターパック (e.g. BR-14)
- **THEN** the product is written with the type `set` or `booster-pack` respectively

#### Scenario: Acronym kept in the English name

- **WHEN** the English item page prints a name containing the acronym `DX` in capitals (e.g. `DX STARTER SET`)
- **THEN** the English name is title-cased with `DX` left in capitals (`DX Starter Set`)

#### Scenario: Output is deterministic

- **WHEN** the pipeline runs twice with no upstream change
- **THEN** the second run produces a byte-identical file, sorted by product code

#### Scenario: Product listed without a style badge

- **WHEN** the lineup lists a product with no style badge (e.g. BR-14, BR-16)
- **THEN** the product is written with no style, and a badge naming an unknown style still fails the run

#### Scenario: Lettered code

- **WHEN** the lineup and item pages name a product with a lettered code (e.g. BR-CG)
- **THEN** the product is written under that code, after every numbered code

### Requirement: Pipeline fails loudly on unparseable input

The pipeline SHALL exit with a non-zero status and write no output when a product is missing a required field or the lineup yields zero products.

#### Scenario: Markup change detected

- **WHEN** an item page no longer exposes a parseable price or release date
- **THEN** the run fails naming the product and field, and the existing `products.json` is left untouched

### Requirement: Only factual fields are extracted

The pipeline SHALL NOT store image files in the repository and SHALL NOT persist descriptive prose from the source. Images obtained from the source SHALL go only to the image CDN. The pipeline SHALL fetch sequentially with at least one second between requests, including image downloads, and SHALL NOT run as part of the app build. Image CDN upload credentials SHALL be read only from variables that are not exposed to client code.

#### Scenario: No source assets stored

- **WHEN** the pipeline completes
- **THEN** the repository contains no image files or description text obtained from the source site

#### Scenario: Upload key not exposed

- **WHEN** the app is built
- **THEN** the image CDN private key is not present in the client bundle

### Requirement: Curated parts data is validated against the product catalog

Parts, accessories, and the product-to-contents mapping SHALL be maintained as hand-edited JSON under `src/data/br/`. Validation SHALL fail when a mapping references an unknown product code, part id, or accessory id, when an accessory line carries a variant, or when a part id or accessory id does not start with its own slot or kind, and SHALL report products that have no mapping. Whether a product bears parts SHALL be decided by its type: starter sets, booster sets, and sets bear parts; tools and booster packs do not. A part-bearing product whose printed contents name no part slot has unpublished contents; its mapping SHALL NOT be compared against printed slot counts but SHALL list at least one part. A booster pack has random contents and is mapped by its sets; it SHALL be reported as unmapped when it has no mapping entry.

#### Scenario: Unknown reference rejected

- **WHEN** the mapping references a product code, part id, or accessory id that does not exist
- **THEN** validation fails and names the offending reference

#### Scenario: Accessory with a variant rejected

- **WHEN** a mapping line for an accessory id carries a variant
- **THEN** validation fails and names the product and accessory

#### Scenario: Unmapped products reported

- **WHEN** a part-bearing product has no mapping entry
- **THEN** validation succeeds but lists the product as unmapped

#### Scenario: Slot counts still checked for parts only

- **WHEN** a mapping lists parts and a charger for a product
- **THEN** the per-slot part counts are compared against the printed slot contents and the charger line is not counted toward any slot

#### Scenario: Starter set with only a body label reported

- **WHEN** a starter set's printed contents are `body: 1` and it has no mapping entry
- **THEN** validation succeeds but lists the product as unmapped and as having unpublished contents

#### Scenario: Mapping for unpublished contents accepted

- **WHEN** a starter set's printed contents are `body: 1` and its mapping lists a cowl, a bumper, four tires, and a chassis
- **THEN** validation reports no slot-count error for it

#### Scenario: Mapping for unpublished contents with no parts rejected

- **WHEN** a set's printed contents are `body: 1` and its mapping lists only accessories
- **THEN** validation fails naming the product

#### Scenario: Tool not reported

- **WHEN** a tool such as BR-10 has printed contents `body: 1`
- **THEN** it is neither listed as unmapped nor as having unpublished contents

#### Scenario: Booster pack not reported

- **WHEN** a booster pack with random contents, such as BR-14, has a mapping entry listing its sets
- **THEN** it is not listed as unmapped

#### Scenario: Booster pack reported

- **WHEN** a booster pack with random contents, such as a future Vol.2, has no mapping entry
- **THEN** validation succeeds but lists the product as unmapped

### Requirement: Official manual link is recorded when present

The pipeline SHALL record, for each product whose item page links an official instruction manual, that link as an optional manual URL on the product record. A product whose item page has no manual link SHALL be written without the field and SHALL NOT fail the run. The pipeline SHALL NOT request the manual URL or store the manual document.

#### Scenario: Manual link recorded

- **WHEN** the pipeline reads an item page that links an instruction manual (e.g. BR-01)
- **THEN** that product's record contains the manual URL on `toy.bandai.co.jp`

#### Scenario: Product without a manual

- **WHEN** an item page has no manual link
- **THEN** the product is written without a manual URL and the run succeeds

#### Scenario: Unrecognized manual link

- **WHEN** an item page's manual link does not point to the official manual location on `toy.bandai.co.jp`
- **THEN** the run fails naming the product and field, and the existing `products.json` is left untouched

#### Scenario: Manual document not stored

- **WHEN** the pipeline completes
- **THEN** the repository contains no manual document obtained from the source site

### Requirement: Product shots are recorded and published to the image CDN

The pipeline SHALL record, for each product, the official shots listed on its item page as an ordered list of asset paths (`/assets/baraba-ride/products/<code>/<n>.jpg`, numbered from 1 in page order). A shot SHALL be accepted only when it is served from a Bandai-controlled host: `assets-toy.bandai.co.jp` or `bandai-a.akamaihd.net`. When image CDN credentials are configured, it SHALL ensure each shot exists on the CDN at the location that path maps to, uploading only shots that are not already present unless re-upload is requested. The source image URL SHALL NOT be persisted.

#### Scenario: Shots recorded

- **WHEN** the pipeline runs against an item page listing five shots
- **THEN** the product record lists five asset paths numbered 1 to 5 in page order

#### Scenario: Shots on the second host

- **WHEN** an item page lists its shots on `bandai-a.akamaihd.net` (e.g. BR-11 through BR-14)
- **THEN** the shots are recorded and published exactly as shots on `assets-toy.bandai.co.jp` are

#### Scenario: Shot on an unknown host

- **WHEN** an item page lists a shot on any other host
- **THEN** the run fails naming the product and the images field, and the existing `products.json` is left untouched

#### Scenario: Existing shot skipped

- **WHEN** the pipeline runs and a shot is already on the CDN
- **THEN** that shot is neither downloaded nor uploaded again

#### Scenario: Upload fails

- **WHEN** credentials are configured and a shot cannot be downloaded or uploaded
- **THEN** the run exits non-zero naming the product and shot, and the existing `products.json` is left untouched

#### Scenario: Credentials not configured

- **WHEN** the pipeline runs without image CDN credentials
- **THEN** it reports that uploads were skipped and still writes the product catalog with the asset paths

#### Scenario: Product with no shots

- **WHEN** an item page lists no shots
- **THEN** the run fails naming the product and the missing field

### Requirement: Part variant data is validated

Each product-to-part mapping entry MAY carry a variant: a colour label and an image reference made of a shot number and a crop box. Validation SHALL fail when a variant's shot number is not one of its product's recorded shots, when a crop box is not made of non-negative integers with positive width and height, or when the box extends beyond its product's recorded shot size. Validation SHALL report mapping entries that have no variant image.

#### Scenario: Shot out of range

- **WHEN** a variant references shot 6 of a product with five shots
- **THEN** validation fails naming the product, part, and shot

#### Scenario: Crop outside the shot

- **WHEN** a variant's crop box extends beyond the shot's bounds
- **THEN** validation fails naming the product and part

#### Scenario: Crop inside a launch shot but outside a second-wave shot

- **WHEN** a variant of a product whose shots are 1200 pixels square has a crop box reaching x = 1300
- **THEN** validation fails naming the product and part

#### Scenario: Variant image missing

- **WHEN** a mapping entry has no variant image
- **THEN** validation succeeds but lists the entry as lacking an image

### Requirement: Catalog is refreshed by a weekly workflow

A scheduled GitHub Actions workflow SHALL run the pipeline once a week and on manual dispatch, with the image CDN private key supplied from a repository secret. When the run changes any file, the workflow SHALL run the unit test suite against the changed data, then open a pull request with the changes for review, and SHALL NOT commit to `main` directly. A failing suite SHALL NOT prevent the pull request: it SHALL open as a draft that reports the failure. When the run changes nothing, the workflow SHALL open no pull request. When the secret is unset, the workflow SHALL fail before fetching anything.

#### Scenario: New product listed upstream

- **WHEN** the weekly run finds a product on the official lineup that `products.json` lacks
- **THEN** the workflow opens a pull request adding it, with its shots already on the image CDN

#### Scenario: Nothing changed upstream

- **WHEN** the weekly run produces a byte-identical catalog
- **THEN** no branch or pull request is created

#### Scenario: Upload key missing

- **WHEN** the workflow runs without the image CDN private key secret
- **THEN** it fails naming the missing secret and writes nothing

#### Scenario: New data breaks a unit test

- **WHEN** the unit suite fails against the updated catalog
- **THEN** the workflow still opens the pull request, as a draft whose body says the tests failed and links the run

### Requirement: Product shot size is recorded

The pipeline SHALL record on each product the pixel side length of its square official shots, determined by the shot host: 1500 for `assets-toy.bandai.co.jp` and 1200 for `bandai-a.akamaihd.net`. A product whose shots come from both hosts SHALL fail the run naming the product.

#### Scenario: Launch product

- **WHEN** a product's shots are served from `assets-toy.bandai.co.jp`
- **THEN** its record carries a shot size of 1500

#### Scenario: Second-wave product

- **WHEN** a product's shots are served from `bandai-a.akamaihd.net`
- **THEN** its record carries a shot size of 1200

#### Scenario: Mixed hosts

- **WHEN** one product's shots come from both hosts
- **THEN** the run fails naming the product and writes nothing

### Requirement: Released products without a mapping are listed

Given a date, the system SHALL list every part-bearing product and every booster pack released on or before that date that has no mapping entry. The result SHALL depend only on the catalog data and the given date, never on the current clock, so committed data cannot start failing checks as time passes.

#### Scenario: Released product listed

- **WHEN** the check runs for 2026-12-13 and BR-11, a starter set released 2026-11-07, has no mapping
- **THEN** BR-11 is listed

#### Scenario: Unreleased product not listed

- **WHEN** the check runs for 2026-12-13 and BR-15 releases on 2026-12-26 with no mapping
- **THEN** BR-15 is not listed

#### Scenario: Same data, later date

- **WHEN** the check runs for 2026-12-26 on the same data
- **THEN** BR-15 is listed

#### Scenario: Released booster pack listed

- **WHEN** the check runs for 2026-12-13 on data where BR-14, a booster pack released 2026-12-05, has no mapping
- **THEN** BR-14 is listed

#### Scenario: Mapped booster pack not listed

- **WHEN** the check runs for 2026-12-13 and BR-14 is mapped with its sets
- **THEN** BR-14 is not listed

### Requirement: A mapping skeleton is drafted for each listed product

For each listed product the system SHALL draft a mapping skeleton for a person to complete. It SHALL give positions and quantities from printed part counts, or from the shape that every mapped product of the same type shares when contents are unpublished, and SHALL mark every unknown as unknown. The cowl of a starter set SHALL be suggested from the product name and marked as a guess. A booster pack's skeleton SHALL state that its positions describe one set and that every set needs its own entry. A skeleton SHALL NOT be written into the curated mapping.

#### Scenario: Starter set with unpublished contents

- **WHEN** BR-11 "Abyss Shark", a starter set with contents `body: 1`, is listed and all mapped starter sets share one cowl, one bumper, four tires, one chassis, and a charger
- **THEN** its skeleton has those positions, suggests `cowl:abyss-shark` as a guess, and marks the bumper, tires, and chassis unknown

#### Scenario: Type with no established shape

- **WHEN** a listed set has unpublished contents and no mapped product of its type exists
- **THEN** its skeleton states that the contents are unknown

#### Scenario: Skeleton not purchasable

- **WHEN** a skeleton is drafted for a product
- **THEN** the product is still not offered for purchase recording

#### Scenario: Booster pack skeleton

- **WHEN** a booster pack with printed contents `tire: 4, sticker: 1` is listed
- **THEN** its skeleton has one tire position of quantity 4 marked unknown and states that it describes one set

### Requirement: Catalog update fails while a released product has no mapping

The weekly workflow SHALL check, as of its run date, for released products without a mapping, and SHALL fail while any remain. When the catalog changed, it SHALL still open the pull request, as a draft whose body lists each such product with its skeleton. When the catalog did not change, the run SHALL fail and list them in its job summary. On a catalog-update pull request branch, CI SHALL run the same check as of the current date.

#### Scenario: New data with an unmapped release

- **WHEN** a weekly run changes the catalog while BR-11 is released and unmapped
- **THEN** the run fails and opens a draft pull request whose body lists BR-11 and its skeleton

#### Scenario: Product crosses its release date with no data change

- **WHEN** a weekly run finds no catalog change but BR-15 has passed its release date with no mapping
- **THEN** the run fails, its job summary lists BR-15 and its skeleton, and no pull request is created

#### Scenario: Mappings pushed onto the update pull request

- **WHEN** the maintainer pushes mappings for every listed product onto a catalog-update branch
- **THEN** the release check in CI passes on that branch

#### Scenario: Main unaffected by the date

- **WHEN** a commit lands on `main` after a product's release date while that product has no mapping
- **THEN** the unit suite and `main` CI do not fail because of it

### Requirement: Mapping lines may carry remarks

A part or accessory line in a mapping MAY carry remarks: free text about that item in that product, such as a bonus variation. Validation SHALL fail when remarks are present but blank.

#### Scenario: Remark on a charger line

- **WHEN** a charger line carries a remark about a bonus variation
- **THEN** validation accepts it

#### Scenario: Blank remark rejected

- **WHEN** a mapping line carries remarks that are empty or only whitespace
- **THEN** validation fails naming the product and item

### Requirement: Accessory variant data is validated

An accessory line's variant SHALL carry a non-blank colour label and MAY carry a non-blank add-on name. Validation SHALL fail when an accessory variant has an image, a blank colour, or a blank add-on. Validation SHALL fail when one product's mapping lists the same part or accessory id on more than one line.

#### Scenario: Accessory colour accepted

- **WHEN** a charger line carries a variant with the colour Grey
- **THEN** validation succeeds

#### Scenario: Accessory image rejected

- **WHEN** a charger line's variant carries an image
- **THEN** validation fails naming the product and accessory

#### Scenario: Blank accessory colour rejected

- **WHEN** a charger line's variant has an empty colour
- **THEN** validation fails naming the product and accessory

#### Scenario: Accessory add-on accepted

- **WHEN** a charger line carries a variant with the colour Blue and the add-on Joint Lever
- **THEN** validation succeeds

#### Scenario: Blank accessory add-on rejected

- **WHEN** a charger line's variant has an empty add-on
- **THEN** validation fails naming the product and accessory

#### Scenario: Duplicate line rejected

- **WHEN** a product's mapping lists the same item id on two lines
- **THEN** validation fails naming the product and item

### Requirement: Booster pack sets are validated

A booster pack's mapping SHALL list one or more sets and no parts or accessories of its own; any other product's mapping SHALL list no sets. Each set SHALL have a digits-only id unique within its product and a non-empty colour label. Validation SHALL fail naming the product, and the set where there is one, for any breach.

#### Scenario: BR-14 sets accepted

- **WHEN** BR-14, printed `tire: 4, sticker: 1`, maps six sets of four tires each
- **THEN** validation reports no error for it

#### Scenario: Duplicate set id rejected

- **WHEN** two sets of one product share an id
- **THEN** validation fails naming the product and the id

#### Scenario: Sets on a fixed-contents product rejected

- **WHEN** a starter set's mapping lists sets
- **THEN** validation fails naming the product

#### Scenario: Booster pack with fixed parts rejected

- **WHEN** a booster pack's mapping lists parts outside any set
- **THEN** validation fails naming the product

### Requirement: Each booster pack set is checked like a fixed mapping

Each set's per-slot part counts SHALL equal the product's printed slot contents, each item SHALL appear on at most one line per set, and its variant images SHALL be checked as for any part line. The same item MAY appear in several sets of one product.

#### Scenario: Set with the wrong tire count rejected

- **WHEN** one BR-14 set lists two tires
- **THEN** validation fails naming BR-14 and that set

#### Scenario: Same tire in two sets accepted

- **WHEN** BR-14 sets 3 and 6 each list H36 ×4 in different colours
- **THEN** validation reports no error for it

#### Scenario: Item listed twice in one set rejected

- **WHEN** one set lists H36 on two lines
- **THEN** validation fails naming the product, the set and H36
