import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Chip, ChipRow, ErrorText, LinkRow, Note, Panel, PlayerRow, SocialScreen } from '@/components/social-ui';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/lib/auth';
import { ROOM_VISITOR_OPTIONS } from '@/lib/social-logic';
import { useSocial } from '@/lib/social';

export default function SettingsScreen() {
  const { player, signOut } = useAuth();
  const { status, act, demo, isStaff, backend } = useSocial();
  const [blocked, setBlocked] = useState<Awaited<ReturnType<typeof backend.blocked>> | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <SocialScreen>
      <ThemedText type="smallBold">Signed in as {player?.username}</ThemedText>
      {status.mutedUntil && <Note>You&apos;re muted until {new Date(status.mutedUntil).toLocaleString()}.</Note>}

      <Panel title="Who can visit your room?">
        <ChipRow>
          {ROOM_VISITOR_OPTIONS.map((o) => (
            <Chip
              key={o.id}
              label={o.label}
              selected={status.roomVisitors === o.id}
              onPress={async () => setError(await act((b) => b.setRoomVisitors(o.id)))}
            />
          ))}
        </ChipRow>
        <Note>Rooms closed to visitors don&apos;t take part in Room of the Month.</Note>
      </Panel>

      <Panel title="Blocked players">
        {blocked === null ? (
          <Chip label="Show blocked players" onPress={async () => setBlocked(await backend.blocked())} />
        ) : blocked.length === 0 ? (
          <Note>You haven&apos;t blocked anyone.</Note>
        ) : (
          blocked.map((p) => (
            <PlayerRow
              key={p.id}
              player={p}
              right={
                <Chip
                  label="Unblock"
                  onPress={async () => {
                    setError(await act((b) => b.unblock(p.id)));
                    setBlocked(await backend.blocked());
                  }}
                />
              }
            />
          ))
        )}
      </Panel>

      <LinkRow href="/rules" label="Town Rules" />
      <LinkRow href="/privacy" label="Privacy Notice" />
      <LinkRow href="/terms" label="Terms of Use" />
      {isStaff && <LinkRow href="/mod" label="🛡️ Moderator Desk" detail={demo ? 'Demo preview' : undefined} />}

      <ErrorText>{error}</ErrorText>
      <Button label="Sign out" variant="secondary" onPress={signOut} />

      <Panel title="Delete account">
        <Note>
          {demo
            ? 'Erases everything demo mode saved on this phone: coins, items, room, stickers, pets and friends.'
            : 'Deletes your account and everything in it, for good: coins, items, room, friends, messages and postcards.'}
        </Note>
        {confirm ? (
          <>
            <ThemedText>Are you sure? This can&apos;t be undone.</ThemedText>
            <ChipRow>
              <Chip
                label="Yes, delete everything"
                tone="danger"
                onPress={async () => {
                  const err = await act((b) => b.deleteAccount());
                  if (err) return setError(err);
                  await signOut();
                  router.replace('/sign-in');
                }}
              />
              <Chip label="Keep my account" onPress={() => setConfirm(false)} />
            </ChipRow>
          </>
        ) : (
          <Chip label="Delete my account" tone="danger" onPress={() => setConfirm(true)} />
        )}
      </Panel>
    </SocialScreen>
  );
}
