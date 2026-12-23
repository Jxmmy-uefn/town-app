import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { buddySvg, type BuddyLook } from '@/art/buddy';
import { emoteIcon, fxIcon } from '@/art/emotes';
import type { Frame, Particle, Visual } from '@/town/engine';
import { depthScale } from '@/town/rooms';

/** Where the feet sit in the buddy picture: 157 + 18 of 186 units down. */
const FEET = 175 / 186;
const BOX_W = 120;
const BOX_H = 186;

export type ActorHooks = {
  frame: SharedValue<Frame>;
  onVisual: (v: Visual) => void;
  onParticle: (p: Particle) => void;
};

type Props = {
  id: string;
  name: string;
  look: BuddyLook;
  isMe: boolean;
  /** Screen pixels per scene unit. */
  k: number;
  initial: Frame;
  initialVisual: Visual;
  register: (id: string, hooks: ActorHooks | null) => void;
};

function ParticleView({ p, k, s, onDone }: { p: Particle; k: number; s: number; onDone: () => void }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: p.life * 1000, easing: Easing.linear });
    const id = setTimeout(onDone, p.life * 1000 + 50);
    return () => clearTimeout(id);
  }, [onDone, p.life, t]);
  const style = useAnimatedStyle(() => {
    const e = t.value * p.life;
    const x = p.x + p.vx * e;
    const y = p.y + p.vy * e + 0.5 * p.g * e * e;
    const grow = p.kind === 'sparkle' ? 0.5 + Math.sin(t.value * Math.PI) * 0.9 : p.kind === 'tear' ? 1 : 0.6 + t.value * 0.9;
    return {
      opacity: 1 - t.value * t.value,
      transform: [{ translateX: x * s * k - 8 * k }, { translateY: y * s * k - 8 * k }, { scale: grow }],
    };
  });
  const xml = useMemo(() => fxIcon(p.kind), [p.kind]);
  return (
    <Animated.View style={[styles.particle, { width: 16 * k, height: 16 * k }, style]} pointerEvents="none">
      <SvgXml xml={xml} width="100%" height="100%" />
    </Animated.View>
  );
}

function BubbleView({ text, k }: { text: string; k: number }) {
  if (text.startsWith('@')) {
    const size = 34 * k;
    return (
      <View style={[styles.iconBubble, { width: size, height: size, borderRadius: size / 2 }]}>
        <SvgXml xml={emoteIcon(text.slice(1))} width={size * 0.72} height={size * 0.72} />
        <View style={[styles.tail, { bottom: -5 }]} />
      </View>
    );
  }
  return (
    <View style={[styles.textBubble, { paddingHorizontal: 9 * k, paddingVertical: 4 * k, borderRadius: 12 * k }]}>
      <Text style={[styles.bubbleText, { fontSize: Math.max(11, 12 * k) }]} numberOfLines={2}>
        {text}
      </Text>
      <View style={[styles.tail, { bottom: -5 }]} />
    </View>
  );
}

