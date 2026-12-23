/** The glass taskbar, its pop-up menus and the windows that open over the town. */
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { emoteIcon, orbIcon } from '@/art/emotes';
import { TIME_NAMES, type TimeOfDay } from '@/art/flavors';
import { GlassWindow, GlossButton } from '@/components/aero';
import { useTheme } from '@/hooks/use-theme';
import { CHAT_PHRASES, FEELING_IDS, MOVE_IDS, type EmoteId } from '@/constants/chat-phrases';
import { FEEL, MOVES } from '@/town/moves';
import { townMapSvg } from '@/art/town-art';
import { MAP_SPOTS, ROOM_ORDER, ROOMS, type RoomId } from '@/town/rooms';

export const TASKBAR_H = 46;

function TaskButton({ icon, label, onPress, active, compact }: { icon: ReactNode; label: string; onPress: () => void; active?: boolean; compact?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: active }} onPress={onPress} style={[styles.tbtn, active && styles.tbtnOn]}>
      {icon}
      {!compact && <Text style={styles.tbtnText}>{label}</Text>}
    </Pressable>
  );
}

type TaskbarProps = {
  /** New friend requests, postcards and games, shown on the orb. */
  badge?: number;
  open: string | null;
  onToggle: (menu: 'start' | 'chat' | 'emotes') => void;
  onWave: () => void;
  coins: number;
  clock: string;
  time: TimeOfDay;
  food: ReactNode;
  compact: boolean;
  padLeft: number;
  padRight: number;
};

