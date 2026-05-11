import { StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors } from '../theme/colors.js';
import { spacing } from '../theme/spacing.js';

export interface ScreenContainerProps {
  children: React.ReactNode;
  edges?: readonly Edge[];
  padded?: boolean;
  style?: ViewStyle;
  background?: 'canvas' | 'card';
}

/**
 * Safe-area-first screen wrapper. Every screen mounts inside one of these;
 * individual screens never touch SafeAreaView directly.
 */
export function ScreenContainer({
  children,
  edges = ['top', 'bottom', 'left', 'right'],
  padded = true,
  style,
  background = 'canvas',
}: ScreenContainerProps) {
  return (
    <SafeAreaView
      edges={edges}
      style={[styles.root, background === 'card' ? styles.bgCard : styles.bgCanvas]}
    >
      <View style={[styles.inner, padded && styles.padded, style]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bgCanvas: { backgroundColor: colors.background },
  bgCard: { backgroundColor: colors.card },
  inner: { flex: 1 },
  padded: { paddingHorizontal: spacing.lg },
});
