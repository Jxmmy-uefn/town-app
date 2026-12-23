/**
 * Where the town screen meets other players: a thin layer over live presence
 * (src/lib/presence.tsx), so the town only deals in its own room ids and shapes.
 */
import type { EmoteId } from '@/constants/chat-phrases';
import { useTownPresence, type TownBuddy } from '@/lib/presence';
import type { RoomId } from '@/town/rooms';

export type OtherBuddy = TownBuddy;

export type TownPresence = {
  others: OtherBuddy[];
  moveTo(x: number, y: number): void;
  /** Says a preset phrase. Resolves to an error to show (for example when muted), or null. */
  say(text: string): Promise<string | null>;
  emote(name: EmoteId): void;
};

export function useTownPresenceBridge(room: RoomId): TownPresence {
  return useTownPresence(`town:${room}`);
}
