-- Town update: two new minigames (Skate Park tricks and Lagoon Beach fishing)
-- and new everyday items for the Clothes Shop, the Board Shack and the Home Store.
-- Matches CATALOG in src/constants/items.ts and GameId in src/lib/game-store.tsx.

alter table public.game_scores drop constraint game_scores_game_check;
alter table public.game_scores
  add constraint game_scores_game_check check (game in ('catch', 'match3', 'snack-job', 'skate', 'fishing'));

insert into public.items (slug, name, category, price) values
  ('popped-polo', 'Popped-Collar Polo', 'clothing', 70),
  ('track-jacket', 'Track Jacket', 'clothing', 110),
  ('varsity-jacket', 'Varsity Jacket', 'clothing', 140),
  ('argyle-vest', 'Argyle Sweater Vest', 'clothing', 80),
  ('zip-hoodie', 'Zip Hoodie', 'clothing', 90),
  ('checker-slip-ons', 'Checker Slip-Ons', 'clothing', 70),
  ('flame-tee', 'Flame Tee', 'clothing', 60),
  ('skate-cap', 'Backwards Skate Cap', 'clothing', 45),
  ('flip-phone', 'Flip Phone', 'furniture', 60),
  ('cd-tower', 'CD Tower', 'furniture', 80),
  ('butterfly-chair', 'Butterfly Chair', 'furniture', 120),
  ('mood-light', 'Mood Light Orb', 'furniture', 90);
