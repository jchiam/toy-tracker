# Design

## Context

`.br-part-card` (`src/pages/baraba-ride/BrPage.css`) is a flex column with `gap: var(--spacing-sm)`. Its children sit 8px apart, evenly: the image, the slot label, the `h3.br-part-name`, the `p.br-part-subtitle`, the `p.br-name-ja`, the variant strip and the sources list. Both name lines are tighter in type than the 20px name, so the even 8px makes them read as part of the strip below.

## Goals / Non-Goals

**Goals:**

- Group each name with its glosses visually, using spacing tokens only.
- Prove the grouping with a measured layout check, not only DOM structure.

**Non-Goals:**

- Changing the subtitle's font, colour or text.
- Product detail and inventory, which show the Japanese name in their own layouts.
- Spacing of the slot label above the name.

## Decisions

### Wrap the name lines in one heading block

`PartCatalog.tsx` wraps the `h3`, the subtitle and the Japanese name line in `<div className="br-part-heading">`. The block is a flex column with `gap: var(--spacing-1)` (2px). As one child of the card it still sits `--spacing-sm` from the variant strip. Name→subtitle becomes about 2px, and subtitle→images stays 8px.

- Alternative: a negative `margin-top` on `.br-part-subtitle`. Rejected: it fights the parent gap, and it breaks if the subtitle ever comes first.
- Alternative: `hgroup`. Rejected: its semantics are uneven across screen readers, and a plain `div` keeps the `h3`'s accessible name exactly `H36`, as the existing tests and labels need.
- Alternative: a larger gap only above the strip. Rejected: it pushes the images down on every card, and the name lines would still be equidistant from each other and the slot label.

The Japanese name line joins the block for the same reason: on cowls it is the name's gloss too.

### Verify with measured boxes in e2e

jsdom does no layout, so the unit test asserts only that the subtitle and the `h3` share one `.br-part-heading`. The Playwright parts test measures `boundingBox()` on the H36 heading, its subtitle and its variant strip. It asserts that subtitle.top − heading.bottom is less than strip.top − subtitle.bottom.

## Risks / Trade-offs

- [Line-height adds visible space even at a 2px gap] → The e2e check compares measured gaps, so it catches a block that still looks equidistant.
