// Small building blocks shared by the friends, mail, rooms, games and safety screens.
// All of their colors and shapes live here, so restyling these restyles every social screen.

import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { AvatarFigure } from '@/components/avatar-figure';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PlayerCard } from '@/lib/social';

export const Glass = {
  accent: '#1F7AE0',
  accentLight: '#7FD8FF',
  danger: '#D93B3B',
  good: '#2E9E5B',
  shine: '#FFFFFF55',
};

/** A scrolling screen with standard padding. */
export function SocialScreen({ children }: { children: ReactNode }) {
  return (
    <ThemedView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </ThemedView>
  );
}

/** A glossy rounded panel, like a 2000s glass window. */
export function Panel({ title, children, style }: { title?: string; children: ReactNode; style?: ViewStyle }) {
  const theme = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }, style]}>
      {title && (
        <View style={styles.panelHeader}>
          <View style={styles.panelShine} />
          <Text style={styles.panelTitle}>{title}</Text>
        </View>
      )}
      <View style={styles.panelBody}>{children}</View>
    </View>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {children}
    </ThemedText>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <ThemedText style={{ color: Glass.danger }}>{children}</ThemedText>;
}

export function DemoBadge() {
  return <Text style={styles.demo}>pretend</Text>;
}

/** A small count bubble, like an unread badge. */
export function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
    </View>
  );
}

/** A player with their buddy, name, and whatever buttons go on the right. */
export function PlayerRow({ player, right, href }: { player: PlayerCard; right?: ReactNode; href?: Href }) {
  const body = (
    <View style={styles.playerLeft}>
      <AvatarFigure avatar={player.avatar} size={40} />
      <ThemedText type="smallBold" numberOfLines={1} style={styles.shrink}>
        {player.username}
      </ThemedText>
      {player.demo && <DemoBadge />}
    </View>
  );
  return (
    <View style={styles.playerRow}>
      {href ? (
        <Link href={href} asChild>
          <Pressable accessibilityRole="button" style={styles.shrink}>
            {body}
          </Pressable>
        </Link>
      ) : (
        body
      )}
      {right && <View style={styles.playerRight}>{right}</View>}
    </View>
  );
}

/** A small pill button for choices and quick actions. */
export function Chip({
  label,
  selected,
  onPress,
  tone = 'normal',
  disabled,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  tone?: 'normal' | 'danger' | 'good';
  disabled?: boolean;
}) {
  const theme = useTheme();
  const color = tone === 'danger' ? Glass.danger : tone === 'good' ? Glass.good : Glass.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: color, backgroundColor: selected ? color : theme.background },
        (pressed || disabled) && styles.dim,
      ]}>
      <Text style={[styles.chipText, { color: selected ? '#fff' : color }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.chipRow}>{children}</View>;
}

/** A link styled as a row in a list, with an optional count badge. */
export function LinkRow({
  href,
  label,
  detail,
  count,
}: {
  href: Href;
  label: string;
  detail?: string;
  count?: number;
}) {
  const theme = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="button"
        style={StyleSheet.flatten([styles.linkRow, { backgroundColor: theme.backgroundElement }])}>
        <View style={styles.shrink}>
          <ThemedText type="smallBold">{label}</ThemedText>
          {detail && <Note>{detail}</Note>}
        </View>
        <CountBadge count={count ?? 0} />
        <ThemedText type="smallBold" themeColor="textSecondary">
          ›
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.six },
  panel: { borderRadius: Spacing.three, overflow: 'hidden', borderWidth: 1 },
  panelHeader: { backgroundColor: Glass.accent, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  panelShine: { position: 'absolute', top: 0, left: 0, right: 0, height: '50%', backgroundColor: Glass.shine },
  panelTitle: { color: '#fff', fontWeight: 800, fontSize: 15 },
  panelBody: { padding: Spacing.three, gap: Spacing.two },
  demo: {
    fontSize: 11,
    fontWeight: 700,
    color: '#7C5BD6',
    backgroundColor: '#EEE6FF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F2552C',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: 800 },
  playerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  playerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  playerRight: { flexDirection: 'row', gap: Spacing.one, flexWrap: 'wrap', justifyContent: 'flex-end' },
  shrink: { flexShrink: 1 },
  chip: { borderWidth: 2, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  chipText: { fontWeight: 700, fontSize: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  dim: { opacity: 0.6 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    justifyContent: 'space-between',
  },
});
