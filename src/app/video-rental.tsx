import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassPanel, GlossButton } from '@/components/aero';
import { IconArt } from '@/components/item-art';
import { PlaceScreen } from '@/components/place-screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useGame } from '@/lib/game-store';

type Tape = { game: string; href: '/games/catch' | '/games/match3' | '/games/snack-job' | '/games/skate' | '/games/fishing' | '/games/sled'; title: string; blurb: string; color: string };

// Every game in town gets a VHS-style box on the shelf.
const TAPES: Tape[] = [
  { game: 'catch', href: '/games/catch', title: 'Catch!', blurb: 'Fruit falls from the sky. How long can you last?', color: '#2a9cff' },
  { game: 'match3', href: '/games/match3', title: 'Fruit Match', blurb: 'Swap and match three. Chain combos for big scores.', color: '#ff5fa2' },
  { game: 'snack-job', href: '/games/snack-job', title: 'Order Up!', blurb: 'Work the Snack Shack counter before the line gets long.', color: '#ff9a1f' },
  { game: 'skate', href: '/games/skate', title: 'Half-Pipe Tricks', blurb: 'Catch air and land kickflips for a combo.', color: '#4cc21d' },
  { game: 'fishing', href: '/games/fishing', title: 'Bubble Fishing', blurb: 'Hook the golden fish. Watch out for jellies!', color: '#16b8c8' },
  { game: 'sled', href: '/games/sled', title: 'Sled Run', blurb: 'Race down the mountain and dodge the trees.', color: '#e0402c' },
];

const STAFF = ['Tater', 'Skye', 'Gloria', 'Blip', 'The Mayor'];

/** Which tape is the Staff Pick: changes every Monday. */
function staffPickIndex(now = new Date()): number {
  const days = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  // Day 0 (Jan 1 1970) was a Thursday, so +3 makes weeks start on Monday.
  return Math.floor((days + 3) / 7) % TAPES.length;
}

function TapeBox({ tape, best, pick }: { tape: Tape; best: number; pick?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Play ${tape.title}`}
      onPress={() => router.push(tape.href)}
      style={({ pressed }) => [styles.tape, { backgroundColor: tape.color, borderColor: '#1a1a2e' }, pressed && { opacity: 0.8 }]}>
      <View style={styles.tapeLabel}>
        <IconArt id={tape.game} size={pick ? 72 : 52} />
      </View>
      <View style={styles.tapeText}>
        <Text style={styles.tapeTitle}>{tape.title}</Text>
        <Text style={styles.tapeBlurb}>{tape.blurb}</Text>
        <Text style={styles.tapeBest}>{best > 0 ? `Your best: ${best}` : 'Not played yet'}</Text>
      </View>
      <Text style={styles.vhs}>VHS</Text>
    </Pressable>
  );
}

export default function VideoRentalScreen() {
  const { bestScores } = useGame();
  const pickAt = staffPickIndex();
  const pick = TAPES[pickAt];
  return (
    <PlaceScreen title="Video & Game Rental" color="#9b5de5" visit="visit:video-rental">
      <ThemedText>Be kind, rewind! Every game in town is on the shelf. Rentals are always free.</ThemedText>
      <GlassPanel style={styles.pickPanel}>
        <ThemedText type="smallBold">⭐ Staff Pick of the Week, from {STAFF[pickAt % STAFF.length]}</ThemedText>
        <TapeBox tape={pick} best={bestScores[pick.game as keyof typeof bestScores] ?? 0} pick />
        <GlossButton label={`Play ${pick.title}`} color="purple" onPress={() => router.push(pick.href)} />
      </GlassPanel>
      <ThemedText type="smallBold">On the shelf</ThemedText>
      {TAPES.filter((t) => t !== pick).map((t) => (
        <TapeBox key={t.game} tape={t} best={bestScores[t.game as keyof typeof bestScores] ?? 0} />
      ))}
    </PlaceScreen>
  );
}

const styles = StyleSheet.create({
  pickPanel: { gap: Spacing.two },
  tape: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, borderWidth: 3, padding: Spacing.two, gap: Spacing.two },
  tapeLabel: { backgroundColor: '#ffffff', borderRadius: 6, padding: 4 },
  tapeText: { flex: 1, gap: 2 },
  tapeTitle: { color: '#ffffff', fontWeight: 800, fontSize: 17, fontStyle: 'italic', textShadowColor: '#00000055', textShadowRadius: 2 },
  tapeBlurb: { color: '#ffffff', fontSize: 13 },
  tapeBest: { color: '#fffbe0', fontSize: 12, fontWeight: 700 },
  vhs: { color: '#ffffff', fontWeight: 900, fontSize: 11, transform: [{ rotate: '-90deg' }], opacity: 0.85 },
});
