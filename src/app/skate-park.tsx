import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GlassPanel, GlossButton } from '@/components/aero';
import { IconArt } from '@/components/item-art';
import { StoreScreen } from '@/components/store';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useGame } from '@/lib/game-store';

export default function SkateParkScreen() {
  const { bestScores } = useGame();
  return (
    <StoreScreen
      shop="board"
      title="Skate Park"
      color="#ff7a1f"
      visit="visit:skate-park"
      intro={
        <GlassPanel style={styles.panel}>
          <View style={styles.row}>
            <IconArt id="skate" size={64} />
            <View style={styles.text}>
              <ThemedText type="smallBold">Half-Pipe Tricks</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Drop in, catch air and land tricks for coins. {bestScores.skate ? `Your best: ${bestScores.skate}.` : ''}
              </ThemedText>
            </View>
          </View>
          <GlossButton label="Ride the half-pipe" color="orange" onPress={() => router.push('/games/skate')} />
          <ThemedText type="small" themeColor="textSecondary">
            The Board Shack sells skate gear below. Turn your phone sideways to ride.
          </ThemedText>
        </GlassPanel>
      }
    />
  );
}

const styles = StyleSheet.create({
  panel: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  text: { flex: 1 },
});
