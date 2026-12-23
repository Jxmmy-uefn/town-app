import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { catalogItem } from '@/constants/items';
import { Spacing } from '@/constants/theme';
import type { Placement } from '@/lib/game-store';

const ITEM_SIZE = 64;

/** Someone's room, look-only. Uses the same layout as the decorating screen. */
export function RoomView({ placements, maxSize = 480 }: { placements: Placement[]; maxSize?: number }) {
  const { width } = useWindowDimensions();
  const size = Math.min(width - Spacing.three * 2, maxSize);
  return (
    <View style={[styles.room, { width: size, height: size }]}>
      <View style={styles.wall} />
      {placements.map((p) => {
        const item = catalogItem(p.slug);
        if (!item) return null;
        return (
          <View
            key={p.inventoryId}
            accessibilityLabel={item.name}
            style={[
              styles.placed,
              {
                left: p.x * size - ITEM_SIZE / 2,
                top: p.y * size - ITEM_SIZE / 2,
                transform: [{ rotate: `${p.rotation}deg` }],
              },
            ]}>
            <Text style={styles.emoji}>{item.emoji}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  room: { alignSelf: 'center', borderRadius: Spacing.three, backgroundColor: '#E9C9A1', overflow: 'hidden' },
  wall: { height: '25%', backgroundColor: '#F4E3CF' },
  placed: { position: 'absolute', width: ITEM_SIZE, height: ITEM_SIZE, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 48 },
});
