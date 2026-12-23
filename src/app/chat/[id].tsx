import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PhrasePicker } from '@/components/phrase-picker';
import { ErrorText, Glass, Note, Panel, SocialScreen } from '@/components/social-ui';
import { Spacing } from '@/constants/theme';
import { CHAT_PHRASES } from '@/constants/chat-phrases';
import { useTheme } from '@/hooks/use-theme';
import { useSocial, useSocialData } from '@/lib/social';

/** Preset-phrase chat with one friend. Long-press their message to report it. */
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { friends, act, status } = useSocial();
  const friend = friends.find((f) => f.id === id && f.status === 'friend');
  const { data: lines, setData } = useSocialData((b) => b.chat(id), [id]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(text: string) {
    setBusy(true);
    const err = await act(async (b) => {
      await b.sendChat(id, text);
      setData(await b.chat(id));
    });
    setBusy(false);
    setError(err);
  }

  return (
    <SocialScreen>
      <Stack.Screen options={{ title: friend ? `Chat with ${friend.username}` : 'Chat' }} />
      {!friend && <Note>You can only chat with friends.</Note>}
      <View style={styles.log}>
        {(lines ?? []).length === 0 && <Note>Say hi! Chat uses friendly preset phrases only.</Note>}
        {(lines ?? []).map((line) => (
          <Pressable
            key={line.id}
            onLongPress={() =>
              !line.fromMe &&
              friend &&
              router.push({
                pathname: '/report',
                params: { userId: friend.id, name: friend.username, kind: 'message', targetId: line.id },
              })
            }
            style={[
              styles.bubble,
              line.fromMe ? styles.mine : [styles.theirs, { backgroundColor: theme.backgroundElement }],
            ]}>
            <Text style={[styles.text, line.fromMe ? styles.mineText : { color: theme.text }]}>{line.text}</Text>
          </Pressable>
        ))}
      </View>
      {status.mutedUntil && <Note>You&apos;re muted for now, so you can read but not send.</Note>}
      <ErrorText>{error}</ErrorText>
      {friend && (
        <Panel title="Say something">
          <PhrasePicker phrases={CHAT_PHRASES} onPick={send} disabled={busy} />
        </Panel>
      )}
      {friend && <Note>Long-press a message to report it.</Note>}
    </SocialScreen>
  );
}

const styles = StyleSheet.create({
  log: { gap: Spacing.two },
  bubble: { maxWidth: '80%', paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, borderRadius: 18 },
  mine: { alignSelf: 'flex-end', backgroundColor: Glass.accent },
  theirs: { alignSelf: 'flex-start' },
  text: { fontSize: 16, fontWeight: 600 },
  mineText: { color: '#fff' },
});
