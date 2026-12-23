import { router } from 'expo-router';
import { useState } from 'react';

import { Chip, ChipRow, ErrorText, Note, Panel, PlayerRow, SocialScreen } from '@/components/social-ui';
import { ThemedText } from '@/components/themed-text';
import { DUEL_KINDS, duelKind, type DuelKind } from '@/lib/social-logic';
import { duelSummary } from '@/lib/duel-summary';
import { useSocial } from '@/lib/social';

export default function DuelHubScreen() {
  const { duels, friends, act } = useSocial();
  const [kind, setKind] = useState<DuelKind>('bubble-drop');
  const [error, setError] = useState<string | null>(null);
  const pals = friends.filter((f) => f.status === 'friend');
  const open = duels.filter((d) => d.status === 'invited' || d.status === 'playing');
  const over = duels.filter((d) => !open.includes(d)).slice(0, 15);

  return (
    <SocialScreen>
      <Panel title="Start a game">
        <ChipRow>
          {DUEL_KINDS.map((k) => (
            <Chip key={k.id} label={k.name} selected={kind === k.id} onPress={() => setKind(k.id)} />
          ))}
        </ChipRow>
        <Note>{duelKind(kind).blurb} Just for fun: no coins are won or lost.</Note>
        {pals.length === 0 && <Note>Add friends to challenge them.</Note>}
        <ChipRow>
          {pals.map((f) => (
            <Chip
              key={f.id}
              label={`Challenge ${f.username}`}
              onPress={async () =>
                setError(
                  await act(async (b) => {
                    const id = await b.challenge(f.id, kind);
                    router.push(`/duel/${id}`);
                  }),
                )
              }
            />
          ))}
        </ChipRow>
        <ErrorText>{error}</ErrorText>
      </Panel>

      <Panel title="Games going on">
        {open.length === 0 && <Note>No games right now.</Note>}
        {open.map((d) => (
          <PlayerRow
            key={d.id}
            player={d.opponent}
            href={`/duel/${d.id}`}
            right={
              <>
                <ThemedText type="small">{duelKind(d.kind).name}</ThemedText>
                <Chip
                  label={duelSummary(d)}
                  selected={d.me === 2 && d.status === 'invited'}
                  onPress={() => router.push(`/duel/${d.id}`)}
                />
              </>
            }
          />
        ))}
      </Panel>

      {over.length > 0 && (
        <Panel title="Finished">
          {over.map((d) => (
            <PlayerRow
              key={d.id}
              player={d.opponent}
              href={`/duel/${d.id}`}
              right={
                <ThemedText type="small">
                  {duelKind(d.kind).name} · {duelSummary(d)}
                </ThemedText>
              }
            />
          ))}
        </Panel>
      )}
    </SocialScreen>
  );
}
