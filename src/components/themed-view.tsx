import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { FLAVORS, flavorFor } from '@/art/flavors';
import { ThemeColor } from '@/constants/theme';
import { useTheme, useTimeOfDay } from '@/hooks/use-theme';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  type?: ThemeColor;
};

/**
 * A screen or panel background. With no color given it draws the Aero sky gradient,
 * which follows the time of day like the town does.
 */
export function ThemedView({ style, lightColor, darkColor, type, ...otherProps }: ThemedViewProps) {
  const theme = useTheme();
  const time = useTimeOfDay();
  const flat = StyleSheet.flatten(style) ?? {};
  if (!type && flat.backgroundColor === undefined) {
    return <LinearGradient colors={FLAVORS[flavorFor(time)].page} style={style} {...otherProps} />;
  }
  return <View style={[{ backgroundColor: theme[type ?? 'background'] }, style]} {...otherProps} />;
}
