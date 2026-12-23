import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { RoomView } from '@/components/room-view';
import { Chip, ChipRow, DemoBadge, ErrorText, Note, SocialScreen } from '@/components/social-ui';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/lib/auth';
import { SPARKLES_PER_DAY } from '@/lib/social-logic';
import { useSocial, useSocialData } from '@/lib/social';

/** Visiting another player's room: look around, leave a sparkle, or report it. */
export default function VisitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { player } = useAuth();
  const { act } = useSocial();
  const { data: room, loading, error: loadError } = useSocialData((b) => b.room(id), [id]);
  const [error, setError] = useState<string | null>(null);

  if (id === player?.id) {
    router.replace('/house');
    return null;
  }
  if (loading) return <SocialScreen>{null}</SocialScreen>;
  if (!room) {
    return (
      <SocialScreen>
        <Stack.Screen options={{ title: 'Room visit' }} />
        <ErrorText>{loadError}</ErrorText>
        <Note>This room is closed to visitors right now.</Note>
      </SocialScreen>
    );
  }

  return (
    <SocialScreen>
      <Stack.Screen options={{ title: `${room.owner.username}'s room` }} />
      <ThemedText type="smallBold">
        {room.owner.username}&apos;s room {room.owner.demo && <DemoBadge />}
      </ThemedText>
      <RoomView placements={room.placements} />
      {room.placements.length === 0 && <Note>Nothing here yet. Come back after they decorate!</Note>}
      <ErrorText>{error}</ErrorText>
      {room.sparkledThisMonth ? (
        <Note>✨ You sparkled this room this month. Sparkles pick the Room of the Month!</Note>
      ) : (
        <Button
          label="✨ Give this room a sparkle"
          onPress={async () => setError(await act((b) => b.sparkle(room.owner.id)))}
        />
      )}
      <Note>You can give {SPARKLES_PER_DAY} sparkles a day, one per room each month.</Note>
      <ChipRow>
        <Chip label="Their profile" onPress={() => router.push(`/player/${room.owner.id}`)} />
        <Chip label="Room of the Month" onPress={() => router.push('/room-of-the-month')} />
        <Chip
          label="Report room"
          tone="danger"
          onPress={() =>
            router.push({
              pathname: '/report',
              params: { userId: room.owner.id, name: room.owner.username, kind: 'house' },
            })
          }
        />
      </ChipRow>
    </SocialScreen>
  );
}
