import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AvatarFigure } from '@/components/avatar-figure';
import { Button } from '@/components/button';
import { Chip, ChipRow, DemoBadge, ErrorText, Note, Panel, SocialScreen } from '@/components/social-ui';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { DUEL_KINDS } from '@/lib/social-logic';
import { useSocial, useSocialData } from '@/lib/social';

/** Opens when you tap another player's buddy: friend, visit, mail, play, report or block. */
export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { player: me } = useAuth();
  const { friends, blockedIds, act } = useSocial();
  const { data: player, loading } = useSocialData((b) => b.player(id), [id]);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  if (loading) return <SocialScreen>{null}</SocialScreen>;
  if (!player) {
    return (
      <SocialScreen>
        <Note>This player isn&apos;t around any more.</Note>
      </SocialScreen>
    );
  }
  if (player.id === me?.id) {
    router.replace('/settings');
    return null;
  }

  const link = friends.find((f) => f.id === player.id);
  const isFriend = link?.status === 'friend';
  const blocked = blockedIds.has(player.id);

  async function run(fn: Parameters<typeof act>[0], done?: string) {
    setNote(null);
    const err = await act(fn);
    setError(err);
    if (!err && done) setNote(done);
  }

  return (
    <SocialScreen>
      <Stack.Screen options={{ title: player.username }} />
      <View style={styles.top}>
        <AvatarFigure avatar={player.avatar} size={110} />
        <View style={styles.name}>
          <ThemedText type="subtitle">{player.username}</ThemedText>
          {player.demo && <DemoBadge />}
          <Note>
            {blocked
              ? 'Blocked'
              : isFriend
                ? 'Your friend'
                : link?.status === 'outgoing'
                  ? 'Friend request sent'
                  : link?.status === 'incoming'
                    ? 'Wants to be your friend'
                    : 'Neighbor'}
          </Note>
        </View>
      </View>

      <ErrorText>{error}</ErrorText>
      {note && <ThemedText>{note}</ThemedText>}

      {blocked ? (
        <Button label="Unblock" variant="secondary" onPress={() => run((b) => b.unblock(player.id), 'Unblocked.')} />
      ) : (
        <>
          {!link && (
            <Button
              label="Add friend"
              onPress={() => run((b) => b.sendFriendRequest(player.username), 'Friend request sent!')}
            />
          )}
          {link?.status === 'incoming' && (
            <Button label="Accept friend request" onPress={() => run((b) => b.answerFriendRequest(player.id, true))} />
          )}
          <Button label="Visit their room" variant="secondary" onPress={() => router.push(`/visit/${player.id}`)} />
          {isFriend && (
            <>
              <Button label="Chat" variant="secondary" onPress={() => router.push(`/chat/${player.id}`)} />
              <Button
                label="Send a postcard"
                variant="secondary"
                onPress={() => router.push({ pathname: '/mailbox', params: { to: player.id } })}
              />
              <Panel title="Challenge to a game">
                <ChipRow>
                  {DUEL_KINDS.map((kind) => (
                    <Chip
                      key={kind.id}
                      label={kind.name}
                      onPress={async () => {
                        setError(null);
                        const err = await act(async (b) => {
                          const duelId = await b.challenge(player.id, kind.id);
                          router.push(`/duel/${duelId}`);
                        });
                        setError(err);
                      }}
                    />
                  ))}
                </ChipRow>
              </Panel>
            </>
          )}
        </>
      )}

      <Panel title="Safety">
        <Note>Reports go to the town moderators. Blocking hides this player from you and stops all contact.</Note>
        <ChipRow>
          <Chip
            label="Report"
            tone="danger"
            onPress={() =>
              router.push({ pathname: '/report', params: { userId: player.id, name: player.username, kind: 'player' } })
            }
          />
          {!blocked && <Chip label="Block" tone="danger" onPress={() => run((b) => b.block(player.id), 'Blocked.')} />}
          {isFriend && (
            <Chip label="Unfriend" onPress={() => run((b) => b.unfriend(player.id), 'Removed from friends.')} />
          )}
        </ChipRow>
      </Panel>
    </SocialScreen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  name: { flex: 1, gap: Spacing.one, alignItems: 'flex-start' },
});
