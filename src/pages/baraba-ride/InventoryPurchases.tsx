import { useState } from 'react';
import type { BrInventory } from '@/hooks/useBrInventory';
import type { Build } from '@/lib/br/build-types';
import { openingHolders, packCounts, purchaseOpenings, sortPurchases } from '@/lib/br/inventory';
import type { Purchase } from '@/lib/br/inventory-types';
import {
  PRODUCTS,
  hasRandomContents,
  parseVariantSourceKey,
  productAssortments,
  resolveVariantSource,
} from '@/lib/br/catalog';
import { formatDate } from '@/lib/br/labels';
import { InstanceList, type InstanceListActions } from './InstanceList';
import { OpenPackDialog } from './OpenPackDialog';
import { RecordPurchaseDialog } from './RecordPurchaseDialog';

interface InventoryPurchasesProps {
  inventory: BrInventory;
  /** The build holding each claimed instance. */
  claims?: Map<string, Build>;
}

function productName(code: string): string {
  return PRODUCTS.find((p) => p.code === code)?.nameEn ?? code;
}

function isPackPurchase(purchase: Purchase): boolean {
  const product = PRODUCTS.find((p) => p.code === purchase.productCode);
  return product !== undefined && hasRandomContents(product);
}

/** How an opening reads: `Set 3 · Green`, or the raw source when the catalog lacks the set. */
function openingLabel(variantSource: string): string {
  const resolved = resolveVariantSource(variantSource);
  if (resolved?.assortment) return `Set ${resolved.assortment.id} · ${resolved.assortment.color}`;
  const { assortmentId } = parseVariantSourceKey(variantSource);
  return assortmentId ? `Set ${assortmentId}` : variantSource;
}

