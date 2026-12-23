import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';

import { AvatarFigure } from '@/components/avatar-figure';
import { BloopFigure } from '@/components/bloop-figure';
import { ItemArt } from '@/components/item-art';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { catalogItem } from '@/constants/items';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { colorHex } from '@/lib/pet-logic';
import { useTownLife } from '@/lib/town-life';
import { ownedWithDetails, useGame, type Placement, type Rotation } from '@/lib/game-store';

const ITEM_SIZE = 64;
const TAP_SLOP = 6;

function clamp(value: number) {
  return Math.min(0.92, Math.max(0.08, value));
}

type PlacedItemProps = {
  placement: Placement;
  roomSize: number;
  selected: boolean;
  onSelect: () => void;
  onDrop: (x: number, y: number) => void;
};

function PlacedItem({ placement, roomSize, selected, onSelect, onDrop }: PlacedItemProps) {
  const [drag, setDrag] = useState({ dx: 0, dy: 0 });
  const start = useRef({ x: 0, y: 0 });

  const offset = (e: GestureResponderEvent) => ({
    dx: e.nativeEvent.pageX - start.current.x,
    dy: e.nativeEvent.pageY - start.current.y,
  });

  return (
    <View
      accessibilityLabel={catalogItem(placement.slug)?.name}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => {
        start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      }}
      onResponderMove={(e) => setDrag(offset(e))}
      onResponderRelease={(e) => {
        const { dx, dy } = offset(e);
        setDrag({ dx: 0, dy: 0 });
        if (Math.abs(dx) < TAP_SLOP && Math.abs(dy) < TAP_SLOP) onSelect();
        else onDrop(clamp(placement.x + dx / roomSize), clamp(placement.y + dy / roomSize));
      }}
      onResponderTerminate={() => setDrag({ dx: 0, dy: 0 })}
      style={[
        styles.placed,
        {
          left: placement.x * roomSize - ITEM_SIZE / 2 + drag.dx,
          top: placement.y * roomSize - ITEM_SIZE / 2 + drag.dy,
          transform: [{ rotate: `${placement.rotation}deg` }],
        },
        selected && styles.selected,
      ]}>
      <ItemArt slug={placement.slug} size={56} />
    </View>
  );
}

export default function HouseScreen() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const roomSize = Math.min(width - Spacing.three * 2, 480);
  const game = useGame();
  const { owned, placements, unplace } = game;
  const { record, bloop } = useTownLife();
  const place = (inventoryId: string) => {
    record('decorate');
    return game.place(inventoryId);
  };
  const move = (placement: Placement) => {
    record('decorate');
    return game.move(placement);
  };
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const placedIds = new Set(placements.map((p) => p.inventoryId));
  const stored = ownedWithDetails(owned).filter(
    (item) => item.category === 'furniture' && !placedIds.has(item.inventoryId),
  );
  const selected = placements.find((p) => p.inventoryId === selectedId);

  return (
    <ThemedView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content} scrollEnabled={false}>
        <View style={[styles.room, { width: roomSize, height: roomSize }]}>
          <LinearGradient colors={['#9fdcff', '#dff6ff']} style={styles.wall}>
            <View style={styles.window}>
              <LinearGradient colors={['#4fb8ff', '#d8f6ff']} style={StyleSheet.absoluteFill} />
              <View style={styles.windowBar} />
              <View style={styles.windowShine} />
            </View>
          </LinearGradient>
          <LinearGradient colors={['#f4dcc0', '#e2bf98']} style={styles.floor} />
          <View style={styles.meSpot} pointerEvents="none">
            <AvatarFigure avatar={game.avatar} size={90} />
          </View>
          {bloop && (
            <View style={styles.bloopSpot} pointerEvents="none">
              <BloopFigure color={colorHex(bloop.color)} size={44} />
            </View>
          )}
          {placements.map((p) => (
            <PlacedItem
              key={p.inventoryId}
              placement={p}
              roomSize={roomSize}
              selected={p.inventoryId === selectedId}
              onSelect={() => setSelectedId(p.inventoryId === selectedId ? null : p.inventoryId)}
              onDrop={(x, y) => move({ ...p, x, y })}
            />
          ))}
        </View>

        {selected ? (
          <View style={styles.actions}>
            <Button
              label="Rotate"
              variant="secondary"
              onPress={() => move({ ...selected, rotation: ((selected.rotation + 90) % 360) as Rotation })}
            />
            <Button
              label="Put away"
              variant="secondary"
              onPress={() => {
                unplace(selected.inventoryId);
                setSelectedId(null);
              }}
            />
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            Drag furniture to move it. Tap a piece to rotate it or put it away.
          </ThemedText>
        )}

        <ThemedText type="smallBold">Your furniture</ThemedText>
        {stored.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            {owned.length === 0 ? 'Buy furniture at the Shop to decorate.' : 'Everything you own is placed.'}
          </ThemedText>
        ) : (
          <View style={styles.tray}>
            {stored.map((item) => (
              <Pressable
                key={item.inventoryId}
                accessibilityRole="button"
                accessibilityLabel={`Place ${item.name}`}
                onPress={() => place(item.inventoryId)}
                style={[styles.trayItem, { backgroundColor: theme.backgroundElement }]}>
                <ItemArt slug={item.slug} size={48} />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  bloopSpot: { position: 'absolute', right: 12, bottom: 12 },
  fill: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three, alignItems: 'stretch' },
  room: {
    alignSelf: 'center',
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  wall: { height: '30%', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderBottomColor: '#ffffff' },
  floor: { flex: 1 },
  window: { width: '34%', height: '62%', borderRadius: 10, borderWidth: 4, borderColor: '#ffffff', overflow: 'hidden' },
  windowBar: { position: 'absolute', left: '48%', top: 0, bottom: 0, width: 4, backgroundColor: '#ffffff' },
  windowShine: { position: 'absolute', left: 6, top: 4, width: '40%', height: 8, borderRadius: 4, backgroundColor: '#ffffffaa' },
  meSpot: { position: 'absolute', left: 10, bottom: 6 },
  placed: {
    position: 'absolute',
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { borderWidth: 2, borderColor: '#208AEF', borderRadius: Spacing.two, borderStyle: 'dashed' },
  itemEmoji: { fontSize: 48 },
  actions: { flexDirection: 'row', gap: Spacing.three, justifyContent: 'center' },
  center: { textAlign: 'center' },
  tray: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  trayItem: {
    width: 64,
    height: 64,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trayEmoji: { fontSize: 36 },
});
