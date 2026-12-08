# Tasks

## 1. Data

- [x] 1.1 Add optional `subtitle?: string` to `Part` in `src/lib/br/types.ts`, with a doc comment; verify `npm run build` typechecks
- [x] 1.2 Add subtitles to the four tires in `src/data/br/parts.json` (`tire:rw32` "Right Wing", `tire:lw32` "Left Wing", `tire:h36` "Horn", `tire:c36` "Claw"); verify `npm run format:check` passes on the file
- [x] 1.3 In `validateCatalog`, report `Part "<id>" has an empty subtitle` for a blank or whitespace-only subtitle; verify `validate.test.ts` covers a blank subtitle (error) and a missing one (no error), and that the existing catalog test still validates clean

## 2. Parts view

- [x] 2.1 Render `p.br-part-subtitle` under the part name in `PartCatalog.tsx` when present, styled in `BrPage.css` with the `.br-name-ja` tokens; verify `PartCatalog.test.tsx` asserts "Horn", "Claw", "Right Wing" and "Left Wing" on the tire cards, no subtitle on Storm Falcon, and that the H36 heading's name is still exactly `H36`
- [x] 2.2 Check the `Tires` story of `PartCatalog.stories.tsx` shows the sublabels; verify `npm run build:storybook` succeeds

## 3. Integration

- [x] 3.1 Run `npx openspec validate br-part-subtitles --strict`, `npm run format:check`, `npm run lint`, `npm run test`, `npm run build` and `npx playwright test --project=chromium`; verify all pass

## Workflow follow-up

- Archive after merge with `npx openspec archive br-part-subtitles`.
