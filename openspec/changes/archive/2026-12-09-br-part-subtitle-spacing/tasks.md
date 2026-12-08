# Tasks

## 1. Heading block

- [x] 1.1 In `PartCatalog.tsx`, wrap the part's `h3`, subtitle and Japanese name line in `div.br-part-heading`; verify `PartCatalog.test.tsx` asserts that the H36 heading and its "Horn" subtitle share one `.br-part-heading`, and that the existing tests still pass (the H36 heading's name is still exactly `H36`)
- [x] 1.2 Style `.br-part-heading` in `BrPage.css` as a flex column with `gap: var(--spacing-1)`; verify `npm run lint` and `npm run format:check` pass
- [x] 1.3 In a dedicated test in `tests/baraba-ride.spec.ts`, open the tires and measure the H36 heading, its subtitle and its variant strip; verify the name-to-subtitle gap is smaller than the subtitle-to-strip gap with `npx playwright test --project=chromium`
- [x] 1.4 View the `Tires` and `Cowls` stories of `PartCatalog.stories.tsx`; verify each subtitle and Japanese name sits visibly with its name, and that `npm run build:storybook` succeeds

## 2. Integration

- [x] 2.1 Run `npx openspec validate br-part-subtitle-spacing --strict`, `npm run test`, `npm run build` and `npx playwright test`; verify all pass

## Workflow follow-up

- Depends on `br-part-subtitles` (PR #16). Land that first, or ship both together on its branch.
- Archive after merge with `npx openspec archive br-part-subtitle-spacing`.
