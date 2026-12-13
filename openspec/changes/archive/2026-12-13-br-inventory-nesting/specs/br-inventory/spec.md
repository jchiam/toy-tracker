## ADDED Requirements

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
