import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { postcardDesign } from '@/lib/social-logic';

/** A postcard: a glossy two-tone picture side with the message and who it's from. */
export function PostcardView({ design, line, from, to }: { design: string; line: string; from?: string; to?: string }) {
  const d = postcardDesign(design);
  return (
    <View style={[styles.card, { backgroundColor: d.colors[1] }]}>
      <View style={[styles.top, { backgroundColor: d.colors[0] }]} />
      <View style={styles.shine} />
      <Text style={styles.emoji}>{d.emoji}</Text>
      <View style={styles.paper}>
        <Text style={styles.line}>{line}</Text>
        {from && <Text style={styles.sig}>From {from}</Text>}
        {to && <Text style={styles.sig}>To {to}</Text>}
      </View>
      <View style={styles.stamp}>
        <Text style={styles.stampText}>{d.emoji}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Spacing.three,
    overflow: 'hidden',
    aspectRatio: 1.6,
    padding: Spacing.three,
    justifyContent: 'flex-end',
  },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '55%',
    borderBottomLeftRadius: 200,
    borderBottomRightRadius: 40,
  },
  shine: { position: 'absolute', top: 0, left: 0, right: 0, height: '30%', backgroundColor: '#FFFFFF44' },
  emoji: { position: 'absolute', top: Spacing.three, left: Spacing.three, fontSize: 54 },
  paper: { backgroundColor: '#FFFFFFE6', borderRadius: Spacing.two, padding: Spacing.two, alignSelf: 'stretch' },
  line: { fontSize: 17, fontWeight: 800, color: '#1B2A3A' },
  sig: { fontSize: 13, fontWeight: 600, color: '#4A5A6A' },
  stamp: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.three,
    width: 44,
    height: 52,
    backgroundColor: '#fff',
    borderRadius: 4,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#C9D6E3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampText: { fontSize: 24 },
});
