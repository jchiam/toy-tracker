import { useState } from 'react';
import type { Product, ProductAssortment } from '@/lib/br/types';
import { assortmentShot, assortmentSummary } from '@/lib/br/catalog';
import { getVariantImageUrl } from '@/lib/imagekit';
import { CatalogImage } from './CatalogImage';

interface OpenPackDialogProps {
  /** The booster pack whose pack is being opened. */
  product: Product;
  /** Its sets, in id order. */
  assortments: ProductAssortment[];
  /** Packs still sealed, shown for context. */
  sealed: number;
  onClose: () => void;
  /** Opens one pack as the chosen set; a rejection keeps the dialog open with its message. */
  onSubmit: (setId: string) => Promise<void>;
}

/** Opens one sealed pack: the user picks the set they found in it. */
export function OpenPackDialog({
  product,
  assortments,
  sealed,
  onClose,
  onSubmit,
}: OpenPackDialogProps) {
  const [setId, setSetId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!setId) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(setId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="br-dialog-backdrop">
      <dialog open className="br-dialog" aria-labelledby="br-open-pack-title">
        <form onSubmit={submit}>
          <h3 id="br-open-pack-title">Open a pack of {product.code}</h3>
          <p className="br-field-hint">
            {sealed} {sealed === 1 ? 'pack' : 'packs'} sealed. Choose the set this pack held; its
            items are added to your inventory.
          </p>
          <fieldset className="br-set-choices">
            <legend>Set found in the pack</legend>
            {assortments.map((assortment) => {
              const shot = assortmentShot(product, assortment);
              return (
                <label key={assortment.id} className="br-set-choice">
                  <input
                    type="radio"
                    name="br-open-pack-set"
                    value={assortment.id}
                    checked={setId === assortment.id}
                    onChange={() => setSetId(assortment.id)}
                  />
                  <CatalogImage
                    className="br-variant-image"
                    src={shot && getVariantImageUrl(shot.path, shot.crop)}
                    alt=""
                  />
                  <span>
                    <span className="br-set-name">
                      Set {assortment.id} · {assortment.color}
                    </span>
                    <span className="br-set-summary">{assortmentSummary(assortment)}</span>
                    {assortment.remarks && <span className="br-remarks">{assortment.remarks}</span>}
                  </span>
                </label>
              );
            })}
          </fieldset>
          {error && (
            <p className="br-form-error" role="alert">
              {error}
            </p>
          )}
          <div className="br-dialog-actions">
            <button type="button" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" disabled={busy || !setId}>
              Open pack
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
