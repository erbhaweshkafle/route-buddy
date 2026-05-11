import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { uiActions } from '../store/slices/ui.slice.js';
import { colors } from '../theme/colors.js';
import { radius } from '../theme/radius.js';
import { spacing } from '../theme/spacing.js';
import { AppText } from './AppText.js';

/**
 * Global toast host. Renders at the very top of the app, above everything,
 * but does NOT block input underneath. Auto-dismisses after 3.2s.
 */
export function ToastHost() {
  const dispatch = useAppDispatch();
  const toast = useAppSelector((s) => s.ui.toast);
  const insets = useSafeAreaInsets();

  const translateY = useSharedValue(-120);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (!toast) return;
    opacity.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) });
    translateY.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) });

    const clear = () => dispatch(uiActions.clearToast());
    translateY.value = withDelay(
      3000,
      withTiming(-120, { duration: 220, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(clear)();
      })
    );
    opacity.value = withDelay(3000, withTiming(0, { duration: 220 }));
  }, [toast, dispatch, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  if (!toast) return null;

  const kindStyle = toneMap[toast.kind];

  return (
    <View pointerEvents="box-none" style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <Animated.View style={[styles.toast, kindStyle.bg, animatedStyle]}>
        <View style={[styles.dot, { backgroundColor: kindStyle.accent }]} />
        <AppText variant="body" numberOfLines={2} style={[styles.text, { color: kindStyle.text }]}>
          {toast.message}
        </AppText>
      </Animated.View>
    </View>
  );
}

const toneMap = {
  info:    { bg: { backgroundColor: colors.card,        borderColor: colors.border }, accent: colors.accent,  text: colors.text },
  success: { bg: { backgroundColor: colors.successSoft, borderColor: '#A7F3D0' }, accent: colors.success, text: '#065F46' },
  error:   { bg: { backgroundColor: colors.errorSoft,   borderColor: '#FECACA' }, accent: colors.error,   text: '#991B1B' },
} as const;

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    zIndex: 999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    maxWidth: 480,
    width: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  text: { flex: 1 },
});
