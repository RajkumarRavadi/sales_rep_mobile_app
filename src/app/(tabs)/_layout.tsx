import { Tabs } from 'expo-router';

import { colors } from '@/theme';

/**
 * Each tab must be declared here to be shown.
 * Screens draw the bottom menu themselves, because search and messages take its place.
 */
export default function TabsLayout() {
  return (
    <Tabs tabBar={() => null} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.mist } }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="customers" />
      <Tabs.Screen name="items" />
    </Tabs>
  );
}
