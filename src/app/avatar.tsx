import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { avatarLook } from '@/art/avatar-look';
import { BODY_COLORS, FACE_NAMES, PICKABLE_FACES, TOP_NAMES, type ExtraId, type TopId } from '@/art/buddy';
import { GlassPanel } from '@/components/aero';
import { Buddy } from '@/components/avatar-figure';
import { ItemArt } from '@/components/item-art';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import type { ClothingSlot } from '@/constants/items';
import { Spacing } from '@/constants/theme';
import { ownedWithDetails, useGame, type Avatar } from '@/lib/game-store';
import { useTownLife } from '@/lib/town-life';

const FREE_TOPS: TopId[] = ['none', 'graphic', 'layered', 'hoodie'];
const EXTRAS: { id: ExtraId; name: string }[] = [
  { id: 'none', name: 'None' },
  { id: 'phones', name: 'Headphones' },
  { id: 'shades', name: 'Glass shades' },
  { id: 'flower', name: 'Flower' },
  { id: 'star', name: 'Star' },
  { id: 'tuft', name: 'Hair swoosh' },
];
const EXTRA_COLORS = ['#e6eef6', '#ffd23f', '#ff5fa2', '#2a9cff', '#7ad61a', '#ff7a59', '#9b5de5', '#2a2f4a'];
const SLOTS: { id: ClothingSlot; label: string }[] = [
  { id: 'shirt', label: 'Shop tops (these replace your everyday top)' },
  { id: 'hat', label: 'Hats and hair' },
  { id: 'shoes', label: 'Shoes' },
];

function Swatches({ colors, value, onPick, label }: { colors: string[]; value: string; onPick: (c: string) => void; label: string }) {
  return (
    <View style={styles.row}>
      {colors.map((color) => (
        <Pressable
          key={color}
          accessibilityRole="button"
          accessibilityLabel={`${label} ${color}`}
          accessibilityState={{ selected: value === color }}
          onPress={() => onPick(color)}
          style={[styles.swatch, { backgroundColor: color }, value === color && styles.picked]}>
          <View style={styles.swatchShine} />
        </Pressable>
      ))}
    </View>
  );
}

function Choice({ on, label, onPress, children }: { on: boolean; label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} style={[styles.option, on && styles.picked]}>
      {children}
    </Pressable>
  );
}

export default function AvatarScreen() {
  const { avatar, owned, saveAvatar: save } = useGame();
  const { record } = useTownLife();
  const saveAvatar = (next: Avatar) => {
    record('outfit');
    return save(next);
  };
  const clothes = ownedWithDetails(owned).filter((item) => item.category === 'clothing');
  const look = useMemo(() => avatarLook(avatar), [avatar]);
  const plain = useMemo(() => ({ ...avatarLook({ ...avatar, hat: undefined, shirt: undefined, shoes: undefined }) }), [avatar]);

  return (
    <ThemedView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content}>
        <GlassPanel style={styles.preview}>
          <Buddy look={look} size={200} pose="wave" disc />
        </GlassPanel>

        <GlassPanel>
          <ThemedText type="smallBold">Body color</ThemedText>
          <Swatches label="Body color" colors={BODY_COLORS} value={avatar.skin} onPick={(skin) => saveAvatar({ ...avatar, skin })} />
        </GlassPanel>

        <GlassPanel>
          <ThemedText type="smallBold">Face</ThemedText>
          <View style={styles.row}>
            {PICKABLE_FACES.map((f) => (
              <Choice key={f} label={FACE_NAMES[f]} on={(avatar.face ?? 'happy') === f} onPress={() => saveAvatar({ ...avatar, face: f })}>
                <Buddy look={{ ...plain, face: f, extra: 'none' }} size={56} />
              </Choice>
            ))}
          </View>
        </GlassPanel>

        <GlassPanel>
          <ThemedText type="smallBold">Everyday top</ThemedText>
          <View style={styles.row}>
            {FREE_TOPS.map((t) => (
              <Choice key={t} label={TOP_NAMES[t]} on={(avatar.top ?? 'graphic') === t} onPress={() => saveAvatar({ ...avatar, top: t })}>
                <Buddy look={{ ...plain, top: t }} size={56} />
              </Choice>
            ))}
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Top color
          </ThemedText>
          <Swatches label="Top color" colors={BODY_COLORS} value={avatar.shirtColor} onPick={(shirtColor) => saveAvatar({ ...avatar, shirtColor })} />
        </GlassPanel>

        <GlassPanel>
          <ThemedText type="smallBold">Extra</ThemedText>
          <View style={styles.row}>
            {EXTRAS.map((x) => (
              <Choice key={x.id} label={x.name} on={(avatar.extra ?? 'none') === x.id} onPress={() => saveAvatar({ ...avatar, extra: x.id })}>
                <Buddy look={{ ...plain, extra: x.id }} size={56} />
              </Choice>
            ))}
          </View>
          {avatar.extra && avatar.extra !== 'none' && avatar.extra !== 'tuft' && (
            <Swatches label="Extra color" colors={EXTRA_COLORS} value={avatar.extraColor ?? '#e6eef6'} onPick={(extraColor) => saveAvatar({ ...avatar, extraColor })} />
          )}
        </GlassPanel>

        {SLOTS.map((slot) => {
          const options = clothes.filter((item) => item.slot === slot.id);
          return (
            <GlassPanel key={slot.id}>
              <ThemedText type="smallBold">{slot.label}</ThemedText>
              {options.length === 0 ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Buy some at the Clothes Shop or the Board Shack.
                </ThemedText>
              ) : (
                <View style={styles.row}>
                  <Choice label="None" on={!avatar[slot.id]} onPress={() => saveAvatar({ ...avatar, [slot.id]: undefined })}>
                    <Text style={styles.none}>None</Text>
                  </Choice>
                  {options.map((item) => (
                    <Choice key={item.slug} label={item.name} on={avatar[slot.id] === item.slug} onPress={() => saveAvatar({ ...avatar, [slot.id]: item.slug })}>
                      <ItemArt slug={item.slug} size={48} />
                    </Choice>
                  ))}
                </View>
              )}
            </GlassPanel>
          );
        })}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three },
  preview: { alignItems: 'center', paddingVertical: Spacing.three },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: '#00000033', overflow: 'hidden' },
  swatchShine: { position: 'absolute', top: 3, left: 6, width: 20, height: 10, borderRadius: 6, backgroundColor: '#ffffff88' },
  picked: { borderWidth: 3, borderColor: '#ffb000' },
  option: { width: 64, height: 64, borderRadius: Spacing.three, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff99', borderWidth: 1, borderColor: '#ffffffcc' },
  none: { fontSize: 12, color: '#4a6480' },
});
