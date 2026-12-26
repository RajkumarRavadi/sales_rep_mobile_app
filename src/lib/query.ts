import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { AppState } from 'react-native';

import { ApiError } from './api';

// Load again when the internet comes back, and when the rep returns to the app.
onlineManager.setEventListener((setOnline) => {
  const subscription = Network.addNetworkStateListener(({ isConnected }) => setOnline(isConnected !== false));
  return () => subscription.remove();
});
focusManager.setEventListener((setFocused) => {
  const subscription = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
  return () => subscription.remove();
});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Try even when the phone reports no internet, so the screen can say so instead of waiting.
      networkMode: 'always',
      // 'always' turns this off unless asked.
      refetchOnReconnect: true,
      retry: (failures, error) => failures < 1 && error instanceof ApiError && error.kind === 'failed',
    },
  },
});
