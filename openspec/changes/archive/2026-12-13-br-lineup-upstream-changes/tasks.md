# Tasks

## 1. Parser

- [x] 1.1 Read a missing style badge as no style in `parseLineup`, still failing on an unknown badge class; verify `catalog.test.ts` covers BR-14 and BR-16 (no badge) and the unknown-style failure
- [x] 1.2 Accept `BR-[0-9A-Z]+` codes in the lineup and both title patterns; verify tests parse BR-CG from the lineup and both item pages
- [x] 1.3 Sort numbered codes before lettered ones in `serializeProducts`; verify a test sorts BR-CG after BR-14

## 2. Fixtures

- [x] 2.1 Refresh `lineup.html` from the live page and add trimmed `item-br-cg.{ja,en}.html` (no description prose); verify `npm run data:br` with no image key parses all 17 products