/** One buddy in the town, moved every frame by the engine without re-rendering React. */
export const ActorView = memo(function ActorView({ id, name, look, isMe, k, initial, initialVisual, register }: Props) {
  const frame = useSharedValue<Frame>(initial);
  const [visual, setVisual] = useState<Visual>(initialVisual);
  const [particles, setParticles] = useState<{ p: Particle; s: number }[]>([]);

  useEffect(() => {
    register(id, {
      frame,
      onVisual: setVisual,
      onParticle: (p) => setParticles((list) => (list.length > 24 ? list : [...list, { p, s: depthScale(frame.value.y) }])),
    });
    return () => register(id, null);
  }, [frame, id, register]);

  const xml = useMemo(() => buddySvg(look, { pose: visual.pose, face: visual.face, blink: visual.blink }), [look, visual.pose, visual.face, visual.blink]);

  const outer = useAnimatedStyle(() => ({ transform: [{ translateX: frame.value.x * k }, { translateY: frame.value.y * k }] }));
  const body = useAnimatedStyle(() => {
    const f = frame.value;
    const s = depthScale(f.y);
    const lift = (f.lift * s) / 0.6;
    const h = f.piv * 157 * s;
    return {
      transform: [
        { translateX: f.dx * k },
        { translateY: lift * k },
        { translateY: -h * k },
        { rotate: `${f.rot}deg` },
        { translateY: h * k },
        { scaleX: f.face * s * f.sx },
        { scaleY: s * f.sy },
      ],
    };
  });
  const shadow = useAnimatedStyle(() => {
    const f = frame.value;
    const s = depthScale(f.y) / 0.6;
    const sh = Math.max(0.45, 1 + ((f.lift * depthScale(f.y)) / 0.6) / 70);
    return { transform: [{ scaleX: s * sh * Math.abs(f.sx) }, { scaleY: s * sh }] };
  });
  const bubble = useAnimatedStyle(() => {
    const f = frame.value;
    const s = depthScale(f.y);
    return { transform: [{ translateY: ((f.lift * s) / 0.6 - 150 * s * f.sy - 8) * k }] };
  });

  return (
    <Animated.View style={[styles.actor, outer]} pointerEvents="none">
      <Animated.View style={[styles.shadow, { width: 52 * k, height: 11 * k, left: -26 * k, top: -4.5 * k, borderRadius: 26 * k }, shadow]} />
      <Animated.View
        style={[
          styles.body,
          { width: BOX_W * k, height: BOX_H * k, left: -(BOX_W / 2) * k, top: -FEET * BOX_H * k, transformOrigin: ['50%', `${FEET * 100}%`, 0] },
          body,
        ]}>
        <SvgXml xml={xml} width="100%" height="100%" />
      </Animated.View>
      {particles.map(({ p, s }) => (
        <ParticleView key={p.id} p={p} k={k} s={s} onDone={() => setParticles((list) => list.filter((q) => q.p.id !== p.id))} />
      ))}
      <View style={[styles.tagWrap, { top: 4 * k }]}>
        <View style={[styles.tag, isMe && styles.tagMe]}>
          <Text style={[styles.tagText, { fontSize: Math.max(9, 9.5 * k) }]} numberOfLines={1}>
            {name}
          </Text>
        </View>
      </View>
      {visual.bubble && (
        <Animated.View style={[styles.bubbleWrap, bubble]}>
          <BubbleView text={visual.bubble} k={k} />
        </Animated.View>
      )}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  actor: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'visible' },
  body: { position: 'absolute' },
  shadow: { position: 'absolute', backgroundColor: '#00000030' },
  particle: { position: 'absolute', left: 0, top: 0 },
  tagWrap: { position: 'absolute', left: -60, width: 120, alignItems: 'center' },
  tag: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: 8, backgroundColor: '#001e4673', borderWidth: 1, borderColor: '#ffffff' },
  tagMe: { backgroundColor: '#2a9cff' },
  tagText: { color: '#ffffff', fontWeight: 600 },
  bubbleWrap: { position: 'absolute', left: -110, width: 220, top: 0, alignItems: 'center', justifyContent: 'flex-end', height: 0, overflow: 'visible' },
  textBubble: { position: 'absolute', bottom: 0, backgroundColor: '#ffffff', borderWidth: 1.4, borderColor: '#9fc8ea', maxWidth: 200, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, elevation: 3 },
  bubbleText: { color: '#14304d', textAlign: 'center' },
  iconBubble: { position: 'absolute', bottom: 0, backgroundColor: '#ffffff', borderWidth: 1.4, borderColor: '#9fc8ea', alignItems: 'center', justifyContent: 'center' },
  tail: { position: 'absolute', alignSelf: 'center', width: 10, height: 10, backgroundColor: '#ffffff', borderRightWidth: 1.4, borderBottomWidth: 1.4, borderColor: '#9fc8ea', transform: [{ rotate: '45deg' }] },
});
