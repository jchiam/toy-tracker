# Design

## Context

An instance is "in use" today only when a built build holds it, through `br_build_parts.instance_id`. The Items view counts held instances with `countInBuilds` and shows "N in builds · M free". `InstanceList` names the holding build ("In use by Red Dash") and disables retire and delete on a held instance. Builds accept only the four part slots, enforced by `br_build_parts_slot_check`, so accessories can never be held. `br_instances` carries `status` (active or retired), a reserved `condition` and a `note`. It has no other state.

## Goals / Non-Goals

**Goals:**

- One place decides which items take the in-use mark, so a future non-part kind needs no code change.
- The database keeps the mark consistent with status and with the parts/builds split, the same way it already guards build claims.

**Non-Goals:**

- Recording where, why or since when an item is in use.
- Linking an accessory to a build, or a build to a play setup.
- Marking parts directly. Builds remain the only way a part is in use.
- Bulk marking several instances at once.

## Decisions

### A boolean column on `br_instances`

`in_use BOOLEAN NOT NULL DEFAULT false`, added by a new migration. Existing rows become "not in use" with no backfill.

- Alternative: a nullable `in_use_since` timestamp. Rejected because the user asked for a plain yes/no, and the date would be data nobody reads.
- Alternative: a separate `br_usages` table, mirroring `br_build_parts`. Rejected because one instance has at most one mark and nothing else hangs off it, so a table adds a join and RLS policies for no gain.

### Two check constraints carry the rules

- `br_instances_in_use_active_check`: `status = 'active' OR NOT in_use`. A retired instance can never be marked.
- `br_instances_in_use_not_part_check`: `NOT in_use OR split_part(item_id, ':', 1) NOT IN ('cowl', 'bumper', 'tire', 'chassis')`.

The part check names the four slots, not the accessory kinds. The slots are fixed, while accessory kinds grow, so a new accessory kind passes without a migration. This is the same prefix technique as `br_build_parts_slot_check`. Ids are frozen, and the accessory catalog already forbids a kind that collides with a slot, so the prefix is a reliable test. Checks, not triggers, because both rules depend only on the row itself.

### Retire clears the mark in the same update

`setInstanceStatus(id, 'retired')` adds `in_use: false` to its patch. Reactivating does not touch the column, and it is already false. Because of the active check, a retire that forgot the mark would fail loudly rather than leave a retired instance marked.

- Alternative: a trigger that clears the mark on retire. Rejected because it hides a write the service can state plainly. The check constraint already makes a forgotten clear visible.

Deleting needs nothing: the mark puts no foreign key or trigger in the way.

### One rule function in `src/lib/br/`

`takesInUseMark(item: CatalogItem | null): boolean` returns `item?.kind === 'accessory'`, i.e. any catalogued item that is not a part. An unknown id (`null`) takes no mark, since the app cannot tell what it is. The UI asks only this function. It never compares kinds itself.

`countInUse(instances)` sits beside `countByStatus` in `inventory.ts` and counts active instances with `inUse` set.

### UI reuses the in-builds pattern

- `ItemCounts` shows "N in use · M free" from `countInUse`, in the same slot and style as "in builds". An item is either a part or not, so the two pairs never appear together.
- `InstanceList` gains `onSetInUse(id, inUse)` in `InstanceListActions`. On an active instance for which `takesInUseMark` holds, it shows a "Mark in use" or "Mark free" button beside Retire, and an "In use" badge on a marked instance. The badge reuses the `br-instance-build` slot styling so a marked accessory reads like a held part. Unlike Retire and Delete, the mark action needs no confirmation, because it is reversible in one click.
- The hook gains `setInstanceInUse(id, inUse)`, which refetches like every other action. The Items and Purchases views both wire it, since both render `InstanceList` with actions.

## Risks / Trade-offs

- [A new part slot is added later] → The part check names the slots literally and would let the new slot's instances be marked. Adding a slot already means a builds migration (positions and slot check), and the task list for such a change would update this constraint in the same migration.
- [Two words for "in use"] → Parts show "In use by Red Dash" and accessories show "In use". This is consistent in meaning. The counts differ ("in builds" vs "in use") on purpose, so a part's count still says where it is used.
- [The check constraints are not reachable from unit tests] → Add numbered steps to the migration's header checklist, which is run by hand against the dev project, as with the builds migration.

## Migration Plan

1. Push the migration (`npm run db:push`). It is additive: existing reads ignore the new column until the app selects it.
2. Run the header checklist by hand against the dev project.
3. Deploy the app.

Rollback: revert the app, then drop the column with its constraints. No data is lost except the marks themselves.
