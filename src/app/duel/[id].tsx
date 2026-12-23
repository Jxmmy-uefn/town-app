import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip, ChipRow, ErrorText, Note, PlayerRow, SocialScreen } from '@/components/social-ui';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { COLS, fourAt, landingIndex, ROWS } from '@/lib/bubble-drop';
import { duelKind } from '@/lib/social-logic';
import { duelSummary } from '@/lib/duel-summary';
import { useSocial, type Duel } from '@/lib/social';

const COLORS = { '1': '#3DC6F2', '2': '#FF7EC8' } as const;

function Bubble({ piece, highlight }: { piece: string; highlight: boolean }) {
  const color = piece === '1' || piece === '2' ? COLORS[piece] : null;
  return (
    <View style={[styles.cell, color ? { backgroundColor: color } : styles.emptyCell, highlight && styles.win]}>
      {color && <View style={styles.cellShine} />}
    </View>
  );
}

function BubbleDropBoard({ duel, onDrop, busy }: { duel: Duel; onDrop: (c: number) => void; busy: boolean }) {
  const winLine = duel.status === 'done' && duel.lastMove !== null ? fourAt(duel.board, duel.lastMove) : [];
  const myTurn = duel.status === 'playing' && duel.turn === duel.me;
  return (
    <View style={styles.tube}>
      <View style={styles.tubeShine} />
      <View style={styles.columns}>
        {Array.from({ length: COLS }, (_, c) => (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityLabel={`Drop in tube ${c + 1}`}
            disabled={!myTurn || busy || landingIndex(duel.board, c) === null}
            onPress={() => onDrop(c)}
            style={styles.column}>
            {Array.from({ length: ROWS }, (_, r) => {
              const i = r * COLS + c;
              return <Bubble key={r} piece={duel.board[i]} highlight={winLine.includes(i)} />;
            })}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function DuelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { duels, act } = useSocial();
  const duel = duels.find((d) => d.id === id);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!duel) {
    return (
      <SocialScreen>
        <Note>Loading the game…</Note>
      </SocialScreen>
    );
  }
  const kind = duelKind(duel.kind);
  const mine = COLORS[String(duel.me) as '1' | '2'];

  async function run(fn: Parameters<typeof act>[0]) {
    setBusy(true);
    setError(await act(fn));
    setBusy(false);
  }

  return (
    <SocialScreen>
      <Stack.Screen options={{ title: kind.name }} />
      <PlayerRow
        player={duel.opponent}
        href={`/player/${duel.opponent.id}`}
        right={<ThemedText type="smallBold">{duelSummary(duel)}</ThemedText>}
      />

      {duel.status === 'invited' && duel.me === 2 && (
        <>
          <ThemedText>
            {duel.opponent.username} challenged you to {kind.name}! {kind.blurb}
          </ThemedText>
          <Button label="Let's play!" onPress={() => run((b) => b.answerChallenge(duel.id, true))} disabled={busy} />
          <Button
            label="No thanks"
            variant="secondary"
            onPress={() => run((b) => b.answerChallenge(duel.id, false))}
            disabled={busy}
          />
        </>
      )}

      {duel.kind === 'bubble-drop' && duel.status !== 'declined' && duel.status !== 'cancelled' && (
        <>
          <View style={styles.legend}>
            <View style={[styles.dot, { backgroundColor: mine }]} />
            <ThemedText type="small">Your bubbles. Tap a tube to drop one. Four in a row wins!</ThemedText>
          </View>
          <BubbleDropBoard duel={duel} busy={busy} onDrop={(c) => run((b) => b.dropBubble(duel.id, c))} />
        </>
      )}

      {duel.kind !== 'bubble-drop' && (
        <View style={styles.race}>
          <ThemedText type="smallBold">Your score: {duel.myScore ?? '—'}</ThemedText>
          <ThemedText type="smallBold">
            {duel.opponent.username}&apos;s score:{' '}
            {duel.theirScore === null
              ? '—'
              : duel.status === 'done' || duel.myScore !== null
                ? duel.theirScore
                : 'hidden until you play'}
          </ThemedText>
          {duel.status === 'playing' && duel.myScore === null && (
            <>
              <Note>Your next game counts, so get ready!</Note>
              <Button
                label={`Play ${duel.kind === 'race-catch' ? 'Catch!' : 'Fruit Match'} now`}
                onPress={() => router.push(duel.kind === 'race-catch' ? '/games/catch' : '/games/match3')}
              />
            </>
          )}
        </View>
      )}

      <ErrorText>{error}</ErrorText>
      {(duel.status === 'playing' || (duel.status === 'invited' && duel.me === 1)) && (
        <ChipRow>
          <Chip
            label={duel.status === 'invited' ? 'Call it off' : 'Give up'}
            onPress={() => run((b) => b.leaveDuel(duel.id))}
          />
        </ChipRow>
      )}
      {duel.status === 'done' && (
        <Button
          label="Rematch"
          onPress={() => run(async (b) => router.replace(`/duel/${await b.challenge(duel.opponent.id, duel.kind)}`))}
        />
      )}
      <Note>Just for fun: multiplayer games never cost or pay coins.</Note>
    </SocialScreen>
  );
}

const styles = StyleSheet.create({
  tube: { backgroundColor: '#1F7AE0', borderRadius: Spacing.four, padding: Spacing.two, overflow: 'hidden' },
  tubeShine: { position: 'absolute', top: 0, left: 0, right: 0, height: '40%', backgroundColor: '#FFFFFF33' },
  columns: { flexDirection: 'row', justifyContent: 'space-between' },
  column: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 4 },
  cell: { width: '84%', aspectRatio: 1, borderRadius: 999, overflow: 'hidden' },
  emptyCell: { backgroundColor: '#0D4E9A' },
  cellShine: {
    position: 'absolute',
    top: '10%',
    left: '22%',
    width: '45%',
    height: '30%',
    borderRadius: 999,
    backgroundColor: '#FFFFFFAA',
  },
  win: { borderWidth: 3, borderColor: '#FFE45C' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 18, height: 18, borderRadius: 9 },
  race: { gap: Spacing.two },
});
