/**
 * Fails while a released, part-bearing Baraba Ride product or booster pack has no mapping,
 * as of today (UTC). Run with `npm run check:br-releases` — by the weekly
 * update-br-data.yml workflow and by CI on its `chore/update-br-data-` branches,
 * never by the unit suite: the result changes as release dates pass.
 *
 * Prints the report of draft skeletons, and also writes it to the path in
 * BR_PENDING_REPORT when that is set (empty file when nothing is pending).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkReleases } from './releases.ts';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'data', 'br');
const read = (file: string) => JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));

// UTC, not `todayIso` from labels.ts (the user's local date): the workflows run
// on UTC runners and the date must not depend on where the check runs.
const asOf = new Date().toISOString().slice(0, 10);
const { pending, report } = checkReleases(
  {
    products: read('products.json'),
    parts: read('parts.json'),
    productParts: read('product-parts.json'),
  },
  asOf,
);

const reportPath = process.env.BR_PENDING_REPORT;
if (reportPath) writeFileSync(reportPath, report);

if (pending.length > 0) {
  console.error(`Released without a part mapping as of ${asOf}: ${pending.join(', ')}\n`);
  console.error(report);
  process.exit(1);
}
console.log(`Every released part-bearing product and booster pack has a mapping as of ${asOf}.`);
