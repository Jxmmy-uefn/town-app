import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { D, L } from '@/art/kit';
import { MysteryClue } from '@/components/mystery-clue';
import { ResidentCard } from '@/components/resident-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import type { TownEvent } from '@/lib/daily-logic';
import { currentHiddenSpot, sticker } from '@/lib/sticker-logic';
import { useRecordVisit, useTownLife } from '@/lib/town-life';

type PlaceScreenProps = {
  title: string;
  color: string;
  children: ReactNode;
  /** Counts toward a "visit this place" chore, and lets a hidden sticker show up here. */
  visit?: TownEvent;
};

const BUBBLES: [number, number, number][] = [[6, 60, 9], [14, 22, 5], [78, 18, 7], [90, 62, 11], [62, 70, 5], [30, 76, 6]];

/** The sticker hidden in this place this fortnight, if you haven't found it yet. */
function HiddenSticker({ place }: { place: string }) {
  const { stickers, addSticker } = useTownLife();
  const [found, setFound] = useState(false);
  const { spot } = currentHiddenSpot();
  const details = sticker(spot.stickerId);
  if (spot.place !== place || !details) return null;
  if (found) {
    return (
      <ThemedText type="smallBold" style={styles.foundText}>
        You found the {details.name} sticker!
      </ThemedText>
    );
  }
  if (stickers.includes(spot.stickerId)) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Something small and shiny"
      hitSlop={12}
      onPress={() => {
        addSticker(spot.stickerId);
        setFound(true);
      }}
      style={[styles.hidden, { left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }]}>
      <Text style={styles.hiddenEmoji}>{details.emoji}</Text>
    </Pressable>
  );
}

/** Shared layout for a town location until each one gets its own art and features. */
export function PlaceScreen({ title, color, visit, children }: PlaceScreenProps) {
  useRecordVisit(visit);
  const place = visit?.startsWith('visit:') ? visit.slice('visit:'.length) : null;
  return (
    <ThemedView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.banner}>
          <LinearGradient colors={[L(color, 0.45), L(color, 0.1), color, D(color, 0.12)]} locations={[0, 0.49, 0.51, 1]} style={StyleSheet.absoluteFill} />
          {BUBBLES.map(([x, y, r], i) => (
            <View key={i} style={[styles.bubble, { left: `${x}%`, top: `${y}%`, width: r * 2, height: r * 2, borderRadius: r }]}>
              <View style={[styles.bubbleShine, { width: r * 0.7, height: r * 0.4, borderRadius: r }]} />
            </View>
          ))}
          <ThemedText type="subtitle" style={styles.bannerText}>
            {title}
          </ThemedText>
          {place && <HiddenSticker place={place} />}
        </View>
        {children}
        {place && <MysteryClue place={place} />}
        {place && <ResidentCard place={place} />}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three },
  banner: {
    height: 140,
    borderRadius: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#ffffffcc',
  },
  bannerText: { color: '#ffffff', fontWeight: 800, textShadowColor: '#00000055', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
  bubble: { position: 'absolute', borderWidth: 1, borderColor: '#ffffffcc', backgroundColor: '#ffffff22' },
  bubbleShine: { position: 'absolute', top: 2, left: 3, backgroundColor: '#ffffffcc' },
  // Small and a little see-through, so it takes a sharp eye to spot.
  hidden: { position: 'absolute', marginLeft: -12, marginTop: -12, opacity: 0.85 },
  hiddenEmoji: { fontSize: 20 },
  foundText: { color: '#ffffff', position: 'absolute', bottom: Spacing.two },
});
