import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/social-ui';
import { Spacing } from '@/constants/theme';

/** Preset phrase buttons. Players can only ever send phrases from a list like this. */
export function PhrasePicker({
  phrases,
  onPick,
  selected,
  disabled,
}: {
  phrases: readonly string[];
  onPick: (phrase: string) => void;
  selected?: string | null;
  disabled?: boolean;
}) {
  return (
    <View style={styles.wrap}>
      {phrases.map((p) => (
        <Chip key={p} label={p} selected={selected === p} disabled={disabled} onPress={() => onPick(p)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
