import { Link } from 'react-router';
import type { ContentsKey, Product, ProductAssortment } from '@/lib/br/types';
import { SLOTS } from '@/lib/br/types';
import {
  PARTS,
  hasRandomContents,
  hasUnpublishedContents,
  variantLabel,
  variantShot,
} from '@/lib/br/catalog';
import type { ResolvedAccessory, ResolvedPart } from '@/lib/br/catalog';
import {
  CONTENTS_LABELS,
  SLOT_LABELS,
  STYLE_LABELS,
  TYPE_LABELS,
  formatDate,
  formatPrice,
} from '@/lib/br/labels';
import { brRoutes } from '@/lib/br/routes';
import { getProductShotUrl, getProductThumbnailUrl, getVariantImageUrl } from '@/lib/imagekit';
import { CatalogImage } from './CatalogImage';

interface ProductDetailProps {
  product: Product;
  /** Named parts in the box, or null when the mapping has not been confirmed. */
  parts: ResolvedPart[] | null;
  /** Mapped accessories in the box, or null when the mapping has not been confirmed. */
  accessories?: ResolvedAccessory[] | null;
  /** A booster pack's sets in id order; empty when it has none mapped. */
  assortments?: ProductAssortment[];
}

interface BoxLine {
  key: string;
  label: string;
  count: number;
  /** An accessory's variant label (colour, then any add-on), shown before its remarks. */
  color?: string;
  remarks?: string;
}

/**
 * What the "In the box" list shows. Printed contents, except for a part-bearing
 * product whose page prints only a body label: its mapping says what is in the
 * box, and without one the contents are unknown (null).
 */
function boxLines(
  product: Product,
  parts: ResolvedPart[] | null,
  accessories: ResolvedAccessory[] | null,
): BoxLine[] | null {
  if (!hasUnpublishedContents(product)) {
    const printed: BoxLine[] = (Object.entries(product.contents) as [ContentsKey, number][]).map(
      ([key, count]) => ({ key, label: CONTENTS_LABELS[key], count }),
    );
    // A mapped accessory's colour and remark join the printed line it accounts
    // for: its kind (`charger`), or the body label a tool prints for itself.
    for (const { accessory, variant, remarks } of accessories ?? []) {
      if (!remarks && !variant) continue;
      const line =
        printed.find((l) => l.key === accessory.kind) ??
        (product.type === 'tool' ? printed.find((l) => l.key === 'body') : undefined);
      if (!line) continue;
      if (variant) line.color = variantLabel(variant);
      if (remarks) line.remarks = line.remarks ? `${line.remarks} ${remarks}` : remarks;
    }
    return printed;
  }
  if (!parts) return null;
  const slotLines = SLOTS.flatMap((slot) => {
    const count = parts.filter((p) => p.part.slot === slot).reduce((n, p) => n + p.quantity, 0);
    return count > 0 ? [{ key: slot, label: SLOT_LABELS[slot], count }] : [];
  });
  const accessoryLines = (accessories ?? []).map(({ accessory, quantity, variant, remarks }) => ({
    key: accessory.id,
    label: accessory.nameEn,
    count: quantity,
    ...(variant && { color: variantLabel(variant) }),
    ...(remarks && { remarks }),
  }));
  return [...slotLines, ...accessoryLines];
}

