import { StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from '../theme/colors.js';
import { radius } from '../theme/radius.js';
import { spacing } from '../theme/spacing.js';
import { AppText } from './AppText.js';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'error';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  style?: ViewStyle;
}

export function Badge({ label, tone = 'neutral', style }: BadgeProps) {
  const s = toneStyles[tone];
  return (
    <View style={[styles.base, s.container, style]}>
      <AppText variant="small" style={{ color: s.text, fontWeight: '600' }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
});

const toneStyles: Record<BadgeTone, { container: ViewStyle; text: string }> = {
  neutral: { container: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border }, text: colors.textSecondary },
  accent:  { container: { backgroundColor: colors.accentSoft }, text: colors.accent },
  success: { container: { backgroundColor: colors.successSoft }, text: colors.success },
  warning: { container: { backgroundColor: colors.warningSoft }, text: colors.warning },
  error:   { container: { backgroundColor: colors.errorSoft }, text: colors.error },
};
