# Design

## Context

- **Contents model:** every mapping in `product-parts.json` lists fixed contents. An instance's colour is looked up from its item and its source product (`itemVariantLabel`), and validation allows one line per item per product.
- **Purchases:** a purchase is one box, and recording it expands the mapping into `br_instances` rows with `variant_product_code` set to the product code. BR-14 has no mapping, so it is not offered for purchase.
- **The BR-14 sets:** shot 3, the lineup panel, lists the six sets. Shot 1 shows them on a white background in the same order:

| Set | Colour                    | Tires            |
| --- | ------------------------- | ---------------- |
| 1   | Purple (rare, per shot 4) | P32 ×2, P36 ×2   |
| 2   | Blue                      | LW32 ×2, RW32 ×2 |
| 3   | Green                     | H36 ×4           |
| 4   | Red                       | C36 ×4           |
| 5   | Yellow                    | LW32 ×2, RW32 ×2 |
| 6   | Pink                      | H36 ×4           |

P32 and P36 are new moulds, subtitled "Plate" provisionally (see the proposal); the other tires already exist. LW32 and RW32 each appear in two sets in different colours, and so does H36. A product-level colour lookup cannot tell those sets apart.

- **Build matching:** builds compare `variant_product_code` as an opaque string, in `matchesPart` and in `br_mark_built`. The claim trigger `br_build_parts_check_claim` checks only status, ownership and `item_id`, never the source.

## Goals / Non-Goals

**Goals:**

- Each instance from a pack carries the colour of the set it came from, everywhere the app shows a variant.
- A carton can be recorded before opening, and each pack opened one at a time.
- No change to the builds schema, the builds RPCs or the claim trigger.

**Non-Goals:**

- Changing a purchase's pack count after recording. To fix a wrong count, delete the purchase and record it again.
- Tracking stickers, or recording which pack position in a carton held which set.
- Odds or rarity beyond the remarks text.
- Any booster pack other than BR-14 now. The model covers future packs, and the release check now reports them.

## Decisions

### 1. Sets are a list on the mapping entry

A booster pack's `ProductParts` entry keeps `parts: []` and adds `assortments: ProductAssortment[]`. Each `{ id, color, remarks?, parts }` holds ordinary `ProductPartQuantity` lines with variants and crops. Code says "assortment" to avoid a clash with the product type `set`. The UI says "set", as the box does (`6種`).

- Set ids are digit strings (`"1"`…`"6"`) in the order of the official lineup. They are frozen once shipped, because stored instances name them.
- **Alternatives rejected:**
  - Six pseudo-products (`BR-14-1`…) in `products.json`. That file is generated, and the catalog would show six fake products.
  - A separate `assortments.json`. That would split one product's mapping across two files that must agree.

### 2. The source of a pack instance is `<product code>/<set id>`, in the existing column

An instance opened from BR-14 set 3 stores `variant_product_code = 'BR-14/3'`. This key is called the _variant source_. Two helpers in `src/lib/br/catalog.ts` own it:

- `variantSourceKey(code, setId)` builds a key.
- `resolveVariantSource(key)` returns `{ product, assortment | null }`.

Every lookup that today does `PRODUCTS.find(p => p.code === variantProductCode)` goes through `resolveVariantSource`: `itemVariantLabel`, `partDisplay.ts`, `InstanceList.tsx`, `BuildPosition.tsx` and the `AddItemsDialog` source picker. A plan wish and a claim then work unchanged: `BR-14/3` equals `BR-14/3`, and any other string differs. Product routes take a code only, so `/` never reaches a URL.

**Alternative rejected:** a new `assortment_id` column on `br_instances`. `br_mark_built` copies only `variant_product_code` onto the build part, so a claimed position would lose its colour. Keeping it would also need a matching column on `br_build_parts`, changes to both RPCs, and changes to `matchesPart`. The column name `variant_product_code` becomes slightly inexact, and that is documented, not renamed.

### 3. Sealed packs: a count on the purchase, and one row per opening

The migration makes three schema changes:

- `br_purchases.quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1)`. It is 1 for every non-pack purchase.
- A new table `br_pack_openings`, with these columns:
  - `id`
  - `profile_id`, with RLS as on the other tables
  - `purchase_id`, a foreign key with `ON DELETE CASCADE`
  - `variant_source`, for example `BR-14/3`
  - `opened_at DATE`, defaulting to today
  - `created_at`
- `br_instances.opening_id UUID REFERENCES br_pack_openings(id) ON DELETE CASCADE`.

The sealed count is `quantity − count(openings)`.

**Alternatives rejected:**

- Deriving opened packs from instance counts. Retiring or deleting a tire would silently reseal a pack.
- Pre-creating one row per pack. It writes N rows up front for no extra information, and a carton's pack positions are not tracked.

