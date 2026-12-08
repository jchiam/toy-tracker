# Design

## Context

`CatalogSegment` in `BrPage.tsx` mounts `PartCatalog` at the exact route `parts`. `PartCatalog` maps `SLOTS` to groups, drops empty ones, and renders every group as a `section.br-slot-group` labelled by its `h2.br-slot-heading`. The Parts tab of the Catalog sub-navigation is marked current through `useMatch(brRoutes.parts)`, an exact match. Two sub-navigations already exist (Catalog: Products / Parts; Inventory: Items / Purchases). Both are a `nav.br-tabs` of plain `Link`s with `aria-current`, one address per view, and redirects use `<Navigate replace>`. The catalog holds 3 cowls, 3 bumpers, 4 tires and 1 chassis today.

## Goals / Non-Goals

**Goals:**

- One address per slot, so a slot can be linked, reloaded and reached with back / forward.
- Reuse the existing tab pattern and styling. No new CSS beyond what a third tab row needs.
- Keep `PartCatalog` a pure render of props, so its tests and stories stay simple.

**Non-Goals:**

- Remembering the last slot viewed when returning to Parts.
- Part counts in the tab labels, search, or filters inside a slot.
- Changing part cards, variant strips or product links.
- Linking from elsewhere in the app (product detail, builds) into a part's slot.

## Decisions

### Slot address is a path segment named by the slot id

`/baraba-ride/catalog/parts/<slot>`, with the `Slot` value itself (`cowl`, `bumper`, `tire`, `chassis`) as the segment, built by a new `brRoutes.partSlot(slot: Slot)`. `brRoutes.parts` stays as the bare address.

- Alternative: a query string (`?slot=tire`). Rejected: the project moved from query strings to paths for every view, and the earlier query links only survive as redirects.
- Alternative: plural headings (`tires`). Rejected: the singular id is already the domain key and needs no mapping table.

### Routing: index redirect plus `:slot`, parsed in `BrPage`

In `CatalogSegment` the `parts` route becomes `parts/*`, rendering a small `PartsRoute` with nested routes:

- index → `<Navigate to={brRoutes.partSlot(firstSlot)} replace />`
- `:slot` → validate against `SLOTS` and against the slots that have parts. Valid: render `<PartCatalog slot={slot} … />`. Invalid: `<Navigate to={brRoutes.parts} replace />`, which lands on the index redirect.

`firstSlot` is the first entry of `SLOTS` with at least one part. A pure helper in `src/lib/br/catalog.ts` (`slotsWithParts(parts)`) returns the non-empty slots in `SLOTS` order. `PartsRoute` uses it for validation and the default. `PartCatalog` uses it for the tabs.

`RootRedirect` keeps sending `?view=parts` to `brRoutes.parts`. The index redirect then takes it to the first slot. Both hops replace, so back still leaves the page, as `br-segments` requires.

The Catalog Parts tab keeps linking to `brRoutes.parts` rather than computing the first slot itself. The default lives in one place. The current-tab test becomes `useMatch(`${brRoutes.parts}/*`)`, which matches the bare address and every slot address.

- Alternative: parse `useParams` inside `PartCatalog`. Rejected: every unit test and story would need a matching `Routes` tree to pass a slot.

### Slot sub-navigation lives in `PartCatalog`

`PartCatalog` takes a `slot: Slot` prop. It renders `nav.br-tabs[aria-label="Part slots"]` with one `Link` per `slotsWithParts(parts)` entry, labelled by `SLOT_HEADINGS`, `aria-current="page"` on the current one, then the one slot's `section.br-slot-group`. The outer `section[aria-label="Parts"]` stays, so the existing region queries keep working.

- Alternative: ARIA `tablist` / `tab` / `tabpanel` with arrow-key handling. Rejected: these tabs change the address and are links, like the other two sub-navigations. A tablist would be the odd one out and would hide the addresses from link semantics.

### The slot heading stays

The `h2` slot heading (Cowls, Bumpers…) still opens the slot's section, though the current tab carries the same word. It names the region for assistive technology and in tests. It also matches the design system's "view opens with an h2" layout. Dropping it would leave the section unlabelled or labelled by an invisible `aria-label`.

## Risks / Trade-offs

- [A third tab row deepens the header on phones] → The rows wrap through `.br-tabs`' `flex-wrap`. The phone-width e2e case gains an assertion on the new nav, so horizontal overflow fails the build.
- [Existing tests assume one page with every slot] → `BrPage.test.tsx`, `PartCatalog.test.tsx` and three e2e cases in `tests/baraba-ride.spec.ts` assert `/catalog/parts`, the `Bumpers` heading on the default view, or `Alpha found in` (a chassis) there. The tasks update each to the slot it needs.
- [Earlier `?view=parts` links now take two redirects] → Both replace history. This costs one extra render, with no visible effect.
- [A future slot added to `SLOTS` with no parts] → It gets no tab, and its address redirects to the default. This is covered by the "slot with no parts" scenario.
