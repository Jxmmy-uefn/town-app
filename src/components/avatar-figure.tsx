import { useMemo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { avatarLook } from '@/art/avatar-look';
import { buddySvg, type ArmPose, type BuddyLook, type FaceId } from '@/art/buddy';
import type { Avatar } from '@/lib/game-store';

type BuddyProps = { look: BuddyLook; size?: number; pose?: ArmPose; face?: FaceId; blink?: boolean; disc?: boolean };

/** A glossy buddy picture. `size` is its height. */
export function Buddy({ look, size = 120, pose, face, blink, disc }: BuddyProps) {
  const xml = useMemo(() => buddySvg(look, { pose, face, blink, disc }), [look, pose, face, blink, disc]);
  return (
    <View style={{ width: (size * 120) / 186, height: size }}>
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
}

/** The player's own buddy, wearing what they picked. */
export function AvatarFigure({ avatar, size = 120, pose, disc }: { avatar: Avatar; size?: number; pose?: ArmPose; disc?: boolean }) {
  const look = useMemo(() => avatarLook(avatar), [avatar]);
  return <Buddy look={look} size={size} pose={pose} disc={disc} />;
}
