import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from '../theme/colors.js';
import { spacing } from '../theme/spacing.js';
import { AppText } from './AppText.js';

export interface SectionTitleProps {
  title: string;
  action?: { label: string; onPress: () => void };
  style?: ViewStyle;
}

/**
 * "Section" = a heading + optional right-aligned link. Used to break up
 * dashboard content.
 */
export function SectionTitle({ title, action, style }: SectionTitleProps) {
  return (
    <View style={[styles.row, style]}>
      <AppText variant="h2">{title}</AppText>
      {action ? (
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          hitSlop={8}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <AppText variant="caption" style={styles.action}>
            {action.label}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  action: { color: colors.accent },
  pressed: { opacity: 0.6 },
});
