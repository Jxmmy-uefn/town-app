import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AuthProvider, useAuth } from '@/lib/auth';
import { AccountNotices } from '@/components/account-notices';
import { GameProvider } from '@/lib/game-store';
import { SocialProvider } from '@/lib/social';
import { TownLifeProvider } from '@/lib/town-life';

SplashScreen.preventAutoHideAsync();

function RootStack() {
  const { loading, player } = useAuth();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <>
      <Stack>
        <Stack.Protected guard={!player} redirectTo="/">
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="sign-up" options={{ title: 'Create account' }} />
        </Stack.Protected>
        <Stack.Protected guard={!!player} redirectTo="/sign-in">
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="arcade" options={{ title: 'Arcade' }} />
          <Stack.Screen name="shop" options={{ title: 'Shop' }} />
          <Stack.Screen name="town-hall" options={{ title: 'Town Hall' }} />
          <Stack.Screen name="park" options={{ title: 'Park' }} />
          <Stack.Screen name="house" options={{ title: 'Your House' }} />
          <Stack.Screen name="avatar" options={{ title: 'Your Look' }} />
          <Stack.Screen name="games/catch" options={{ title: 'Catch!' }} />
          <Stack.Screen name="games/match3" options={{ title: 'Fruit Match' }} />
          <Stack.Screen name="daily" options={{ title: 'Today in Town' }} />
          <Stack.Screen name="snack-shack" options={{ title: 'Snack Shack' }} />
          <Stack.Screen name="stickers" options={{ title: 'Sticker Book' }} />
          <Stack.Screen name="party" options={{ title: 'Party' }} />
          <Stack.Screen name="bloop" options={{ title: 'Your Bloop' }} />
          <Stack.Screen name="mystery" options={{ title: 'Town Mystery' }} />
          <Stack.Screen name="games/snack-job" options={{ title: 'Snack Shack Job' }} />
          {/* Friends, visits, games and safety */}
          <Stack.Screen name="friends" options={{ title: 'Friends' }} />
          <Stack.Screen name="player/[id]" options={{ title: 'Player' }} />
          <Stack.Screen name="chat/[id]" options={{ title: 'Chat' }} />
          <Stack.Screen name="mailbox" options={{ title: 'Mailbox' }} />
          <Stack.Screen name="visit/[id]" options={{ title: 'Room visit' }} />
          <Stack.Screen name="room-of-the-month" options={{ title: 'Room of the Month' }} />
          <Stack.Screen name="duel/index" options={{ title: 'Games with Friends' }} />
          <Stack.Screen name="duel/[id]" options={{ title: 'Game' }} />
          <Stack.Screen name="report" options={{ title: 'Report', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings & Safety' }} />
          <Stack.Screen name="mod" options={{ title: 'Moderator Desk' }} />
        </Stack.Protected>
        {/* Readable signed in or out, so people can read them before signing up. */}
        <Stack.Screen name="rules" options={{ title: 'Town Rules' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacy Notice' }} />
        <Stack.Screen name="terms" options={{ title: 'Terms of Use' }} />
      </Stack>
      {player && <AccountNotices />}
    </>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <GameProvider>
          <SocialProvider>
            <TownLifeProvider>
              <RootStack />
            </TownLifeProvider>
          </SocialProvider>
        </GameProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
