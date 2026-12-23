import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { PhrasePicker } from '@/components/phrase-picker';
import { PostcardView } from '@/components/postcard-view';
import { Chip, ChipRow, ErrorText, Note, Panel, SocialScreen } from '@/components/social-ui';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { POSTCARD_DESIGNS, POSTCARD_LINES, POSTCARDS_PER_DAY } from '@/lib/social-logic';
import { useSocial } from '@/lib/social';

type Tab = 'inbox' | 'write' | 'sent';

export default function MailboxScreen() {
  const params = useLocalSearchParams<{ to?: string }>();
  const { postcards, friends, act, alerts, status } = useSocial();
  const [tab, setTab] = useState<Tab>(params.to ? 'write' : 'inbox');
  const [to, setTo] = useState<string | null>(params.to ?? null);
  const [design, setDesign] = useState<string>(POSTCARD_DESIGNS[0].id);
  const [line, setLine] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sentNote, setSentNote] = useState<string | null>(null);

  const pals = friends.filter((f) => f.status === 'friend');
  const inbox = postcards.filter((p) => !p.fromMe);
  const sent = postcards.filter((p) => p.fromMe);

  // Opening the inbox reads your new postcards.
  useEffect(() => {
    if (tab === 'inbox' && alerts.postcards > 0) act((b) => b.markPostcardsRead());
  }, [tab, alerts.postcards, act]);

  async function send() {
    if (!to || !line) return;
    const err = await act((b) => b.sendPostcard(to, design, line));
    setError(err);
    if (!err) {
      setSentNote(`Sent to ${pals.find((p) => p.id === to)?.username}!`);
      setLine(null);
    }
  }

  return (
    <SocialScreen>
      <ChipRow>
        <Chip
          label={`Inbox${alerts.postcards ? ` (${alerts.postcards} new)` : ''}`}
          selected={tab === 'inbox'}
          onPress={() => setTab('inbox')}
        />
        <Chip label="Write a postcard" selected={tab === 'write'} onPress={() => setTab('write')} />
        <Chip label="Sent" selected={tab === 'sent'} onPress={() => setTab('sent')} />
      </ChipRow>

      {tab === 'inbox' && (
        <>
          {inbox.length === 0 && <Note>No postcards yet. Send one to a friend and they might write back!</Note>}
          {inbox.map((p) => (
            <View key={p.id} style={styles.item}>
              <PostcardView design={p.design} line={p.line} from={p.from.username} />
              <ChipRow>
                <Chip
                  label="Write back"
                  onPress={() => {
                    setTo(p.from.id);
                    setTab('write');
                  }}
                />
                <Chip label="Throw away" onPress={() => act((b) => b.deletePostcard(p.id))} />
                <Chip
                  label="Report"
                  tone="danger"
                  onPress={() =>
                    router.push({
                      pathname: '/report',
                      params: { userId: p.from.id, name: p.from.username, kind: 'postcard', targetId: p.id },
                    })
                  }
                />
              </ChipRow>
            </View>
          ))}
        </>
      )}

      {tab === 'write' && (
        <>
          {pals.length === 0 ? (
            <Note>Postcards go to friends. Add some friends first!</Note>
          ) : (
            <>
              <Panel title="1. Who is it for?">
                <ChipRow>
                  {pals.map((f) => (
                    <Chip key={f.id} label={f.username} selected={to === f.id} onPress={() => setTo(f.id)} />
                  ))}
                </ChipRow>
              </Panel>
              <Panel title="2. Pick a design">
                <ChipRow>
                  {POSTCARD_DESIGNS.map((d) => (
                    <Chip
                      key={d.id}
                      label={`${d.emoji} ${d.name}`}
                      selected={design === d.id}
                      onPress={() => setDesign(d.id)}
                    />
                  ))}
                </ChipRow>
              </Panel>
              <Panel title="3. Pick a message">
                <PhrasePicker phrases={POSTCARD_LINES} selected={line} onPick={setLine} />
              </Panel>
              <PostcardView
                design={design}
                line={line ?? 'Pick a message'}
                to={pals.find((p) => p.id === to)?.username}
              />
              {status.mutedUntil && <Note>You&apos;re muted for now, so postcards can&apos;t be sent.</Note>}
              <ErrorText>{error}</ErrorText>
              {sentNote && <ThemedText>{sentNote}</ThemedText>}
              <Button label="Send postcard" onPress={send} disabled={!to || !line} />
              <Note>You can send {POSTCARDS_PER_DAY} postcards a day.</Note>
            </>
          )}
        </>
      )}

      {tab === 'sent' && (
        <>
          {sent.length === 0 && <Note>Nothing sent yet.</Note>}
          {sent.map((p) => (
            <PostcardView key={p.id} design={p.design} line={p.line} to={p.to.username} />
          ))}
        </>
      )}
    </SocialScreen>
  );
}

const styles = StyleSheet.create({
  item: { gap: Spacing.two },
});
