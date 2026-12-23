import { Modal, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Note } from '@/components/social-ui';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useSocial } from '@/lib/social';

const TITLES: Record<string, string> = {
  warn: 'A warning from the moderators',
  mute: "You've been muted",
  ban: 'Your account is suspended',
  rename: 'Your username was changed',
  'clear-room': 'Your room was cleared',
};

/** Shows moderator notices once, and the suspended screen for banned accounts. */
export function AccountNotices() {
  const { status, act } = useSocial();
  const { signOut } = useAuth();

  if (status.banned) {
    return (
      <Modal visible animationType="fade">
        <ThemedView style={styles.full}>
          <ThemedText type="subtitle">Account suspended</ThemedText>
          <ThemedText>This account broke the Town Rules and can&apos;t be used any more.</ThemedText>
          {status.notices
            .filter((n) => n.action === 'ban')
            .map((n) => (
              <Note key={n.id}>Reason: {n.reason}</Note>
            ))}
          <Button label="Sign out" onPress={signOut} />
        </ThemedView>
      </Modal>
    );
  }

  if (status.notices.length === 0) return null;
  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <ThemedView style={styles.card}>
          {status.notices.map((n) => (
            <View key={n.id} style={styles.notice}>
              <ThemedText type="smallBold">{TITLES[n.action] ?? 'A note from the moderators'}</ThemedText>
              <ThemedText>{n.reason}</ThemedText>
              {n.action === 'mute' && n.hours && (
                <Note>
                  For {n.hours} hour{n.hours > 1 ? 's' : ''}. You can still play games, shop and decorate.
                </Note>
              )}
            </View>
          ))}
          <Note>Please read the Town Rules at Town Hall. Thanks for keeping the town friendly.</Note>
          <Button label="OK, got it" onPress={() => act((b) => b.ackNotices())} />
        </ThemedView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  full: { flex: 1, justifyContent: 'center', padding: Spacing.four, gap: Spacing.three },
  backdrop: { flex: 1, backgroundColor: '#0008', justifyContent: 'center', padding: Spacing.four },
  card: { borderRadius: Spacing.three, padding: Spacing.four, gap: Spacing.three },
  notice: { gap: Spacing.one },
});
