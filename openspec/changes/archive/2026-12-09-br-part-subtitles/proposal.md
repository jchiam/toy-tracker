# Proposal

## Why

The tire names are codes: `RW32`, `LW32`, `H36`, `C36`. They say nothing to someone who doesn't already know the line. The letters stand for the tire's side or shape: RW / LW are the right and left wing tires (sides confirmed by the collection owner), H is Horn (one horn) and C is Claw (three claws). Fan reference: 競技玩具研究所, kyoganken.sakura.ne.jp/baraba. A quiet sublabel under the name explains the code without renaming the part.

## What Changes

- A part may carry an optional English **subtitle**. It is hand-curated in `src/data/br/parts.json` next to the part's names.
- The four tires get subtitles: RW32 → "Right Wing", LW32 → "Left Wing", H36 → "Horn", C36 → "Claw".
- The parts view shows a part's subtitle under its name, in the same light secondary style as the Japanese name line. Parts without a subtitle look as they do today.
- The catalog validator rejects an empty or whitespace-only subtitle.
- Part ids and names are unchanged, so stored inventory and builds are unaffected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-part-catalog`: adds a requirement that the parts view shows a part's subtitle when the catalog records one.

## Impact

- `src/lib/br/types.ts`: optional `subtitle` on `Part`.
- `src/data/br/parts.json`: subtitles on the four tires. The file is hand-curated, not generated.
- `src/lib/br/validate.ts`: subtitle check, with a unit test.
- `src/pages/baraba-ride/PartCatalog.tsx` (+ test, story): renders the sublabel.
- No database, route or dependency changes.
