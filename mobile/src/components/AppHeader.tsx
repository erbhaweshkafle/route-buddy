import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from '../theme/colors.js';
import { spacing } from '../theme/spacing.js';
import { AppText } from './AppText.js';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBackPress?: () => void;
  right?: React.ReactNode;
  style?: ViewStyle;
}

/**
 * Screen-level header for modal / nested screens. The tab root screens
 * render their own hero headings inline (Home, Profile) rather than this
 * compact bar — both patterns co-exist.
 */
export function AppHeader({ title, subtitle, onBackPress, right, style }: AppHeaderProps) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.side}>
        {onBackPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={onBackPress}
            hitSlop={12}
            style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
          >
            <AppText variant="bodyStrong" style={{ color: colors.text }}>
              ‹
            </AppText>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.center}>
        <AppText variant="title" center numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" secondary center numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View style={styles.side}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },
  side: { width: 44, alignItems: 'center' },
  center: { flex: 1 },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backPressed: { backgroundColor: colors.background },
});
