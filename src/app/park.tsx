import { Link } from 'expo-router';

import { Button } from '@/components/button';
import { PlaceScreen } from '@/components/place-screen';
import { LinkRow } from '@/components/social-ui';
import { ThemedText } from '@/components/themed-text';
import { useSocial } from '@/lib/social';

export default function ParkScreen() {
  const { alerts } = useSocial();
  return (
    <PlaceScreen title="Park" color="#5DB37E" visit="visit:park">
      <ThemedText>Meet friends, swap postcards and play games together.</ThemedText>
      <LinkRow href="/friends" label="👫 Friends" detail="Add friends, answer requests, chat" count={alerts.requests} />
      <LinkRow href="/mailbox" label="📬 Mailbox" detail="Send and get postcards" count={alerts.postcards} />
      <LinkRow href="/duel" label="🫧 Games with Friends" detail="Bubble Drop and Score Races" count={alerts.games} />
      <LinkRow href="/room-of-the-month" label="🏆 Room of the Month" detail="Visit rooms and give sparkles" />
      <Link href="/settings" asChild>
        <Button label="Settings & Safety" variant="secondary" />
      </Link>
    </PlaceScreen>
  );
}
