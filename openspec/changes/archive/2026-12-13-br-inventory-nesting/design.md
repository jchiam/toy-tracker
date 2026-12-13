# Design

## Context

See proposal.md for the problem. The relevant structure today:

- Items view (`InventoryItems.tsx`): `details.br-item-group` > `summary` (item row) > either `ul.br-variant-groups` of `details.br-variant-group` (colour rows, each holding an `InstanceList`), or an `InstanceList` directly when the item has one colour.
- Purchases view (`InventoryPurchases.tsx`): `details.br-purchase` > `summary` > `div.br-purchase-body` holding a note, an `InstanceList` and the purchase-level actions (Delete purchase).
- `InstanceList` renders `ul.br-instance-list` > `li.br-instance`; its buttons share the bordered button rule with toolbars, dialogs and confirm forms (`BrPage.css:365`).
- All three summary rules use `display: flex`, which removes the browser's disclosure marker.
- `.br-variant-groups` and `.br-instance-list` pad with `--spacing-md`, the same as the item summary, and `.br-variant-group .br-instance-list` resets that to zero: every level starts at one left edge.
- The only narrow-screen breakpoint in `BrPage.css` is `@media (max-width: 640px)`. `.main-content` pads `--spacing-xl` at every width (out of scope).

## Goals / Non-Goals

**Goals:**

- One visual system for three tiers that works wherever `InstanceList` appears, at depth 2 or 3.
- CSS-first: markup changes only where a wrapper or hook class is unavoidable.

**Non-Goals:**

- Replacing instance buttons with an overflow menu.
- Colour swatches on colour rows.
- App-wide padding on phones (`.main-content`).
- Any change to counts, ordering, labels or actions.

## Decisions

### Three tiers, depth set by the container

Tier 1 is the item or purchase summary: base size, semibold name, totals. Tier 2 is an inset panel (`--color-bg-elevated`, rounded, inside the card) holding colour rows in small text, or, for a single-colour item or a purchase, the instance rows directly. Tier 3 is instance rows: small text, indented, with a left rail.

`InstanceList` styles itself only as leaves (text size, rail, quiet buttons). The indentation it sits at comes from its container, so the same list is correct under a colour row (depth 3), a single-colour item (depth 2) and a purchase (depth 2).

Alternatives: indentation alone (costs more width, no grouping cue); typographic demotion alone (cheapest, but every level still starts at one edge, which is the core complaint).

### Indent equals the chevron gutter

Every summary gets a chevron in a fixed gutter of `--spacing-md` (16px). Each nested level indents by that same gutter, so a child's text starts where its parent's label text starts, and the tier-3 rail sits under the parent's chevron. Depth 3 costs 32px in total.

### Chevron drawn in CSS

A `::before` on each expandable summary draws a chevron (border-drawn or a glyph with empty alt text, so screen readers do not read it); `details[open] > summary::before` rotates it 90 degrees with `--transition-fast`. The open or closed state is already announced natively by `details`. The global `prefers-reduced-motion` rule in `animations.css` already shortens the rotation; no extra rule is needed.

Alternative: restore the native marker by changing summaries off `display: flex`. Rejected because the counts rely on flex `margin-left: auto`, and native markers differ across browsers.

### Quiet instance buttons

Buttons inside `.br-instance-actions` drop border and background until `:hover` or `:focus-visible`, keep `min-height: 36px` so the tap target is unchanged, and keep `button.br-danger`'s colour. Confirm-form buttons (`.br-instance-confirm`) and purchase-level actions (`.br-purchase-actions`, Delete purchase) keep the bordered style, since they belong to a confirmation step or to tier 1.

The quiet style is an override scoped to `.br-instance .br-instance-actions button`, not a removal from the shared bordered rule: the build views reuse `.br-instance-actions` (`BuildPosition.tsx`) and `.br-instance-confirm` (`BuildView.tsx`), and must keep bordered buttons. The danger hover is restated at the same scope so Delete keeps its red hover. For the same reason, the confirm form gets the surface colour only inside `.br-instance`, where it would otherwise vanish against the elevated panel.

The chevron's centre sits a little left of the gutter's middle (`--br-chevron-c`), so it clears the label; rails follow that centre.

### Narrow screens

Inside the existing `@media (max-width: 640px)`, the tier-2 panel drops its side margins and top corners and spans the card edge to edge; its bottom corners follow the card's. The gutter indent and rail stay as on desktop. Text positions are measured from the card edge, not the panel, so spanning the panel saves no text width: phones pay the same indent as desktop. Depth-3 text starts 48px from the card edge (pad plus one gutter per level), about 26px further in than before this change. At 375px nothing overflows, and purchase rows wrap to fewer lines than before because the source label is smaller.

Alternatives: no indent on phones, rail only (tiers 2 and 3 would share an edge again); a smaller indent (text would no longer line up with the parent's label).

## Risks / Trade-offs

- [Quiet buttons are harder to discover, especially on touch, where there is no hover] → Keep the label text in the primary colour and the 36px target; check legibility in the 375px screenshot.
- [Elevated panel contrast on the dark theme is low] → Check in Storybook screenshots; if the panel does not read, use a top border on the panel as well as the fill.
- [CSS-only change has no unit-test coverage] → Existing role and name queries guard behaviour. A Playwright test (`inventory nesting reads as three levels`, at 1280px and 375px) measures the layout: each level indented from its parent, instance text aligned with its colour label to 1px, a solid rail, smaller colour-row text, the chevron turning on open, quiet instance buttons, and no horizontal overflow. Storybook `Expanded` stories cover the look by eye. Pixel-baseline screenshots were not added, to avoid a baseline-image workflow.
- [Shared `.br-item-groups` list class also holds purchases] → Purchases get the same tiers by design; verify the Purchases view in the same screenshot pass.
