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

Parts, accessories, and the product-to-contents mapping SHALL be maintained as hand-edited JSON under `src/data/br/`. Validation SHALL fail when a mapping references an unknown product code, part id, or accessory id, when an accessory line carries a variant, or when a part id or accessory id does not start with its own slot or kind, and SHALL report products that have no mapping.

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

Each product-to-part mapping entry MAY carry a variant: a colour label and an image reference made of a shot number and a crop box. Validation SHALL fail when a variant's shot number is not one of its product's recorded shots, when a crop box is not made of non-negative integers with positive width and height, or when the box extends beyond the shot's 1500 by 1500 pixels. Validation SHALL report mapping entries that have no variant image.

#### Scenario: Shot out of range

- **WHEN** a variant references shot 6 of a product with five shots
- **THEN** validation fails naming the product, part, and shot

#### Scenario: Crop outside the shot

- **WHEN** a variant's crop box extends beyond the shot's bounds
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
