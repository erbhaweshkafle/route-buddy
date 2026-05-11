import { AppShell } from './src/app/AppShell.js';
import { RootNavigator } from './src/app/RootNavigator.js';

/**
 * Entry component.
 *
 * AppShell composes:
 *   GestureHandlerRootView → SafeAreaProvider → Redux → Theme → API → Auth
 *
 * RootNavigator then switches between Splash / AuthStack / AppStack based
 * on the auth state machine.
 */
export default function App() {
  return (
    <AppShell>
      <RootNavigator />
    </AppShell>
  );
}
