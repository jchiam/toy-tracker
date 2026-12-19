import { useState } from 'react';
import type { Product } from '@/lib/br/types';
import { PRODUCTS, hasRandomContents, purchasableProducts } from '@/lib/br/catalog';
import { todayIso } from '@/lib/br/labels';
import { MAX_PACKS } from '@/lib/br/inventory-types';
import type { RecordPurchaseInput } from '@/services/br/inventory';

interface RecordPurchaseDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: RecordPurchaseInput) => Promise<void>;
  products?: Product[];
}

/**
 * Records a purchase of one mapped product, or of a number of sealed packs of
 * a booster pack. Rendered only while open.
 */
export function RecordPurchaseDialog({
  open,
  onClose,
  onSubmit,
  products = PRODUCTS,
}: RecordPurchaseDialogProps) {
  const options = purchasableProducts(products);
  const [productCode, setProductCode] = useState(options[0]?.code ?? '');
  const [acquiredAt, setAcquiredAt] = useState(todayIso());
  const [note, setNote] = useState('');
  const [packs, setPacks] = useState('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const chosen = options.find((p) => p.code === productCode);
  const soldInPacks = chosen !== undefined && hasRandomContents(chosen);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!productCode) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        productCode,
        acquiredAt,
        note: note.trim(),
        ...(soldInPacks && { packs: Number(packs) }),
      });
      setNote('');
      setPacks('1');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="br-dialog-backdrop">
      <dialog open className="br-dialog" aria-labelledby="br-record-purchase-title">
        <form onSubmit={submit}>
          <h3 id="br-record-purchase-title">Record a purchase</h3>
          <label>
            Product
            <select
              value={productCode}
              onChange={(event) => setProductCode(event.target.value)}
              required
            >
              {options.map((product) => (
                <option key={product.code} value={product.code}>
                  {product.code} {product.nameEn}
                </option>
              ))}
            </select>
          </label>
          {soldInPacks && (
            <div className="br-field">
              <label>
                Packs
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_PACKS}
                  step={1}
                  value={packs}
                  onChange={(event) => setPacks(event.target.value)}
                  required
                  aria-describedby="br-record-purchase-packs-hint"
                />
              </label>
              <p id="br-record-purchase-packs-hint" className="br-field-hint">
                Each pack holds one random set. Packs start sealed; open them from the purchase.
              </p>
            </div>
          )}
          <label>
            Acquired on
            <input
              type="date"
              value={acquiredAt}
              onChange={(event) => setAcquiredAt(event.target.value)}
              required
            />
          </label>
          <label>
            Note (optional)
            <input type="text" value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          {error && (
            <p className="br-form-error" role="alert">
              {error}
            </p>
          )}
          <div className="br-dialog-actions">
            <button type="button" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" disabled={busy || !productCode}>
              Record purchase
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
