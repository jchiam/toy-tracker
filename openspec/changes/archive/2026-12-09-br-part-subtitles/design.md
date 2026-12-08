# Design

## Context

`Part` (`src/lib/br/types.ts`) has `id`, `slot`, `nameEn` and `nameJa`, hand-curated in `src/data/br/parts.json`. The tires' `nameJa` equals their `nameEn`, so the part card's `.br-name-ja` line (small, `--color-text-dim`) is hidden for them. `validateCatalog` checks parts against products in a unit test and in the data pipeline.

Meanings come from two sources. The collection owner confirmed that RW / LW are the right and left tires. The fan site 競技玩具研究所 (kyoganken.sakura.ne.jp/baraba) labels the tires "(WING)", "(HORN)" and "(CLAW)", and its descriptions match those labels: 「２枚のウイング」, 「１本角」, 「３本爪」. Bandai's pages don't spell the letters out.

## Goals / Non-Goals

**Goals:**

- Explain a part code in place, on the parts view card, without renaming the part.
- Keep the data hand-curated next to the names it explains.

**Non-Goals:**

- Showing subtitles in product detail, inventory, builds or pickers. A later change can add them, since the field will exist.
- Japanese subtitles.
- Explaining the number (32 / 36). The fan site only guesses it is the diameter in mm.
- Left/right placement rules for RW32 / LW32 in builds.

## Decisions

### An optional `subtitle` field on `Part`, not a tire-only lookup

`subtitle?: string` on `Part`, set in `parts.json`. Any part can use it, though only the tires do today. The text sits with the names it explains, and it reaches every surface that already receives a `Part`.

- Alternative: a `TIRE_LETTERS` map in `labels.ts` keyed on the code's prefix. Rejected: parsing names is brittle, and the meaning is catalog data, not UI vocabulary.
- Alternative: rename the tires (`nameEn: "H36 Horn"`). Rejected: the codes are the official names, and they appear in builds, inventory and tests.

### Rendered as a secondary line under the name

`<p className="br-part-subtitle">` sits after the `h3` and before the Japanese name line. It reuses the `.br-name-ja` text treatment (`--typography-font-size-sm`, `--color-text-dim`) under its own class, so the two can diverge later. It carries no `lang="ja"`. Only tokens are used.

- Alternative: add it inside the `h3` (`H36 · Horn`). Rejected: it would change the part's accessible name, which many tests and `aria-label`s (`H36 found in`, `H36 variants`) depend on.

### Validator rejects a blank subtitle

`validateCatalog` adds the error `Part "<id>" has an empty subtitle` when `subtitle` is present but blank after trimming. A missing field is fine.

## Risks / Trade-offs

- [Fan-sourced meanings could be wrong] → Only the letters' meanings are fan-sourced, and they match the tires' visible shapes. The data is a one-line edit to correct, and the subtitle is display-only, not an id.
- [Future tires with unknown letters] → They simply have no subtitle until one is known.
