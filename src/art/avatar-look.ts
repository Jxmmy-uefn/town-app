import type { BuddyLook } from '@/art/buddy';
import { catalogItem } from '@/constants/items';
import type { Avatar } from '@/lib/game-store';

/** Turns a saved avatar (body color, free picks and worn shop clothes) into what to draw. */
export function avatarLook(avatar: Avatar): BuddyLook {
  const look: BuddyLook = {
    body: avatar.skin,
    face: avatar.face ?? 'happy',
    top: avatar.top ?? 'graphic',
    topC: avatar.shirtColor,
    extra: avatar.extra ?? 'none',
    extraC: avatar.extraColor ?? '#e6eef6',
  };
  const shirt = avatar.shirt ? catalogItem(avatar.shirt)?.art : undefined;
  if (shirt?.top) {
    look.top = shirt.top;
    look.topC = shirt.color;
    look.topC2 = shirt.color2;
  }
  const hat = avatar.hat ? catalogItem(avatar.hat)?.art : undefined;
  if (hat?.hat) {
    look.hat = hat.hat;
    look.hatC = hat.color;
  }
  const shoes = avatar.shoes ? catalogItem(avatar.shoes)?.art : undefined;
  if (shoes?.shoes) {
    look.shoes = shoes.shoes;
    look.shoesC = shoes.color;
  }
  return look;
}
