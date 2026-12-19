# Proposal

## Why

BR-14 Random Tire Collection Vol.1 (released 2026-12-05) is in the catalog, but it cannot be recorded as a purchase. Each blind pack holds one of six tire sets, and the mapping model only expresses fixed contents. The collection owner has a sealed carton of BR-14 packs, so purchases must be recordable before any pack is opened, and each pack's set is revealed only when it is opened.

## What Changes

- A booster pack's mapping lists its **sets** (each pack holds exactly one) instead of fixed parts. Each set has a frozen id, a colour label, its tires with a variant image, and optional remarks. BR-14 gets six sets, `1` to `6`, taken from the official lineup shot (shot 3): Purple P32 ×2 / P36 ×2 (rare), Blue LW32 ×2 / RW32 ×2, Green H36 ×4, Red C36 ×4, Yellow LW32 ×2 / RW32 ×2, Pink H36 ×4.
- Two new tire parts: `tire:p32` and `tire:p36`, each with the subtitle "Plate". Bandai does not say what the P stands for; a fan site guesses "Plate". The collection owner chose it as a provisional gloss on 2026-12-19, as B32 got "Blade". It is to be replaced if an official meaning surfaces.
- An instance from an opened pack records its source as `<product code>/<set id>` (for example `BR-14/3`), so its colour comes from the set it came from. LW32, RW32 and H36 each appear in two BR-14 sets in different colours.
- A booster pack purchase records a **number of packs**. Its packs start sealed and create no instances.
- The user **opens** a sealed pack by choosing the set they found. That creates the set's tires as instances in one atomic step. A mistaken opening can be **undone**: the pack is sealed again and its tires are removed, unless a built build holds one of them.
- Product detail shows a booster pack's sets. The part catalog shows the BR-14 sets among a part's sources and variants. A build plan can name a variant from a specific set.
- Validation checks each set against the printed contents: 4 tires per BR-14 set. Each item may appear on only one line per set. Released booster packs with no mapping are now reported, listed by the release check, and given a skeleton, so a future Vol.2 does not go unnoticed. **BREAKING** for the spec scenario "Booster pack not reported", which is reversed.
- Stickers stay untracked.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `br-inventory`: booster pack purchases record a pack count of sealed packs. Packs can be opened into a chosen set and openings can be undone. The purchases view shows sealed and opened counts.
- `br-data-pipeline`: booster pack sets are validated. Released booster packs with no mapping are reported, listed and given a skeleton.
- `br-product-catalog`: product detail shows a booster pack's sets with their tires and colours.
- `br-part-catalog`: a part's sources and variants include booster pack sets, labelled with the product code and set.
- `br-builds`: a plan position's variant may name a booster pack set as well as a product.

## Impact

- **Data:** `src/data/br/parts.json` gains 2 tires. `src/data/br/product-parts.json` gains the BR-14 entry with 6 sets.
- **Catalog code:** the types, catalog lookups, validation, pending and skeleton logic under `src/lib/br/`, and the variant-source lookups in `partDisplay.ts`, `InstanceList.tsx`, `BuildPosition.tsx` and `AddItemsDialog.tsx`.
- **Database:** one migration in `supabase/migrations/`:
  - `br_purchases.quantity`.
  - A new `br_pack_openings` table with RLS.
  - `br_instances.opening_id`.
  - One RPC, `br_open_pack`. Undoing an opening deletes its row, and the instances cascade away.
  - Builds tables and triggers are unchanged: build matching already compares the source string as a whole, and the claim trigger checks only the item.
- **UI:** the record-purchase dialog, the Purchases view (open and undo), product detail, the part catalog and the plan part picker.
- **Image CDN:** each new variant crop is a metered `e-bgremove` transform on first request. BR-14 adds 7 crops, all from shot 1: one each for P32 and P36 in set 1, and one for each of sets 2 to 6. In sets 2 and 5, LW32 and RW32 share one crop, as they already do in BR-01.
- **Docs:** the `CLAUDE.md` paragraphs that say a booster pack "cannot express" fixed contents and describe `variant_product_code`.