export function Taskbar({ badge = 0, open, onToggle, onWave, coins, clock, time, food, compact, padLeft, padRight }: TaskbarProps) {
  return (
    <LinearGradient colors={['#3c648cc0', '#142d4be0', '#0a1c32f2']} locations={[0, 0.45, 1]} style={[styles.taskbar, { paddingLeft: 4 + padLeft, paddingRight: 8 + padRight }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Start menu and town map" accessibilityState={{ expanded: open === 'start' }} onPress={() => onToggle('start')}>
        <LinearGradient colors={['#bff6ff', '#2aa8f0', '#0a5fc8', '#062e6a']} locations={[0, 0.38, 0.7, 1]} style={[styles.orb, open === 'start' && styles.orbOn]}>
          <SvgXml xml={orbIcon()} width={22} height={22} />
        </LinearGradient>
        {badge > 0 && (
          <View style={styles.badge} accessibilityLabel={`${badge} new`}>
            <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        )}
      </Pressable>
      <TaskButton icon={<Text style={styles.tIcon}>💬</Text>} label="Chat" onPress={() => onToggle('chat')} active={open === 'chat'} compact={compact} />
      <TaskButton icon={<SvgXml xml={emoteIcon('smile')} width={18} height={18} />} label="Emotes" onPress={() => onToggle('emotes')} active={open === 'emotes'} compact={compact} />
      <TaskButton icon={<SvgXml xml={emoteIcon('wave')} width={18} height={18} />} label="Wave" onPress={onWave} compact={compact} />
      <View style={styles.tray}>
        {food}
        <View style={styles.coins} accessibilityLabel={`${coins} coins`}>
          <LinearGradient colors={['#fffbd0', '#ffc400', '#d98e00']} style={styles.coin} />
          <Text style={styles.trayText}>{coins.toLocaleString()}</Text>
        </View>
        <View>
          <Text style={[styles.trayText, styles.clock]}>{clock}</Text>
          <Text style={[styles.trayText, styles.clockSub]}>{TIME_NAMES[time]}</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

/** A start-menu style pop-up above the taskbar. */
export function PopMenu({ title, children, wide, left = 6 }: { title: string; children: ReactNode; wide?: boolean; left?: number }) {
  return (
    <View style={[styles.pop, wide && styles.popWide, { left }]}>
      <LinearGradient colors={['#28466ed0', '#0f233ce6']} style={StyleSheet.absoluteFill} />
      <Text style={styles.popTitle}>{title}</Text>
      {children}
    </View>
  );
}

export function ChatMenu({ onSay, left }: { onSay: (text: string) => void; left?: number }) {
  return (
    <PopMenu title="Quick chat" left={left}>
      <ScrollView style={styles.list} contentContainerStyle={styles.listInner}>
        {CHAT_PHRASES.map((t) => (
          <Pressable key={t} accessibilityRole="button" onPress={() => onSay(t)} style={({ pressed }) => [styles.listItem, pressed && styles.listItemOn]}>
            <Text style={styles.listText}>{t}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </PopMenu>
  );
}

function EmoteGrid({ ids, names, onPick }: { ids: readonly EmoteId[]; names: Record<string, { name: string }>; onPick: (id: EmoteId) => void }) {
  return (
    <View style={styles.emos}>
      {ids.map((id) => (
        <Pressable key={id} accessibilityRole="button" accessibilityLabel={names[id].name} onPress={() => onPick(id)} style={({ pressed }) => [styles.emo, pressed && styles.listItemOn]}>
          <SvgXml xml={emoteIcon(id)} width={24} height={24} />
          <Text style={styles.emoText} numberOfLines={1}>
            {names[id].name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function EmoteMenu({ onPick, left }: { onPick: (id: EmoteId) => void; left?: number }) {
  return (
    <PopMenu title="Feelings" wide left={left}>
      <EmoteGrid ids={FEELING_IDS} names={FEEL} onPick={onPick} />
      <Text style={styles.popTitle}>Moves</Text>
      <EmoteGrid ids={MOVE_IDS} names={MOVES} onPick={onPick} />
    </PopMenu>
  );
}

export type StartItem = { label: string; sub?: string; onPress: () => void };

const MAP_XML = townMapSvg(MAP_SPOTS);
const NODE_COLORS = ['#16b8c8', '#2a9cff', '#9b5de5', '#4cc21d', '#ff9a1f', '#ff5fa2', '#ffc61a', '#2fae4f', '#e0402c', '#5a6b8c'];

/** The start menu: shortcuts on the left, the town map on the right. */
export function StartMenu({ items, here, onTravel, left }: { items: StartItem[]; here: RoomId; onTravel: (room: RoomId) => void; left?: number }) {
  return (
    <View style={[styles.pop, styles.start, { left }]}>
      <LinearGradient colors={['#28466ed0', '#0f233ce6']} style={StyleSheet.absoluteFill} />
      <View style={styles.startCols}>
        <ScrollView style={[styles.list, styles.startList]} contentContainerStyle={styles.listInner}>
          {items.map((it) => (
            <Pressable key={it.label} accessibilityRole="button" onPress={it.onPress} style={({ pressed }) => [styles.listItem, pressed && styles.listItemOn]}>
              <Text style={styles.listText}>{it.label}</Text>
              {it.sub && <Text style={styles.listSub}>{it.sub}</Text>}
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.mapBox}>
          <Text style={styles.popTitle}>Town map: from the beach to the mountain</Text>
          <View style={styles.map}>
            <SvgXml xml={MAP_XML} width="100%" height="100%" style={StyleSheet.absoluteFill} />
            {ROOM_ORDER.map((id, i) => {
              const spot = MAP_SPOTS[id];
              const col = NODE_COLORS[i % NODE_COLORS.length];
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={`${ROOMS[id].name}${id === here ? ', you are here' : ''}`}
                  onPress={() => onTravel(id)}
                  hitSlop={4}
                  style={[styles.node, { left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }]}>
                  <LinearGradient colors={[col + '99', col, col]} style={[styles.nodeDot, id === here && styles.nodeHere]}>
                    <View style={styles.nodeShine} />
                  </LinearGradient>
                  <Text style={[styles.nodeName, id === here && styles.nodeNameHere]} numberOfLines={1}>
                    {id === here ? '★ ' : ''}
                    {ROOMS[id].name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

/** The window that opens when you walk into a building. */
export function PlaceWindow({ title, text, actions, onClose, children }: { title: string; text: string; actions: { label: string; onPress?: () => void }[]; onClose: () => void; children?: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Walk out" />
      <GlassWindow title={title} onClose={onClose} closeLabel="Walk out" style={styles.placeWin}>
        <ScrollView contentContainerStyle={styles.placeBody}>
          <Text style={[styles.placeText, { color: theme.text }]}>{text}</Text>
          {children}
          <View style={styles.acts}>
            {actions.map((a, i) => (
              <GlossButton key={a.label} label={a.onPress ? a.label : `${a.label} (soon)`} small color={i === 0 ? 'blue' : 'green'} disabled={!a.onPress} onPress={a.onPress} style={styles.act} />
            ))}
            <GlossButton label="Walk out" small color="#8a97a8" onPress={onClose} style={styles.act} />
          </View>
        </ScrollView>
      </GlassWindow>
    </View>
  );
}

/** The balloon tip that pops up from the tray. */
export function Balloon({ title, body, onClose, right }: { title: string; body: string; onClose: () => void; right: number }) {
  return (
    <View style={[styles.balloon, { right }]} accessibilityLiveRegion="polite">
      <Pressable accessibilityRole="button" accessibilityLabel="Close tip" onPress={onClose} style={styles.balloonX} hitSlop={8}>
        <Text style={styles.balloonXText}>✕</Text>
      </Pressable>
      <Text style={styles.balloonTitle}>{title}</Text>
      <Text style={styles.balloonBody}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  taskbar: { height: TASKBAR_H, flexDirection: 'row', alignItems: 'center', gap: 4, borderTopWidth: 1, borderTopColor: '#ffffff59' },
  orb: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#000000aa', marginRight: 4 },
  badge: { position: 'absolute', top: -3, right: 0, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: '#e0402c', borderWidth: 1.5, borderColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#ffffff', fontSize: 11, fontWeight: 800 },
  orbOn: { shadowColor: '#8ce6ff', shadowOpacity: 1, shadowRadius: 10, elevation: 8, borderColor: '#bff6ff' },
  tbtn: { height: 34, paddingHorizontal: 10, borderRadius: 4, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: 'transparent' },
  tbtnOn: { borderColor: '#ffffff66', backgroundColor: '#8cdcff40' },
  tbtnText: { color: '#ffffff', fontSize: 13, textShadowColor: '#000000aa', textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } },
  tIcon: { fontSize: 15 },
  tray: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 10, borderLeftWidth: 1, borderLeftColor: '#ffffff2e' },
  coins: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  coin: { width: 16, height: 16, borderRadius: 8 },
  trayText: { color: '#ffffff', fontSize: 12, fontVariant: ['tabular-nums'] },
  clock: { textAlign: 'right' },
  clockSub: { textAlign: 'right', fontSize: 10, color: '#cfe8ff' },
  pop: { position: 'absolute', bottom: TASKBAR_H + 4, width: 260, maxHeight: 290, borderRadius: 8, padding: 6, borderWidth: 1, borderColor: '#000000aa', overflow: 'hidden', zIndex: 20 },
  popWide: { width: 420, maxHeight: 320 },
  popTitle: { color: '#cfe8ff', fontSize: 13, marginHorizontal: 8, marginVertical: 4 },
  list: { backgroundColor: '#fffffff2', borderRadius: 4, flexGrow: 0 },
  listInner: { padding: 4, gap: 2 },
  listItem: { paddingVertical: 7, paddingHorizontal: 10, borderRadius: 3, borderWidth: 1, borderColor: 'transparent' },
  listItemOn: { borderColor: '#7da2ce', backgroundColor: '#dcebfc' },
  listText: { color: '#14304d', fontSize: 14 },
  listSub: { color: '#4a6480', fontSize: 11 },
  emos: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#fffffff2', borderRadius: 4, padding: 4, gap: 2 },
  emo: { width: 62, alignItems: 'center', paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: 'transparent' },
  emoText: { fontSize: 10, color: '#14304d' },
  start: { width: 540, maxHeight: 300 },
  startCols: { flexDirection: 'row', gap: 6 },
  startList: { width: 190, maxHeight: 284 },
  mapBox: { flex: 1 },
  map: { borderRadius: 8, overflow: 'hidden', aspectRatio: 2, width: '100%' },
  node: { position: 'absolute', width: 70, marginLeft: -35, marginTop: -9, alignItems: 'center' },
  nodeDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#ffffff' },
  nodeHere: { borderColor: '#ffd23f', borderWidth: 3 },
  nodeShine: { position: 'absolute', top: 2, left: 3, width: 8, height: 5, borderRadius: 3, backgroundColor: '#ffffff99' },
  nodeName: { fontSize: 9, fontWeight: 700, color: '#14304d', textAlign: 'center', marginTop: 1, paddingHorizontal: 3, borderRadius: 4, backgroundColor: '#ffffffcc', overflow: 'hidden' },
  nodeNameHere: { backgroundColor: '#ffd23f' },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: TASKBAR_H, alignItems: 'center', justifyContent: 'center', padding: 8, backgroundColor: '#00143230', zIndex: 30 },
  placeWin: { width: 460, maxWidth: '100%', maxHeight: '100%' },
  placeBody: { gap: 10 },
  placeText: { color: '#14304d', fontSize: 15 },
  acts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  act: { alignSelf: 'auto' },
  balloon: { position: 'absolute', top: 48, width: 270, padding: 10, paddingRight: 30, borderRadius: 6, backgroundColor: '#f4f8fd', borderWidth: 1, borderColor: '#6f8db0', zIndex: 15, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
  balloonX: { position: 'absolute', right: 6, top: 4, width: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
  balloonXText: { color: '#556677' },
  balloonTitle: { color: '#14304d', fontWeight: 700, fontSize: 13 },
  balloonBody: { color: '#14304d', fontSize: 13 },
  balloonTail: { position: 'absolute', right: 46, bottom: -8, width: 14, height: 14, backgroundColor: '#f4f8fd', borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#6f8db0', transform: [{ rotate: '45deg' }] },
});
