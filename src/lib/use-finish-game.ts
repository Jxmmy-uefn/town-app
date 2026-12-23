import { useCallback, useState } from 'react';

import { useGame, type GameId } from '@/lib/game-store';
import { useSocial } from '@/lib/social';
import { useTownLife } from '@/lib/town-life';

/** Sends a finished game's score once and tracks the coins it paid out. */
export function useFinishGame(game: GameId) {
  const { submitScore, bestScores } = useGame();
  const { record } = useTownLife();
  const { backend, refresh } = useSocial();
  const [payout, setPayout] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bestBefore, setBestBefore] = useState(bestScores[game] ?? 0);

  const finish = useCallback(
    (score: number) => {
      setBestBefore(bestScores[game] ?? 0);
      record('play');
      record(`play:${game}`);
      submitScore(game, score)
        .then(setPayout)
        .catch(() => setError("Couldn't save your score. Check your connection."));
      // Counts toward any Score Race you're in with a friend.
      backend
        .postRaceScore(game, score)
        .then(refresh)
        .catch(() => {});
    },
    [backend, bestScores, game, record, refresh, submitScore],
  );

  const reset = useCallback(() => {
    setPayout(null);
    setError(null);
  }, []);

  return { finish, reset, payout, error, bestBefore };
}
