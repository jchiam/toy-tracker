# Tasks

## 1. Tests

- [x] 1.1 Accept lettered codes in the committed-data image-path check (`validate.test.ts`); verify it passes on a catalog containing BR-CG
- [x] 1.2 Derive the expected lists and counts in `ProductCatalog.test.tsx` and the catalog e2e spec from the committed catalog, each pinned to known members; verify both pass on the current 14-product catalog and on a regenerated 17-product one

## 2. Workflow

- [x] 2.1 In `update-br-data.yml`, run `npm test` as its own step (continue on error), commit with `HUSKY=0`, and open a draft PR reporting the failure when the suite fails
- [x] 2.2 Describe the test step and draft PR in the `CLAUDE.md` CI section
