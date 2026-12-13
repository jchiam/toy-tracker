# Proposal

## Why

In the Inventory Items view, each part's name is followed by its Japanese name as a sub-label. That sub-label is hidden when it matches the English name. Tire names are letter codes (`RW32`, `H36`) whose Japanese name is the same code, so tires get no sub-label, and the meaning of the letters is not shown. The catalog already records that meaning as a part's subtitle (`RW32` → "Right Wing"), and the parts view shows it. Inventory does not.

## What Changes

- In the Items view, an item whose part records a subtitle shows the subtitle as a sub-label after its name, in the same place as the Japanese name. `RW32` reads "RW32 · Right Wing".
- A part with both a differing Japanese name and a subtitle shows both, the Japanese name first. No current part has both.
- A part with no subtitle shows as it does today.
- B32 (BR-11) gets the subtitle "Blade". No source explains its letter: the fan compilation glosses only WING, HORN and CLAW. The collection owner chose "Blade" as a provisional gloss on 2026-12-13, and it is to be replaced if an official meaning surfaces. The parts view shows it too, since it reads the same field.
- Accessories have no subtitle and are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-inventory`: Items view item names show the part's subtitle as a sub-label.

## Impact

- `src/pages/baraba-ride/InventoryItems.tsx`, plus its test and story. CSS only if the sub-label needs a style; the existing `.br-part-subtitle` rule can be reused.
- `src/data/br/parts.json`: `subtitle` on `tire:b32`. No type, database or id change; `Part.subtitle` already exists.
