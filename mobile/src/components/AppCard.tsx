import { StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';
import { colors } from '../theme/colors.js';
import { radius } from '../theme/radius.js';
import { shadows } from '../theme/shadows.js';
import { spacing } from '../theme/spacing.js';

export interface AppCardProps extends ViewProps {
  padded?: boolean;
  elevation?: 'none' | 'sm' | 'md';
  borderless?: boolean;
  style?: ViewStyle;
}

/**
 * Premium-light card: white surface, subtle border, optional soft shadow.
 * Never use raw Views for content grouping — use this so spacing and
 * elevation stay consistent.
 */
export function AppCard({
  padded = true,
  elevation = 'sm',
  borderless = false,
  style,
  children,
  ...rest
}: AppCardProps) {
  return (
    <View
      {...rest}
      style={[
        styles.base,
        padded && styles.padded,
        !borderless && styles.bordered,
        elevation !== 'none' && (elevation === 'md' ? shadows.md : shadows.sm),
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
  },
  bordered: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  padded: {
    padding: spacing.lg,
  },
});
