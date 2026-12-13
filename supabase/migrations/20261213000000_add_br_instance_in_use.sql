-- Baraba Ride in-use mark: a yes/no on an instance of any item that is not a
-- part (every accessory kind, now and later). Parts are in use only through
-- builds. The mark is allowed only on an active instance, so retiring must
-- clear it in the same update; deleting is never blocked by it.
--
-- The part check names the four fixed part slots rather than the accessory
-- kinds, so a new accessory kind needs no migration. Accessory kinds never
-- collide with part slots, and item ids are frozen. A new part slot, which
-- would come with its own builds migration, must be added here too.
--
-- Manual checklist, run against the dev project after pushing. Expected
-- outcome follows each arrow.
--   1. Set in_use true on an active charger instance            -> succeeds
--   2. Set in_use true on a retired charger instance            -> check violation
--   3. Set in_use true on a part instance (e.g. tire:rw32)      -> check violation
--   4. Set status 'retired' on a marked instance, in_use kept   -> check violation
--   5. Set status 'retired' and in_use false in one update      -> succeeds
--   6. Delete a marked instance                                 -> succeeds

ALTER TABLE br_instances
  ADD COLUMN in_use BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE br_instances
  ADD CONSTRAINT br_instances_in_use_active_check
    CHECK (status = 'active' OR NOT in_use);

ALTER TABLE br_instances
  ADD CONSTRAINT br_instances_in_use_not_part_check
    CHECK (NOT in_use OR split_part(item_id, ':', 1) NOT IN ('cowl', 'bumper', 'tire', 'chassis'));
