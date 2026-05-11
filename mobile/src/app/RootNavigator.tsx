import { NavigationContainer, type Theme as NavTheme } from '@react-navigation/native';
import { useAppSelector } from '../store/hooks.js';
import { AppStack } from '../navigation/AppStack.js';
import { AuthStack } from '../navigation/AuthStack.js';
import { SplashScreen } from '../screens/Splash.js';
import { colors } from '../theme/colors.js';

/**
 * Conditional root: switches the entire navigator between AuthStack and
 * AppStack based on auth status. React Navigation unmounts the inactive
 * tree on switch, which is exactly what we want for clean logout.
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
    <NavigationContainer theme={navTheme}>
      {status === 'bootstrapping' ? (
        <SplashScreen />
      ) : status === 'authed' ? (
        <AppStack />
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  );
}
