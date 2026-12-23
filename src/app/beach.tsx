import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GlassPanel, GlossButton } from '@/components/aero';
import { IconArt } from '@/components/item-art';
import { PlaceScreen } from '@/components/place-screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useGame } from '@/lib/game-store';

const TIDE_NOTES = [
  'The tide is low today. Look for shiny shells by the pier!',
  'Golden fish love sunny days. Keep an eye out.',
  'The jellyfish are drifting close to shore. Careful with your line.',
  'A message in a bottle washed up last night. Nobody knows who sent it.',
  'Bring a towel! The lagoon is extra bubbly today.',
];

export default function BeachScreen() {
  const { bestScores } = useGame();
  const note = TIDE_NOTES[new Date().getDate() % TIDE_NOTES.length];
  return (
    <PlaceScreen title="Lagoon Beach" color="#16b8c8" visit="visit:beach">
      <ThemedText>Warm sand, palm trees and the clearest water in town.</ThemedText>
      <GlassPanel style={styles.panel}>
        <ThemedText type="smallBold">🌊 Tide report</ThemedText>
        <ThemedText type="small">{note}</ThemedText>
      </GlassPanel>
      <GlassPanel style={styles.panel}>
        <View style={styles.row}>
          <IconArt id="fishing" size={64} />
          <View style={styles.text}>
            <ThemedText type="smallBold">Bubble Fishing at the pier</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Drop your hook and reel in fish for coins. {bestScores.fishing ? `Your best: ${bestScores.fishing}.` : ''}
            </ThemedText>
          </View>
        </View>
        <GlossButton label="Go fishing" color="teal" onPress={() => router.push('/games/fishing')} />
      </GlassPanel>
    </PlaceScreen>
  );
}

const styles = StyleSheet.create({
  panel: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  text: { flex: 1 },
});