### 4. Opening is one RPC; undoing is one row delete

`br_open_pack(p_purchase_id UUID, p_set_id TEXT, p_item_ids TEXT[]) RETURNS UUID` works in four steps:

1. Locks the purchase `FOR UPDATE`. RLS hides other users' purchases, so they read as missing.
2. Raises when no pack is sealed.
3. Inserts the opening with `variant_source = product_code || '/' || p_set_id`.
4. Inserts one instance per element of `p_item_ids`, with the same source and both `purchase_id` and `opening_id` set.

The client expands the chosen set's mapping into `p_item_ids`, because the database does not know the catalog. That gives the same trust level as `recordPurchase`'s direct inserts: a user can only write their own rows. The function follows the `br_mark_built` conventions: `plpgsql`, `SET search_path = public`, invoker rights, revoked from `PUBLIC, anon` and granted to `authenticated`. The migration header carries a manual checklist, like the builds migration.

Undo deletes the opening row. Its instances cascade. If a built build claims one of them, the deferred build-parts foreign key makes the transaction fail at commit. The UI checks first and names the builds, as purchase delete already does. One row delete needs no RPC, which matches the convention that single-row writes go direct.

**Alternative rejected:** opening from the client with a compensating delete, as `recordPurchase` does. Two concurrent openings could pass the sealed check together and exceed the pack count. The row lock prevents that.

### 5. Booster packs stay not part-bearing; they get their own validation branch

`isPartBearing` is unchanged, so BR-14 never enters the per-entry slot-count check or `typeShape`. `src/lib/br/contents.ts` gains `hasRandomContents(product)`, which is true for `booster-pack`. In validation:

- A random-contents product must have `assortments` and empty `parts` and `accessories`.
- Each set is checked like a fixed mapping: per-slot counts against the printed `contents`, one line per item, and the variant image rules.
- A product without random contents must have no `assortments`.

`pendingMappings` and the `unmapped` report include booster packs with no entry. `draftSkeleton` marks a pack's skeleton `perAssortment: true`, and the release-check output prints that the lines describe one set.

`purchasableProducts` stays "has a mapping entry". BR-14 qualifies once mapped.

### 6. Variant crops come from shot 1

Shot 1 has a white background, which `e-bgremove` handles best, and it shows every set. The crops:

- Set 1 has one crop for P32 (the smaller top pair) and one for P36 (the larger bottom pair).
- Sets 2 to 6 have one crop each. In sets 2 and 5, LW32 and RW32 share the crop, as BR-01's do.

That is 7 metered transforms. Crops are in 1200px shot pixels (`shotSize: 1200`), and existing validation checks them.

### 7. UI

- **Record purchase:** the dialog shows a _Packs_ number field (whole number, 1 to 100) when the chosen product is a booster pack. `recordPurchase` takes an explicit pack path: it inserts the purchase with `quantity` and writes no instances. It never relies on an empty expansion.
- **Purchases view:** a booster pack purchase shows `N packs · S sealed · O opened`. _Open a pack_ is offered while S > 0. It opens a dialog listing the product's sets as radio choices: colour, set id, tire summary and the set's crop image. When expanded, the purchase lists its openings with their set and an _Undo_ action behind a confirmation.
- **Product detail:** a booster pack shows its sets in place of the parts list.
- **Part catalog:** sources and variants gain set-level rows, from `findPartSources` and `findPartVariants` returning an optional `assortment`.
- **Plan picker:** offers set-level variants with their key.

## Risks / Trade-offs

- **[A set id is renumbered after shipping, and stored sources go stale]** → Set ids are documented as frozen. Validation rejects duplicate ids. The lineup order on shot 3 is the fixed reference.
- **[Code compares `variantProductCode` to a product code directly]** → Every lookup goes through `resolveVariantSource`. A grep task confirms no direct `PRODUCTS.find(... variantProductCode)` remains.
- **[A user records the wrong pack count]** → It cannot be edited. Delete the purchase and record it again, which is allowed while no opened tire is in a built build.
- **[The client sends item ids that do not match the set]** → It can only corrupt the caller's own data, and the UI always derives the ids from the catalog. This is the same exposure as `recordPurchase` today.
- **[The RLS, cascade and lock behaviour cannot be reached by unit tests]** → It is covered by the manual checklist in the migration header, run in a throwaway `postgres:16` container before the push and against the project after it.

## Migration Plan

1. Push the migration with `npm run db:push`, then run its checklist against the dev project.
2. Deploy the app. Before then, the deployed app never reads the new columns or table, and the default `quantity = 1` keeps existing purchases correct.
3. **Rollback:** deploy the previous app, then drop `br_instances.opening_id`, `br_pack_openings`, both functions and `br_purchases.quantity`, in that order. Pack instances already recorded keep their `BR-14/<n>` source, which the old app shows as an unknown source label.
