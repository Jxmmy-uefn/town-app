/**
 * Late-2000s glass UI pieces: glossy pill buttons, frosted panels, desktop-style
 * windows with a title bar and a red close button, and the sky page background.
 * Original look; no real logos.
 */
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { FLAVORS, flavorFor } from '@/art/flavors';
import { D, L } from '@/art/kit';
import { useTheme, useTimeOfDay } from '@/hooks/use-theme';

export const GLOSS = {
  blue: '#2a9cff',
  green: '#4cc21d',
  pink: '#ff5fa2',
  orange: '#ff9a1f',
  purple: '#9b5de5',
  teal: '#16b8c8',
  red: '#e0402c',
} as const;
export type GlossColor = keyof typeof GLOSS;

/** Four stops that make the classic "wet" two-tone gloss. */
export function glossStops(hex: string): [string, string, string, string] {
  return [L(hex, 0.6), L(hex, 0.12), hex, L(hex, 0.18)];
}
const GLOSS_AT = [0, 0.49, 0.51, 1] as const;

type GlossButtonProps = {
  label: string;
  onPress?: () => void;
  color?: GlossColor | string;
  small?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** A round glossy game button. */
export function GlossButton({ label, onPress, color = 'blue', small, disabled, icon, style, accessibilityLabel }: GlossButtonProps) {
  const hex = (GLOSS as Record<string, string>)[color] ?? color;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={(s) => StyleSheet.flatten([styles.glossOuter, { borderColor: D(hex, 0.3) }, (disabled || s.pressed) && styles.dim, s.pressed && styles.pressed, style])}>
      <LinearGradient colors={glossStops(hex)} locations={GLOSS_AT} style={[styles.glossFill, small && styles.glossSmall]}>
        {icon}
        <Text style={[styles.glossLabel, small && styles.glossLabelSmall]}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

/** The grey 2000s desktop button. */
export function DesktopButton({ label, onPress, pressed, disabled }: { label: string; onPress?: () => void; pressed?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: pressed, disabled }} disabled={disabled} onPress={onPress} style={styles.deskOuter}>
      {(s) => (
        <LinearGradient
          colors={pressed || s.pressed ? ['#e5f4fc', '#c4e5f6', '#98d1ef', '#68b3db'] : ['#f2f2f2', '#ebebeb', '#dddddd', '#cfcfcf']}
          locations={GLOSS_AT}
          style={[styles.deskFill, disabled && styles.dim]}>
          <Text style={styles.deskLabel}>{label}</Text>
        </LinearGradient>
      )}
    </Pressable>
  );
}

/** A frosted-glass card. */
export function GlassPanel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: theme.backgroundElement }, style]}>
      <LinearGradient colors={['#ffffff99', '#ffffff00']} style={styles.panelShine} pointerEvents="none" />
      {children}
    </View>
  );
}

type GlassWindowProps = {
  title: string;
  onClose?: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  closeLabel?: string;
};

/** A desktop-style glass window with a title bar. */
export function GlassWindow({ title, onClose, children, style, closeLabel = 'Close' }: GlassWindowProps) {
  const theme = useTheme();
  return (
    <View style={[styles.win, style]} accessibilityViewIsModal>
      <LinearGradient
        colors={['#c8e6ffe6', '#8cbeebcc', '#6eaae1c0', '#96c8f0d0']}
        locations={GLOSS_AT}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.titlebar}>
        <LinearGradient colors={['#d8ffb0', '#4cc21d', '#2f8a0c']} style={styles.titleIcon} />
        <Text style={styles.titleText} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        <View style={styles.caps}>
          <View style={[styles.cap, styles.capFirst]}>
            <Text style={styles.capText}>–</Text>
          </View>
          <View style={styles.cap}>
            <Text style={styles.capText}>□</Text>
          </View>
          {onClose && (
            <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} hitSlop={8}>
              <LinearGradient colors={['#e8a99d', '#d6705f', '#c4402c', '#d9654c']} locations={GLOSS_AT} style={[styles.cap, styles.capClose]}>
                <Text style={styles.capText}>✕</Text>
              </LinearGradient>
            </Pressable>
          )}
        </View>
      </View>
      <View style={[styles.pane, { backgroundColor: theme.backgroundElement }]}>{children}</View>
    </View>
  );
}

