# Proposal

## Why

The Baraba Ride catalog only changes when someone remembers to run `npm run data:br`. New products appear on the official Bandai lineup without warning, so the catalog falls behind. The sibling game-tracker project solves the same problem with a weekly GitHub Actions job per game that re-runs the update script and opens a pull request when the data changed. The pipeline spec currently forbids running in CI; that ban predates any need for a schedule.

## What Changes

- A weekly workflow (`.github/workflows/update-br-data.yml`, Sundays 00:00 UTC, plus manual dispatch) runs `npm run data:br` with the `IMAGEKIT_PRIVATE_KEY` repository secret and opens a pull request when `src/data/br/` changed.
- The workflow fails before fetching when the secret is unset, so a run never commits shot paths that were not uploaded.
- The pipeline spec drops "SHALL NOT run in CI". It still never runs as part of the app build, and the sequential one-second request spacing, the no-prose rule and the no-images-in-repo rule are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-data-pipeline`: the "Only factual fields are extracted" requirement allows the scheduled workflow; a new requirement describes that workflow.

## Impact

- `.github/workflows/update-br-data.yml`: new.
- `scripts/br/fetch-catalog.ts`: header comment.
- `CLAUDE.md`: commands and CI sections.
- Repository settings (by hand): the `IMAGEKIT_PRIVATE_KEY` secret, and "Allow GitHub Actions to create and approve pull requests".
