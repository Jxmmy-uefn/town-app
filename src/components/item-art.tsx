import { useMemo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { iconSvg } from '@/art/icons-art';
import { itemSvg } from '@/art/items-art';

/** The glossy picture of a shop item. */
export function ItemArt({ slug, size = 48 }: { slug: string; size?: number }) {
  const xml = useMemo(() => itemSvg(slug), [slug]);
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
}

/** A glossy snack or minigame picture. */
export function IconArt({ id, size = 48 }: { id: string; size?: number }) {
  const xml = useMemo(() => iconSvg(id), [id]);
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
}
