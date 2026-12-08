# Proposal

## Why

On a part card, the subtitle ("Horn", "Right Wing") sits as far from the part's name as from the variant images below it. Each element in the card is spaced evenly. As a result, the subtitle reads as a caption for the variant images rather than as the gloss of the name it explains. The subtitle needs to sit visibly with the name.

## What Changes

- On a part card in the parts view, the name, its subtitle and its Japanese name line form one tight block.
- The gap between the name and the subtitle (or Japanese name) becomes clearly smaller than the gap between that block and the variant images.
- Cards with neither a subtitle nor a Japanese name line keep their current look.
- No data, route or text changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-part-catalog`: the "Parts show their subtitle" requirement adds that the subtitle is placed visibly with the name, closer to it than to the variant images.

## Impact

- `src/pages/baraba-ride/PartCatalog.tsx`: wraps the name, subtitle and Japanese name in one heading block.
- `src/pages/baraba-ride/BrPage.css`: tight spacing inside that block, using spacing tokens only.
- `src/pages/baraba-ride/PartCatalog.test.tsx`, `tests/baraba-ride.spec.ts`: a structure test and a measured layout check.
- Depends on `br-part-subtitles` (PR #16), which introduces the subtitle. Land that first, or both together.
