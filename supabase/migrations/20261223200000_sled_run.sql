-- Town update: the Sled Run minigame on the Mountain Top.
-- Matches GameId in src/lib/game-store.tsx.

alter table public.game_scores drop constraint game_scores_game_check;
alter table public.game_scores
  add constraint game_scores_game_check check (game in ('catch', 'match3', 'snack-job', 'skate', 'fishing', 'sled'));