/** Purchases view: every recorded purchase with the instances it produced. */
export function InventoryPurchases({ inventory, claims }: InventoryPurchasesProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [opening, setOpening] = useState<Purchase | null>(null);
  const [undoing, setUndoing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { purchases, instances, openings, loading, error, actions } = inventory;
  const sorted = sortPurchases(purchases);

  const listActions: InstanceListActions = {
    onRetire: (id, note) => actions.setInstanceStatus(id, 'retired', note || undefined),
    onReactivate: (id) => actions.setInstanceStatus(id, 'active'),
    onDelete: (id) => actions.deleteInstance(id),
    onSetInUse: (id, inUse) => actions.setInstanceInUse(id, inUse),
  };

  const confirmDelete = async (purchaseId: string) => {
    setBusy(true);
    try {
      await actions.deletePurchase(purchaseId);
      setConfirming(null);
    } catch {
      // The hook records the message; the confirmation stays open for a retry.
    } finally {
      setBusy(false);
    }
  };

  const confirmUndo = async (openingId: string) => {
    setBusy(true);
    try {
      await actions.undoPackOpening(openingId);
      setUndoing(null);
    } catch {
      // The hook records the message; the confirmation stays open for a retry.
    } finally {
      setBusy(false);
    }
  };

  const openingProduct = opening && PRODUCTS.find((p) => p.code === opening.productCode);

  return (
    <section aria-labelledby="br-inventory-purchases-title">
      <div className="br-toolbar">
        <h2 id="br-inventory-purchases-title">Purchases</h2>
        <div className="br-toolbar-actions">
          <button type="button" onClick={() => setDialogOpen(true)}>
            Record purchase
          </button>
        </div>
      </div>

      {error && (
        <p className="br-error" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="br-loading">Loading inventory...</p>}

      {!loading && !error && sorted.length === 0 && (
        <p className="br-empty">No purchases recorded yet.</p>
      )}

      {sorted.length > 0 && (
        <ul className="br-list br-item-groups" aria-label="Purchases">
          {sorted.map((purchase) => {
            const linked = instances.filter((i) => i.purchaseId === purchase.id);
            const name = productName(purchase.productCode);
            // Builds holding any of this purchase's items; while there are any it cannot be deleted.
            const holders = [...new Set(linked.flatMap((i) => claims?.get(i.id) ?? []))];
            const pack = isPackPurchase(purchase);
            const counts = packCounts(purchase, openings);
            const opened = purchaseOpenings(purchase, openings);
            return (
              <li key={purchase.id}>
                <details className="br-purchase">
                  <summary>
                    <span className="br-code">{purchase.productCode}</span>
                    <span className="br-item-name">{name}</span>
                    <span className="br-purchase-date">{formatDate(purchase.acquiredAt)}</span>
                    {purchase.note && <span className="br-purchase-note">{purchase.note}</span>}
                    {pack && (
                      <span className="br-purchase-packs">
                        {counts.packs} {counts.packs === 1 ? 'pack' : 'packs'} · {counts.sealed}{' '}
                        sealed · {counts.opened} opened
                      </span>
                    )}
                    <span className="br-purchase-count">
                      {linked.length} {linked.length === 1 ? 'item' : 'items'}
                    </span>
                  </summary>
                  <div className="br-purchase-body">
                    {pack && (
                      <section
                        className="br-purchase-actions br-purchase-packs-section"
                        aria-label={`${purchase.productCode} packs`}
                      >
                        {counts.sealed > 0 && (
                          <button
                            type="button"
                            onClick={() => setOpening(purchase)}
                            disabled={busy}
                          >
                            Open a pack
                          </button>
                        )}
                        {opened.length > 0 && (
                          <ul className="br-openings" aria-label="Opened packs">
                            {opened.map((o) => {
                              const label = openingLabel(o.variantSource);
                              const blockers = openingHolders(o, instances, claims);
                              return (
                                <li key={o.id} className="br-opening">
                                  <span>
                                    {label}
                                    <span className="br-purchase-date">
                                      {' '}
                                      · opened {formatDate(o.openedAt)}
                                    </span>
                                  </span>
                                  {undoing === o.id && blockers.length > 0 ? (
                                    <div
                                      className="br-instance-confirm"
                                      role="group"
                                      aria-label="Opening cannot be undone"
                                    >
                                      <p>
                                        This pack cannot be resealed while its items are in use by{' '}
                                        {blockers.map((b) => `“${b.name}”`).join(', ')}. Swap the
                                        items out or take the{' '}
                                        {blockers.length === 1 ? 'build' : 'builds'} apart first.
                                      </p>
                                      <button type="button" onClick={() => setUndoing(null)}>
                                        Close
                                      </button>
                                    </div>
                                  ) : undoing === o.id ? (
                                    <div
                                      className="br-instance-confirm"
                                      role="group"
                                      aria-label={`Undo opening ${label}`}
                                    >
                                      <p>
                                        Reseal this pack and remove the items it added? Use this to
                                        correct a wrongly chosen set.
                                      </p>
                                      <button
                                        type="button"
                                        className="br-danger"
                                        onClick={() => confirmUndo(o.id)}
                                        disabled={busy}
                                      >
                                        Confirm undo
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setUndoing(null)}
                                        disabled={busy}
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setUndoing(o.id)}
                                      disabled={busy}
                                      aria-label={`Undo opening ${label}`}
                                    >
                                      Undo
                                    </button>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </section>
                    )}
                    <p className="br-unknown">
                      Items reflect the mapping at the time of recording; later mapping fixes do not
                      change them.
                    </p>
                    <InstanceList
                      instances={linked}
                      purchases={purchases}
                      actions={listActions}
                      claims={claims}
                      label={`${purchase.productCode} items`}
                    />
                    <div className="br-purchase-actions">
                      {confirming === purchase.id && holders.length > 0 ? (
                        <div role="group" aria-label="Purchase cannot be deleted">
                          <p>
                            This purchase cannot be deleted while its items are in use by{' '}
                            {holders.map((b) => `“${b.name}”`).join(', ')}. Swap the items out or
                            take the {holders.length === 1 ? 'build' : 'builds'} apart first.
                          </p>
                          <button type="button" onClick={() => setConfirming(null)}>
                            Close
                          </button>
                        </div>
                      ) : confirming === purchase.id ? (
                        <div role="group" aria-label="Delete this purchase">
                          <p>
                            Delete this purchase and its {linked.length}{' '}
                            {linked.length === 1 ? 'item' : 'items'}? This cannot be undone.
                          </p>
                          <button
                            type="button"
                            className="br-danger"
                            onClick={() => confirmDelete(purchase.id)}
                            disabled={busy}
                          >
                            Confirm delete
                          </button>
                          <button type="button" onClick={() => setConfirming(null)} disabled={busy}>
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="br-danger"
                          onClick={() => setConfirming(purchase.id)}
                          disabled={busy}
                        >
                          Delete purchase
                        </button>
                      )}
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}

      {opening && openingProduct && (
        <OpenPackDialog
          product={openingProduct}
          assortments={productAssortments(openingProduct.code)}
          sealed={packCounts(opening, openings).sealed}
          onClose={() => setOpening(null)}
          onSubmit={(setId) => actions.openPack(opening, setId)}
        />
      )}

      <RecordPurchaseDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={actions.recordPurchase}
      />
    </section>
  );
}