/** The sky gradient behind menu screens, following the time of day. */
export function SkyBackground({ children, style, area }: { children?: ReactNode; style?: StyleProp<ViewStyle>; area?: string }) {
  const time = useTimeOfDay();
  const v = FLAVORS[flavorFor(time, area)];
  return (
    <LinearGradient colors={v.page} style={[styles.fill, style]}>
      {children}
    </LinearGradient>
  );
}

/** A glossy round badge holding a small picture or symbol (for stickers and prizes). */
export function GlossyBadge({ children, size = 48, color = '#9fd8ff', dim }: { children: ReactNode; size?: number; color?: string; dim?: boolean }) {
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, borderColor: D(color, 0.3) }, dim && styles.dim]}>
      <LinearGradient colors={[L(color, 0.7), color, D(color, 0.15)]} style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]} />
      {children}
      <View pointerEvents="none" style={[styles.badgeShine, { width: size * 0.6, height: size * 0.3, borderRadius: size * 0.3, top: size * 0.06, left: size * 0.14 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  dim: { opacity: 0.55 },
  pressed: { transform: [{ scale: 0.97 }] },
  glossOuter: { borderRadius: 999, borderWidth: 1, overflow: 'hidden', alignSelf: 'stretch' },
  glossFill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, paddingHorizontal: 20 },
  glossSmall: { paddingVertical: 6, paddingHorizontal: 14 },
  glossLabel: { color: '#ffffff', fontSize: 16, fontWeight: 800, textShadowColor: '#00000055', textShadowOffset: { width: 0, height: -1 }, textShadowRadius: 1 },
  glossLabelSmall: { fontSize: 14 },
  deskOuter: { borderRadius: 3, borderWidth: 1, borderColor: '#707070', overflow: 'hidden' },
  deskFill: { paddingVertical: 6, paddingHorizontal: 16, alignItems: 'center' },
  deskLabel: { color: '#111111', fontSize: 14 },
  panel: { borderRadius: 14, borderWidth: 1, borderColor: '#ffffffcc', padding: 16, gap: 8, overflow: 'hidden' },
  panelShine: { position: 'absolute', left: 0, right: 0, top: 0, height: 28 },
  win: { borderRadius: 9, borderWidth: 1, borderColor: '#14325a8c', paddingHorizontal: 7, paddingBottom: 7, overflow: 'hidden', shadowColor: '#001e50', shadowOpacity: 0.35, shadowRadius: 16, elevation: 10 },
  titlebar: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 32, paddingLeft: 4 },
  titleIcon: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: '#ffffffb0' },
  titleText: { flex: 1, color: '#0b2540', fontSize: 14, fontWeight: 600, textShadowColor: '#ffffff', textShadowRadius: 6, textShadowOffset: { width: 0, height: 0 } },
  caps: { flexDirection: 'row', alignSelf: 'flex-start', gap: 1 },
  cap: { width: 26, height: 19, borderWidth: 1, borderTopWidth: 0, borderColor: '#14284699', backgroundColor: '#ffffff55', alignItems: 'center', justifyContent: 'center' },
  capFirst: { borderBottomLeftRadius: 5 },
  capClose: { width: 44, borderBottomRightRadius: 5 },
  capText: { color: '#ffffff', fontSize: 11, fontWeight: 700, textShadowColor: '#000', textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } },
  pane: { borderRadius: 3, borderWidth: 1, borderColor: '#14325a73', padding: 14, gap: 10, flexShrink: 1 },
  badge: { borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  badgeShine: { position: 'absolute', backgroundColor: '#ffffffaa' },
});
