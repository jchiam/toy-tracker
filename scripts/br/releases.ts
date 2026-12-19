/**
 * The release check behind `npm run check:br-releases`: which released
 * part-bearing products and booster packs still have no mapping as of a given
 * date, with a draft skeleton of each. Kept apart from the clock and the file system so it can be
 * tested; `check-releases.ts` supplies today's date and the committed data.
 */
import { draftSkeleton, pendingMappings, renderPendingReport } from '../../src/lib/br/pending.ts';
import type { Part, Product, ProductParts } from '../../src/lib/br/types.ts';

export interface CatalogData {
  products: Product[];
  parts: Part[];
  productParts: ProductParts[];
}

export interface ReleaseCheck {
  /** Codes of released products without a mapping. Empty when the check passes. */
  pending: string[];
  /** Markdown report of their skeletons. Empty when the check passes. */
  report: string;
}

export function checkReleases(
  { products, parts, productParts }: CatalogData,
  asOf: string,
): ReleaseCheck {
  const pending = pendingMappings(products, productParts, asOf);
  const skeletons = pending.map((p) => draftSkeleton(p, products, productParts, parts));
  return { pending: pending.map((p) => p.code), report: renderPendingReport(skeletons, asOf) };
}
