import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { useTimeOfDay } from '@/hooks/use-theme';
import { AuthProvider, useAuth } from '@/lib/auth';
import { GameProvider } from '@/lib/game-store';
import { TownLifeProvider } from '@/lib/town-life';

SplashScreen.preventAutoHideAsync();

const LANDSCAPE_SCREENS = new Set(['index', 'games/skate', 'games/fishing']);

function RootStack() {
  const { loading, player } = useAuth();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <Stack
      screenListeners={({ route }) => ({
        // The town and the new minigames are played sideways; menus stay upright.
        focus: () => {
          const lock = LANDSCAPE_SCREENS.has(route.name)
            ? ScreenOrientation.OrientationLock.LANDSCAPE
            : ScreenOrientation.OrientationLock.PORTRAIT_UP;
          ScreenOrientation.lockAsync(lock).catch(() => {});
        },
      })}
      screenOptions={{
        // Glossy Aero title bar on every menu screen.
        headerStyle: { backgroundColor: '#2a9cff' },
        headerTintColor: '#ffffff',
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
      }}>
      <Stack.Protected guard={!player}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        <Stack.Screen name="sign-up" options={{ title: 'Create account' }} />
      </Stack.Protected>
      <Stack.Protected guard={!!player}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="arcade" options={{ title: 'Arcade' }} />
        <Stack.Screen name="shop" options={{ title: 'Clothes Shop' }} />
        <Stack.Screen name="home-store" options={{ title: 'Home Store' }} />
        <Stack.Screen name="video-rental" options={{ title: 'Video & Game Rental' }} />
        <Stack.Screen name="skate-park" options={{ title: 'Skate Park' }} />
        <Stack.Screen name="beach" options={{ title: 'Lagoon Beach' }} />
        <Stack.Screen name="games/skate" options={{ title: 'Half-Pipe Tricks' }} />
        <Stack.Screen name="games/fishing" options={{ title: 'Bubble Fishing' }} />
        <Stack.Screen name="town-hall" options={{ title: 'Town Hall' }} />
        <Stack.Screen name="park" options={{ title: 'Bubble Park' }} />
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
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const time = useTimeOfDay();
  return (
    <ThemeProvider value={time === 'night' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <GameProvider>
          <TownLifeProvider>
            <RootStack />
          </TownLifeProvider>
        </GameProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
