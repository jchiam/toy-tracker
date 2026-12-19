-- Baraba Ride booster packs: a purchase of a blind booster pack (BR-14) records
-- how many packs were bought, and each pack starts sealed. Opening one records
-- which of the product's sets it held and creates that set's items as
-- instances, in one transaction. Undoing an opening is deleting its row: its
-- instances cascade away, and the deferred br_build_parts foreign key makes the
-- delete fail at commit while a build holds one of them.
--
-- An opened instance's variant_product_code is the set's variant source,
-- `<product code>/<set id>` (e.g. `BR-14/3`), so its colour is the set's own.
-- Builds compare that column as a whole string and the claim trigger checks
-- only item_id, so no builds table, trigger or RPC changes.
--
-- Manual checklist, run after applying. "A" owns the rows; "B" is a second
-- signed-in user. Expected outcome follows each arrow.
--   1. As A, record a purchase with quantity 3                  -> one row, no instances
--   2. br_open_pack on it with set '3' and four tire ids         -> returns an opening id;
--      four instances with variant_product_code '<code>/3', purchase_id and opening_id set
--   3. br_open_pack until three openings exist, then once more   -> "has no sealed pack left",
--      still three openings
--   4. br_open_pack with set 'x' or an empty item list           -> raises; nothing written
--   5. As B, br_open_pack on A's purchase                        -> "is not available"
--   6. As B, select A's br_pack_openings                         -> no rows
--   7. As B, insert an opening against A's purchase              -> RLS violation
--   8. As A, delete an opening                                   -> opening and its four
--      instances gone; the purchase has one more pack sealed
--   9. Claim one opened instance in a build, delete its opening -> foreign key violation,
--      opening and instances still present
--  10. Delete a purchase with openings, none claimed             -> purchase, openings and
--      instances all gone
--  11. Two sessions open the last sealed pack at once            -> one succeeds, the other
--      waits on the purchase lock, then raises "has no sealed pack left"
--  12. Insert a purchase with quantity 0                         -> check violation

ALTER TABLE br_purchases
  ADD COLUMN quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1);

CREATE TABLE br_pack_openings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  purchase_id UUID NOT NULL REFERENCES br_purchases(id) ON DELETE CASCADE,
  variant_source TEXT NOT NULL CHECK (variant_source ~ '^[^/]+/[0-9]+$'),
  opened_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX br_pack_openings_profile_id_idx ON br_pack_openings (profile_id);
CREATE INDEX br_pack_openings_purchase_id_idx ON br_pack_openings (purchase_id);

ALTER TABLE br_instances
  ADD COLUMN opening_id UUID REFERENCES br_pack_openings(id) ON DELETE CASCADE;

CREATE INDEX br_instances_opening_id_idx ON br_instances (opening_id);

ALTER TABLE br_pack_openings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own pack openings"
  ON br_pack_openings FOR SELECT
  USING (profile_id = auth.uid()::text);

-- The purchase must be the caller's own too: a foreign key check ignores RLS.
CREATE POLICY "Users can insert own pack openings"
  ON br_pack_openings FOR INSERT
  WITH CHECK (
    profile_id = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM br_purchases p
      WHERE p.id = purchase_id AND p.profile_id = auth.uid()::text
    )
  );

CREATE POLICY "Users can delete own pack openings"
  ON br_pack_openings FOR DELETE
  USING (profile_id = auth.uid()::text);

-- Opens one sealed pack of a purchase as set p_set_id. p_item_ids holds one
-- item id per unit of the set (the client expands the catalog mapping, which
-- the database does not know). The purchase row is locked first, so two
-- concurrent openings cannot both take the last sealed pack.
CREATE FUNCTION br_open_pack(p_purchase_id UUID, p_set_id TEXT, p_item_ids TEXT[])
  RETURNS UUID
  LANGUAGE plpgsql
  SET search_path = public
AS $$
DECLARE
  v_purchase br_purchases%ROWTYPE;
  v_opened INTEGER;
  v_source TEXT;
  v_opening_id UUID;
BEGIN
  SELECT * INTO v_purchase FROM br_purchases WHERE id = p_purchase_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'purchase % is not available', p_purchase_id;
  END IF;

  IF p_set_id IS NULL OR p_set_id !~ '^[0-9]+$' THEN
    RAISE EXCEPTION 'set id % is not valid', p_set_id;
  END IF;
  IF coalesce(cardinality(p_item_ids), 0) = 0 THEN
    RAISE EXCEPTION 'an opened pack must hold at least one item';
  END IF;

  SELECT count(*) INTO v_opened FROM br_pack_openings WHERE purchase_id = p_purchase_id;
  IF v_opened >= v_purchase.quantity THEN
    RAISE EXCEPTION 'purchase % has no sealed pack left', p_purchase_id;
  END IF;

  v_source := v_purchase.product_code || '/' || p_set_id;

  INSERT INTO br_pack_openings (profile_id, purchase_id, variant_source)
    VALUES (v_purchase.profile_id, p_purchase_id, v_source)
    RETURNING id INTO v_opening_id;

  INSERT INTO br_instances (profile_id, item_id, variant_product_code, purchase_id, opening_id)
    SELECT v_purchase.profile_id, item, v_source, p_purchase_id, v_opening_id
    FROM unnest(p_item_ids) AS item;

  RETURN v_opening_id;
END;
$$;

-- Signed-in users only. Supabase grants new public functions to anon by
-- default, so that grant is revoked by name as well.
REVOKE ALL ON FUNCTION br_open_pack(UUID, TEXT, TEXT[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION br_open_pack(UUID, TEXT, TEXT[]) TO authenticated;
