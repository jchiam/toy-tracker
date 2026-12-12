# Tasks

## 1. Workflow

- [x] 1.1 Add `.github/workflows/update-br-data.yml` (weekly cron + `workflow_dispatch`, `contents`/`pull-requests: write`), modelled on game-tracker's `update-*-data.yml`: guard step failing on an empty `IMAGEKIT_PRIVATE_KEY`, `npm run data:br`, change check, branch `chore/update-br-data-<date>` + `gh pr create`

## 2. Docs

- [x] 2.1 Update the `scripts/br/fetch-catalog.ts` header and the `CLAUDE.md` commands and CI sections to describe the scheduled run
