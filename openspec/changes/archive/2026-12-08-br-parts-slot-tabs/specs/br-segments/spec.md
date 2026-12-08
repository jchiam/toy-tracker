# Spec Delta

## MODIFIED Requirements

### Requirement: Earlier query-string links redirect

Links in the earlier query-string form SHALL lead to the matching view: `/baraba-ride?product=<code>` to `/baraba-ride/catalog/products/<code>`, and `/baraba-ride?view=parts` to the parts view's default slot address (`/baraba-ride/catalog/parts/cowl` today). When both parameters are present, the product SHALL take precedence.

#### Scenario: Earlier product link

- **WHEN** a signed-in user opens `/baraba-ride?product=BR-01`
- **THEN** the address becomes `/baraba-ride/catalog/products/BR-01` and that product's detail is shown

#### Scenario: Earlier parts link

- **WHEN** a signed-in user opens `/baraba-ride?view=parts`
- **THEN** the address becomes `/baraba-ride/catalog/parts/cowl` and the parts view is shown

#### Scenario: Both parameters present

- **WHEN** a signed-in user opens `/baraba-ride?view=parts&product=BR-01`
- **THEN** the address becomes `/baraba-ride/catalog/products/BR-01`

### Requirement: Catalog offers Products and Parts views

Within the Catalog segment the page SHALL show a sub-navigation offering Products and Parts and SHALL indicate the current one. Products SHALL be indicated on both the product list and a product's detail. Parts SHALL be indicated on every slot of the parts view. The sub-navigation SHALL NOT appear in the Builds segment. Inventory has its own sub-navigation per "Inventory offers Items and Purchases views".

#### Scenario: Products current on the list

- **WHEN** a signed-in user opens `/baraba-ride/catalog`
- **THEN** the sub-navigation shows Products as current

#### Scenario: Products current on a product detail

- **WHEN** a signed-in user opens `/baraba-ride/catalog/products/BR-01`
- **THEN** the sub-navigation shows Products as current

#### Scenario: Parts current on the parts view

- **WHEN** the user selects Parts in the sub-navigation
- **THEN** the address becomes `/baraba-ride/catalog/parts/cowl` and Parts is shown as current

#### Scenario: Parts current on any slot

- **WHEN** a signed-in user opens `/baraba-ride/catalog/parts/tire`
- **THEN** the sub-navigation shows Parts as current

#### Scenario: Absent outside Catalog

- **WHEN** a signed-in user opens the Builds segment
- **THEN** no Products / Parts sub-navigation is shown
