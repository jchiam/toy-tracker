# Spec Delta

## MODIFIED Requirements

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
