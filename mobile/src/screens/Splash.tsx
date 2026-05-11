import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { AppText } from '../components/AppText.js';
import { ScreenContainer } from '../components/ScreenContainer.js';
import { colors } from '../theme/colors.js';
import { radius } from '../theme/radius.js';
import { spacing } from '../theme/spacing.js';

/**
 * Minimal, branded splash. AuthProvider drives the actual routing — this
 * screen just has to look good for the second or two we spend bootstrapping.
 */
export function SplashScreen() {
  const pulse = useSharedValue(0.75);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [pulse]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <ScreenContainer padded={false}>
      <View style={styles.wrap}>
        <Animated.View style={[styles.logo, animatedStyle]}>
          <AppText variant="display" style={{ color: colors.textInverse }}>
            RB
          </AppText>
        </Animated.View>
        <AppText variant="h2" style={styles.brand}>
          Routing Buddy
        </AppText>
        <AppText variant="caption" secondary>
          Deliver smarter.
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: {
    width: 84,
    height: 84,
    borderRadius: radius.lg,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  brand: { marginBottom: spacing.xs },
});
