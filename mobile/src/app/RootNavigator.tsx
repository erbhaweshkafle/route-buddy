import { NavigationContainer, type Theme as NavTheme } from '@react-navigation/native';
import { View, StyleSheet } from 'react-native';
import { useAppSelector } from '../store/hooks.js';
import { AppStack } from '../navigation/AppStack.js';
import { AuthStack } from '../navigation/AuthStack.js';
import { SplashScreen } from '../screens/Splash.js';
import { ToastHost } from '../components/ToastHost.js';
import { colors } from '../theme/colors.js';

/**
 * Conditional root: switches the entire navigator between AuthStack and
 * AppStack based on auth status. ToastHost mounted globally so the sync
 * manager can surface background events from any screen.
 */

const navTheme: NavTheme = {
  dark: false,
  colors: {
    primary: colors.accent,
    background: colors.background,
    card: colors.card,
    text: colors.text,
    border: colors.border,
    notification: colors.accent,
  },
  fonts: {
    regular: { fontFamily: 'System', fontWeight: '400' },
    medium: { fontFamily: 'System', fontWeight: '500' },
    bold: { fontFamily: 'System', fontWeight: '700' },
    heavy: { fontFamily: 'System', fontWeight: '800' },
  },
};

export function RootNavigator() {
  const status = useAppSelector((s) => s.auth.status);

  return (
    <View style={styles.root}>
      <NavigationContainer theme={navTheme}>
        {status === 'bootstrapping' ? (
          <SplashScreen />
        ) : status === 'authed' ? (
          <AppStack />
        ) : (
          <AuthStack />
        )}
      </NavigationContainer>
      <ToastHost />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
