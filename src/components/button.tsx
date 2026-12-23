import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { glossStops } from '@/components/aero';

type ButtonProps = PressableProps & {
  label: string;
  variant?: 'primary' | 'secondary';
};

const AT = [0, 0.49, 0.51, 1] as const;

/** A glossy Aero pill button. Primary is blue gloss; secondary is clear glass. */
export function Button({ label, variant = 'primary', disabled, style, ...rest }: ButtonProps) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      // Flattened so the button also works inside <Link asChild>.
      style={(state) =>
        StyleSheet.flatten([
          styles.base,
          primary ? styles.primary : styles.secondary,
          (disabled || state.pressed) && styles.dim,
          typeof style === 'function' ? style(state) : style,
        ])
      }
      {...rest}>
      <LinearGradient
        colors={primary ? glossStops('#2a9cff') : ['#ffffffee', '#eaf6ffcc', '#d4ecffcc', '#eaf6ffdd']}
        locations={AT}
        style={styles.fill}>
        <Text style={[styles.label, !primary && styles.secondaryLabel]}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: 999, borderWidth: 1, overflow: 'hidden' },
  primary: { borderColor: '#0a5fb8' },
  secondary: { borderColor: '#7da2ce' },
  fill: { paddingVertical: 13, paddingHorizontal: 24, alignItems: 'center' },
  dim: { opacity: 0.6 },
  label: { color: '#ffffff', fontSize: 16, fontWeight: 800, textShadowColor: '#00000055', textShadowOffset: { width: 0, height: -1 }, textShadowRadius: 1 },
  secondaryLabel: { color: '#0a5fb8', textShadowColor: '#ffffff', textShadowOffset: { width: 0, height: 1 } },
});
