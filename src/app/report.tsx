import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { ErrorText, Glass, Note, Panel, SocialScreen } from '@/components/social-ui';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { REPORT_CATEGORIES, type ReportCategory, type ReportKind } from '@/lib/social-logic';
import { useSocial } from '@/lib/social';

const KIND_LABELS: Record<ReportKind, string> = {
  player: 'this player',
  house: 'this room',
  message: 'this message',
  postcard: 'this postcard',
  'town-chat': 'what they said in town',
  username: 'this username',
};

export default function ReportScreen() {
  const params = useLocalSearchParams<{ userId: string; name: string; kind?: ReportKind; targetId?: string }>();
  const kind = params.kind ?? 'player';
  const { act } = useSocial();
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!category) return setError('Pick what happened.');
    setBusy(true);
    const err = await act(async (b) => {
      await b.report({ userId: params.userId, kind, targetId: params.targetId ?? null, category, details });
      if (alsoBlock) await b.block(params.userId);
    });
    setBusy(false);
    if (err) return setError(err);
    setSent(true);
  }

  if (sent) {
    return (
      <SocialScreen>
        <ThemedText type="subtitle">Thanks for telling us</ThemedText>
        <ThemedText>
          A moderator will look at your report.{' '}
          {alsoBlock ? `${params.name} is blocked, so they can't contact you.` : ''}
        </ThemedText>
        <Note>If someone is in danger, tell a trusted adult right away.</Note>
        <Button label="Done" onPress={() => router.back()} />
      </SocialScreen>
    );
  }

  return (
    <SocialScreen>
      <ThemedText type="subtitle">Report {params.name}</ThemedText>
      <Note>You&apos;re reporting {KIND_LABELS[kind]}. The other player won&apos;t know who reported them.</Note>
      <Panel title="What happened?">
        {REPORT_CATEGORIES.map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: category === c.id }}
            onPress={() => setCategory(c.id)}
            style={styles.option}>
            <View style={[styles.radio, category === c.id && styles.radioOn]} />
            <ThemedText style={styles.flex}>{c.label}</ThemedText>
          </Pressable>
        ))}
      </Panel>
      <TextField
        label="Anything else the moderators should know? (optional)"
        value={details}
        onChangeText={setDetails}
        maxLength={500}
        multiline
      />
      <Note>Only moderators read this. Don&apos;t include your own personal info.</Note>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: alsoBlock }}
        onPress={() => setAlsoBlock((b) => !b)}
        style={styles.option}>
        <View style={[styles.box, alsoBlock && styles.radioOn]}>{alsoBlock && <Text style={styles.tick}>✓</Text>}</View>
        <ThemedText style={styles.flex}>Also block {params.name}</ThemedText>
      </Pressable>
      <ErrorText>{error}</ErrorText>
      <Button label="Send report" onPress={send} disabled={busy} />
    </SocialScreen>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.one },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: Glass.accent },
  box: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Glass.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: Glass.accent },
  tick: { color: '#fff', fontWeight: 800, fontSize: 13 },
  flex: { flex: 1 },
});