export function ProductDetail({
  product,
  parts,
  accessories = null,
  assortments = [],
}: ProductDetailProps) {
  const box = boxLines(product, parts, accessories);

  return (
    <article className="br-detail" aria-labelledby="br-detail-title">
      <Link to={brRoutes.catalog} className="br-back-link">
        ← All products
      </Link>

      <header className="br-detail-header">
        <span className="br-code">{product.code}</span>
        <h2 id="br-detail-title" className="br-detail-title">
          {product.nameEn}
        </h2>
        <p className="br-name-ja" lang="ja">
          {product.nameJa}
        </p>
        <div className="br-badges">
          <span className="br-badge">{TYPE_LABELS[product.type]}</span>
          {product.style && (
            <span className="br-badge br-badge-style">{STYLE_LABELS[product.style]}</span>
          )}
        </div>
      </header>

      {product.images.length > 0 && (
        <ul className="br-gallery" aria-label="Product shots">
          {product.images.map((path, i) => {
            const alt = `${product.nameEn}, shot ${i + 1} of ${product.images.length}`;
            const image = (
              <CatalogImage className="br-shot" src={getProductThumbnailUrl(path)} alt={alt} />
            );
            const full = getProductShotUrl(path);
            return (
              <li key={path}>
                {full ? (
                  <a href={full} target="_blank" rel="noopener noreferrer">
                    {image}
                  </a>
                ) : (
                  image
                )}
              </li>
            );
          })}
        </ul>
      )}

      <dl className="br-facts">
        <div>
          <dt>Price</dt>
          <dd>{formatPrice(product.price)}</dd>
        </div>
        <div>
          <dt>Released</dt>
          <dd>{formatDate(product.releaseDate)}</dd>
        </div>
      </dl>

      <section aria-labelledby="br-contents-title">
        <h3 id="br-contents-title" className="br-section-title">
          In the box
        </h3>
        {box ? (
          <ul className="br-list">
            {box.map(({ key, label, count, color, remarks }) => (
              <li key={key}>
                {label} × {count}
                {color && <span className="br-variant-color"> · {color}</span>}
                {remarks && <span className="br-remarks"> · {remarks}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="br-empty">Contents not yet published.</p>
        )}
      </section>

      {parts && parts.length > 0 && (
        <section aria-labelledby="br-parts-title">
          <h3 id="br-parts-title" className="br-section-title">
            Named parts
          </h3>
          <ul className="br-list">
            {parts.map(({ part, quantity, variant, remarks }) => {
              const shot = variantShot(product, variant);
              return (
                <li key={part.id} className={variant ? 'br-named-part' : undefined}>
                  {variant && (
                    <CatalogImage
                      className="br-variant-image"
                      src={shot && getVariantImageUrl(shot.path, shot.crop)}
                      alt={`${part.nameEn}, ${variant.color}`}
                    />
                  )}
                  <span>
                    <span className="br-slot">{SLOT_LABELS[part.slot]}</span> {part.nameEn} ×{' '}
                    {quantity}
                    {variant && <span className="br-variant-color"> · {variant.color}</span>}
                    {remarks && <span className="br-remarks"> · {remarks}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {hasRandomContents(product) && assortments.length > 0 && (
        <section aria-labelledby="br-sets-title">
          <h3 id="br-sets-title" className="br-section-title">
            Sets
          </h3>
          <p className="br-unknown">Each pack holds one of these sets, at random.</p>
          <ul className="br-list br-sets" aria-label="Sets">
            {assortments.map((assortment) => (
              <li key={assortment.id} className="br-set">
                <div className="br-set-heading">
                  <span className="br-set-name">
                    Set {assortment.id} · {assortment.color}
                  </span>
                  {assortment.remarks && <span className="br-remarks">{assortment.remarks}</span>}
                </div>
                <ul className="br-list" aria-label={`Set ${assortment.id} parts`}>
                  {assortment.parts.map(({ partId, quantity, variant }) => {
                    const part = PARTS.find((p) => p.id === partId);
                    const name = part?.nameEn ?? partId;
                    const shot = variantShot(product, variant);
                    return (
                      <li key={partId} className={variant ? 'br-named-part' : undefined}>
                        {variant && (
                          <CatalogImage
                            className="br-variant-image"
                            src={shot && getVariantImageUrl(shot.path, shot.crop)}
                            alt={`${name}, ${variant.color}`}
                          />
                        )}
                        <span>
                          {part && <span className="br-slot">{SLOT_LABELS[part.slot]}</span>} {name}{' '}
                          × {quantity}
                          {variant && <span className="br-variant-color"> · {variant.color}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      )}

      <a href={product.sourceUrl} target="_blank" rel="noopener noreferrer" className="br-source">
        Official product page ↗
      </a>
      {product.manualUrl && (
        <a href={product.manualUrl} target="_blank" rel="noopener noreferrer" className="br-source">
          Instruction manual ↗
        </a>
      )}
    </article>
  );
}
