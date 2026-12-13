import { useState } from 'react';
import type { BrInventory } from '@/hooks/useBrInventory';
import type { Build } from '@/lib/br/build-types';
import { countInBuilds } from '@/lib/br/builds';
import {
  countInUse,
  groupInstancesByItem,
  type ItemGroup,
  type ItemSection,
  type StatusCounts,
} from '@/lib/br/inventory';
import type { Instance } from '@/lib/br/inventory-types';
import { ACCESSORY_KIND_HEADINGS, SLOT_HEADINGS } from '@/lib/br/labels';
import { ACCESSORY_KINDS, SLOTS, type AccessoryKind, type Slot } from '@/lib/br/types';
import { InstanceList, type InstanceListActions } from './InstanceList';
import { RecordPurchaseDialog } from './RecordPurchaseDialog';
import { AddItemsDialog } from './AddItemsDialog';

interface InventoryItemsProps {
  inventory: BrInventory;
  /** The build holding each claimed instance. */
  claims?: Map<string, Build>;
}

function sectionHeading(key: ItemSection['key']): string {
  if ((SLOTS as string[]).includes(key)) return SLOT_HEADINGS[key as Slot];
  if ((ACCESSORY_KINDS as string[]).includes(key)) {
    return ACCESSORY_KIND_HEADINGS[key as AccessoryKind];
  }
  return 'Unknown items';
}

function groupName(group: ItemGroup): string {
  if (!group.item) return group.itemId;
  return group.item.kind === 'part' ? group.item.part.nameEn : group.item.accessory.nameEn;
}

function groupNameJa(group: ItemGroup): string | null {
  if (!group.item) return null;
  const nameJa = group.item.kind === 'part' ? group.item.part.nameJa : group.item.accessory.nameJa;
  return nameJa !== groupName(group) ? nameJa : null;
}

/** A part's subtitle, e.g. what a tire code's letters stand for. Accessories have none. */
function groupSubtitle(group: ItemGroup): string | null {
  return group.item?.kind === 'part' ? (group.item.part.subtitle ?? null) : null;
}

/** Row label for instances whose source records no variant. */
const NO_VARIANT = 'Colour not recorded';

interface ItemCountsProps {
  instances: Instance[];
  counts: StatusCounts;
  claims?: Map<string, Build>;
}

/**
 * Active, in-builds or in-use and free (when any are held or marked), and
 * retired (when non-zero) counts. A part is in use only through builds and
 * anything else only through its mark, so at most one pair is shown.
 */
function ItemCounts({ instances, counts, claims }: ItemCountsProps) {
  const inBuilds = claims ? countInBuilds(instances, claims) : 0;
  const inUse = countInUse(instances);
  return (
    <span className="br-item-counts">
      <span className="br-count-active">{counts.active} active</span>
      {inBuilds > 0 && (
        <>
          <span className="br-count-in-builds">{inBuilds} in builds</span>
          <span className="br-count-free">{counts.active - inBuilds} free</span>
        </>
      )}
      {inUse > 0 && (
        <>
          <span className="br-count-in-use">{inUse} in use</span>
          <span className="br-count-free">{counts.active - inUse} free</span>
        </>
      )}
      {counts.retired > 0 && <span className="br-count-retired">{counts.retired} retired</span>}
    </span>
  );
}

type Dialog = 'purchase' | 'add' | null;

/** Items view: every catalogued item the user owns, grouped, with its instances. */
export function InventoryItems({ inventory, claims }: InventoryItemsProps) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const { purchases, instances, loading, error, actions } = inventory;
  const sections = groupInstancesByItem(instances);

  const listActions: InstanceListActions = {
    onRetire: (id, note) => actions.setInstanceStatus(id, 'retired', note || undefined),
    onReactivate: (id) => actions.setInstanceStatus(id, 'active'),
    onDelete: (id) => actions.deleteInstance(id),
    onSetInUse: (id, inUse) => actions.setInstanceInUse(id, inUse),
  };

  return (
    <section aria-labelledby="br-inventory-items-title">
      <div className="br-toolbar">
        <h2 id="br-inventory-items-title">Items</h2>
        <div className="br-toolbar-actions">
          <button type="button" onClick={() => setDialog('purchase')}>
            Record purchase
          </button>
          <button type="button" onClick={() => setDialog('add')}>
            Add items
          </button>
        </div>
      </div>

      {error && (
        <p className="br-error" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="br-loading">Loading inventory...</p>}

      {!loading && !error && sections.length === 0 && (
        <p className="br-empty">
          Your inventory is empty. Record a purchase or add items to get started.
        </p>
      )}

      {sections.map((section) => (
        <section
          key={section.key}
          className="br-slot-group"
          aria-labelledby={`br-inventory-${section.key}`}
        >
          <h3 id={`br-inventory-${section.key}`} className="br-slot-heading">
            {sectionHeading(section.key)}
          </h3>
          <ul className="br-list br-item-groups">
            {section.groups.map((group) => {
              const name = groupName(group);
              const nameJa = groupNameJa(group);
              const subtitle = groupSubtitle(group);
              const split = group.variants.length > 1;
              const onlyLabel = split ? null : group.variants[0].label;
              return (
                <li key={group.itemId}>
                  <details className="br-item-group">
                    <summary>
                      <span className="br-item-name">{name}</span>
                      {nameJa && (
                        <span className="br-name-ja" lang="ja">
                          {nameJa}
                        </span>
                      )}
                      {subtitle && <span className="br-part-subtitle">{subtitle}</span>}
                      {onlyLabel && <span className="br-variant-color">{onlyLabel}</span>}
                      <ItemCounts
                        instances={group.instances}
                        counts={group.counts}
                        claims={claims}
                      />
                    </summary>
                    {split ? (
                      <ul className="br-list br-variant-groups" aria-label={`${name} variants`}>
                        {group.variants.map((bucket) => {
                          const label = bucket.label ?? NO_VARIANT;
                          return (
                            <li key={label}>
                              <details className="br-variant-group">
                                <summary>
                                  <span className="br-variant-name">{label}</span>
                                  <ItemCounts
                                    instances={bucket.instances}
                                    counts={bucket.counts}
                                    claims={claims}
                                  />
                                </summary>
                                <InstanceList
                                  instances={bucket.instances}
                                  purchases={purchases}
                                  actions={listActions}
                                  claims={claims}
                                  label={`${name}, ${label}, instances`}
                                />
                              </details>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <InstanceList
                        instances={group.instances}
                        purchases={purchases}
                        actions={listActions}
                        claims={claims}
                        label={`${name} instances`}
                      />
                    )}
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <RecordPurchaseDialog
        open={dialog === 'purchase'}
        onClose={() => setDialog(null)}
        onSubmit={actions.recordPurchase}
      />
      <AddItemsDialog
        open={dialog === 'add'}
        onClose={() => setDialog(null)}
        onSubmit={actions.addInstances}
      />
    </section>
  );
}
