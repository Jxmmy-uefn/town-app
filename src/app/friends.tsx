import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Chip, ErrorText, LinkRow, Note, Panel, PlayerRow, SocialScreen } from '@/components/social-ui';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { DEMO_NEIGHBORS } from '@/lib/social-logic';
import { useSocial } from '@/lib/social';

export default function FriendsScreen() {
  const { friends, act, demo, alerts } = useSocial();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const incoming = friends.filter((f) => f.status === 'incoming');
  const outgoing = friends.filter((f) => f.status === 'outgoing');
  const accepted = friends.filter((f) => f.status === 'friend');

  async function add() {
    setNote(null);
    let result: string | undefined;
    const err = await act(async (b) => {
      result = await b.sendFriendRequest(name);
    });
    setError(err);
    if (err) return;
    setName('');
    setNote(
      result === 'accepted'
        ? "You're friends now!"
        : result === 'already'
          ? 'Already on your list.'
          : 'Friend request sent!',
    );
  }

  return (
    <SocialScreen>
      <LinkRow href="/mailbox" label="📬 Mailbox" detail="Postcards from friends" count={alerts.postcards} />
      <LinkRow href="/duel" label="🫧 Games with friends" detail="Bubble Drop and Score Races" count={alerts.games} />

      <Panel title="Add a friend">
        <TextField
          label="Their username"
          value={name}
          onChangeText={setName}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {demo && <Note>Demo mode has pretend neighbors: {DEMO_NEIGHBORS.map((n) => n.username).join(', ')}.</Note>}
        <ErrorText>{error}</ErrorText>
        {note && <ThemedText>{note}</ThemedText>}
        <Button label="Send friend request" onPress={add} disabled={name.trim().length < 3} />
      </Panel>

      {incoming.length > 0 && (
        <Panel title={`Friend requests (${incoming.length})`}>
          {incoming.map((f) => (
            <PlayerRow
              key={f.id}
              player={f}
              href={`/player/${f.id}`}
              right={
                <>
                  <Chip label="Accept" tone="good" onPress={() => act((b) => b.answerFriendRequest(f.id, true))} />
                  <Chip label="No thanks" onPress={() => act((b) => b.answerFriendRequest(f.id, false))} />
                </>
              }
            />
          ))}
        </Panel>
      )}

      <Panel title={`Friends (${accepted.length})`}>
        {accepted.length === 0 && (
          <Note>No friends yet. Tap someone&apos;s buddy in town, or add them by name above.</Note>
        )}
        {accepted.map((f) => (
          <PlayerRow
            key={f.id}
            player={f}
            href={`/player/${f.id}`}
            right={
              <>
                <Chip label="Chat" onPress={() => router.push(`/chat/${f.id}`)} />
                <Chip label="Visit" onPress={() => router.push(`/visit/${f.id}`)} />
              </>
            }
          />
        ))}
      </Panel>

      {outgoing.length > 0 && (
        <Panel title="Waiting for an answer">
          {outgoing.map((f) => (
            <PlayerRow
              key={f.id}
              player={f}
              right={<Chip label="Cancel" onPress={() => act((b) => b.unfriend(f.id))} />}
            />
          ))}
        </Panel>
      )}
    </SocialScreen>
  );
}
