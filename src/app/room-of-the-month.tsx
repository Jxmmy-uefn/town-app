import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip, ErrorText, Note, Panel, PlayerRow, SocialScreen } from '@/components/social-ui';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { monthKey, monthName, rankStandings } from '@/lib/social-logic';
import { useSocial, useSocialData } from '@/lib/social';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function RoomOfTheMonthScreen() {
  const { player } = useAuth();
  const { act } = useSocial();
  const thisMonth = monthKey();
  const lastMonth = monthKey(new Date(), -1);
  const { data: now } = useSocialData((b) => b.standings(thisMonth), [thisMonth]);
  const { data: before } = useSocialData((b) => b.standings(lastMonth), [lastMonth]);
  const [error, setError] = useState<string | null>(null);
  const [claimed, setClaimed] = useState(false);

  const winners = rankStandings(before ?? []).filter((r) => r.place === 1);
  const iWon = winners.some((w) => w.id === player?.id);

  return (
    <SocialScreen>
      <View style={styles.hero}>
        <View style={styles.shine} />
        <Text style={styles.trophy}>🏆</Text>
        <Text style={styles.heroTitle}>Room of the Month</Text>
        <Text style={styles.heroSub}>Visit rooms and give your favorites a ✨ sparkle. The most sparkles wins!</Text>
      </View>

      <Panel title={`${monthName(lastMonth)} winner`}>
        {winners.length === 0 && <Note>No sparkles last month.</Note>}
        {winners.map((w) => (
          <PlayerRow
            key={w.id}
            player={w}
            href={`/visit/${w.id}`}
            right={<ThemedText type="smallBold">✨ {w.sparkles}</ThemedText>}
          />
        ))}
        {iWon && !claimed && (
          <Button
            label="Pick up your Golden Lava Lamp Trophy"
            onPress={async () => {
              const err = await act((b) => b.claimTrophy());
              setError(err);
              if (!err) setClaimed(true);
            }}
          />
        )}
        {claimed && <ThemedText>The trophy is in your room&apos;s furniture tray!</ThemedText>}
        <ErrorText>{error}</ErrorText>
      </Panel>

      <Panel title={`${monthName(thisMonth)} so far`}>
        {(now ?? []).length === 0 && <Note>No sparkles yet this month. Be the first!</Note>}
        {rankStandings(now ?? []).map((r) => (
          <PlayerRow
            key={r.id}
            player={r}
            href={`/player/${r.id}`}
            right={
              <>
                <ThemedText type="smallBold">
                  {MEDALS[r.place - 1] ?? `#${r.place}`} ✨ {r.sparkles}
                </ThemedText>
                {r.id !== player?.id && <Chip label="Visit" onPress={() => router.push(`/visit/${r.id}`)} />}
              </>
            }
          />
        ))}
      </Panel>
      <Note>Want to take part? Decorate your room and make sure Settings lets visitors in.</Note>
    </SocialScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: '#F2B84B',
    borderRadius: Spacing.three,
    padding: Spacing.three,
    alignItems: 'center',
    overflow: 'hidden',
    gap: Spacing.one,
  },
  shine: { position: 'absolute', top: 0, left: 0, right: 0, height: '45%', backgroundColor: '#FFFFFF55' },
  trophy: { fontSize: 48 },
  heroTitle: { fontSize: 24, fontWeight: 800, color: '#fff' },
  heroSub: { color: '#fff', textAlign: 'center', fontWeight: 600 },
});
