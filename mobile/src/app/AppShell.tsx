import { useEffect, type ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider as ReduxProvider } from 'react-redux';

import { store } from '../store/index.js';
import { startSyncManager, stopSyncManager } from '../sync/SyncManager.js';
import { colors } from '../theme/colors.js';
import { APIProvider } from './providers/APIProvider.js';
import { AuthProvider } from './providers/AuthProvider.js';
import { ThemeProvider } from './providers/ThemeProvider.js';

/**
 * Provider composition order matters.
 *   GestureHandlerRootView       — must wrap *everything*
 *     SafeAreaProvider           — anything using safe areas
 *       ReduxProvider            — stores dispatch/select
 *         ThemeProvider          — pure; depends on nothing
 *           APIProvider          — exposes typed endpoints
 *             AuthProvider       — drives auth state machine
 *               SyncBootstrapper — starts the offline sync manager
 *                 <children>
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <View style={styles.canvas}>
          <StatusBar style="dark" backgroundColor={colors.background} />
          <ReduxProvider store={store}>
            <ThemeProvider>
              <APIProvider>
                <AuthProvider>
                  <SyncBootstrapper>{children}</SyncBootstrapper>
                </AuthProvider>
              </APIProvider>
            </ThemeProvider>
          </ReduxProvider>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function SyncBootstrapper({ children }: { children: ReactNode }) {
  useEffect(() => {
    startSyncManager();
    return () => stopSyncManager();
  }, []);
  return <>{children}</>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  canvas: { flex: 1, backgroundColor: colors.background },
});
