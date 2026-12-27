import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { queryClient } from '@/lib/query';
import { refreshAppSettings } from '@/lib/appSettings';
import { loadMoneyFormat } from '@/lib/moneyFormat';
import { restoreSession, type SessionStatus, useSession } from '@/lib/session';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync();
// The saved money format is read with the session, so the first screen shows the right currency.
const opening = Promise.all([restoreSession(), loadMoneyFormat()]);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const { status } = useSession();
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    opening.then(() => setOpened(true));
  }, []);
  // Each start and each sign in asks the server how money is written for this company.
  useEffect(() => {
    if (status === 'signedIn') refreshAppSettings();
  }, [status]);
  // If a font fails, the phone's own font is better than a stuck opening screen.
  const ready = (fontsLoaded || !!fontError) && status !== 'loading' && opened;
  const signedIn = status === 'signedIn';

  // Signing in or out (or the server ending the session) moves to the right screen.
  const previous = useRef<SessionStatus>(status);
  useEffect(() => {
    const before = previous.current;
    previous.current = status;
    if (before === 'loading' || before === status) return;
    router.replace(status === 'signedIn' ? '/home' : '/sign-in');
  }, [status]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.mist } }}>
          <Stack.Screen name="index" />
          <Stack.Protected guard={!signedIn}>
            <Stack.Screen name="sign-in" />
          </Stack.Protected>
          <Stack.Protected guard={signedIn} redirectTo="sign-in">
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="customer/[id]" />
            <Stack.Screen name="more" />
            <Stack.Screen name="alerts" />
            <Stack.Screen name="results/targets" />
            <Stack.Screen name="results/reports" />
            <Stack.Screen name="results/incentives" />
            <Stack.Screen name="results/leaderboard" />
            <Stack.Screen name="categories" />
            <Stack.Screen name="item-list" />
            <Stack.Screen name="item/[code]" />
            <Stack.Screen name="transactions" />
            <Stack.Screen name="cart" />
            <Stack.Screen name="checkout" />
            <Stack.Screen name="order-placed" options={{ gestureEnabled: false }} />
            <Stack.Screen name="carts" />
            <Stack.Screen name="transaction/[doctype]/[name]" />
          </Stack.Protected>
        </Stack>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
