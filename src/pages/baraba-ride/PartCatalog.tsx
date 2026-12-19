import { Link } from 'react-router';
import type { Part, Product, ProductParts, Slot } from '@/lib/br/types';
import {
  findPartSources,
  findPartVariants,
  slotsWithParts,
  variantShot,
  variantSourceKey,
} from '@/lib/br/catalog';
import { SLOT_HEADINGS, SLOT_LABELS } from '@/lib/br/labels';
import { brRoutes } from '@/lib/br/routes';
import { getVariantImageUrl } from '@/lib/imagekit';
import { CatalogImage } from './CatalogImage';

interface PartCatalogProps {
  parts: Part[];
  products: Product[];
  productParts: ProductParts[];
  /** The slot whose parts are shown. */
  slot: Slot;
}

/** The parts of one slot, under a sub-navigation offering every slot that has parts. */
export function PartCatalog({ parts, products, productParts, slot }: PartCatalogProps) {
  const slotParts = parts.filter((p) => p.slot === slot);

  return (
    <section aria-label="Parts">
      <nav className="br-tabs" aria-label="Part slots">
        {slotsWithParts(parts).map((tab) => (
          <Link
            key={tab}
            to={brRoutes.partSlot(tab)}
            aria-current={tab === slot ? 'page' : undefined}
          >
            {SLOT_HEADINGS[tab]}
          </Link>
        ))}
      </nav>
      <section className="br-slot-group" aria-labelledby={`br-slot-${slot}`}>
        <h2 id={`br-slot-${slot}`} className="br-slot-heading">
          {SLOT_HEADINGS[slot]}
        </h2>
        <ul className="br-part-grid">
          {slotParts.map((part) => {
            const sources = findPartSources(part.id, products, productParts);
            const variants = findPartVariants(part.id, products, productParts).map(
              ({ product, variant, assortment }) => {
                const shot = variantShot(product, variant);
                return {
                  product,
                  variant,
                  // `BR-14/3` for a booster pack set, else the product code.
                  source: variantSourceKey(product.code, assortment?.id),
                  src: shot && getVariantImageUrl(shot.path, shot.crop),
                };
              },
            );
            return (
              <li key={part.id} className="br-part-card">
                <CatalogImage
                  className="br-part-image"
                  src={variants[0]?.src ?? null}
                  alt={part.nameEn}
                />
                <span className="br-slot">{SLOT_LABELS[part.slot]}</span>
                <div className="br-part-heading">
                  <h3 className="br-part-name">{part.nameEn}</h3>
                  {part.subtitle && <p className="br-part-subtitle">{part.subtitle}</p>}
                  {part.nameJa !== part.nameEn && (
                    <p className="br-name-ja" lang="ja">
                      {part.nameJa}
                    </p>
                  )}
                </div>
                {variants.length > 0 && (
                  <ul className="br-variant-strip" aria-label={`${part.nameEn} variants`}>
                    {variants.map(({ product, variant, source, src }) => (
                      <li key={source}>
                        <Link to={brRoutes.product(product.code)} className="br-variant">
                          <CatalogImage
                            className="br-variant-image"
                            src={src}
                            alt={`${part.nameEn}, ${variant.color}`}
                          />
                          <span className="br-variant-color">{variant.color}</span>
                          <span className="br-code">{source}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {sources.length === 0 ? (
                  <p className="br-unknown">Source product unknown</p>
                ) : (
                  <ul className="br-list br-source-list" aria-label={`${part.nameEn} found in`}>
                    {sources.map(({ product, quantity, assortment }) => (
                      <li key={variantSourceKey(product.code, assortment?.id)}>
                        <Link to={brRoutes.product(product.code)}>
                          {product.code} {product.nameEn}
                          {assortment && ` · Set ${assortment.id}`}
                        </Link>{' '}
                        × {quantity}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </section>
  );
}
