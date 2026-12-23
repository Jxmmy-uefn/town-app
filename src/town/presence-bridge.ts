/**
 * Where the town screen meets other players. The friends-and-safety update fills
 * this in with live presence (src/lib/presence.tsx); until then the town shows no
 * other players and these calls do nothing.
 */
import type { Avatar } from '@/lib/game-store';
import type { RoomId } from '@/town/rooms';

export type OtherBuddy = {
  id: string;
  name: string;
  avatar: Avatar;
  /** Scene position, 640 x 360. */
  x: number;
  y: number;
  /** The phrase they last said, if it's still showing. */
  say?: string;
  /** The emote they last sent. */
  emote?: string;
};

export type TownPresence = {
  others: OtherBuddy[];
  moveTo(x: number, y: number): void;
  say(text: string): void;
  emote(name: string): void;
};

const NONE: OtherBuddy[] = [];

export function useTownPresenceBridge(room: RoomId): TownPresence {
  void room;
  return { others: NONE, moveTo: () => {}, say: () => {}, emote: () => {} };
}
