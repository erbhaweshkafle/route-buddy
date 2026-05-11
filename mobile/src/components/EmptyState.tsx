import { StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from '../theme/colors.js';
import { radius } from '../theme/radius.js';
import { spacing } from '../theme/spacing.js';
import { AppButton } from './AppButton.js';
import { AppText } from './AppText.js';

export interface EmptyStateProps {
  icon?: string;
  title: string;
  message?: string;
  cta?: { label: string; onPress: () => void };
  style?: ViewStyle;
}

export function EmptyState({ icon = '📦', title, message, cta, style }: EmptyStateProps) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.icon}>
        <AppText variant="h1">{icon}</AppText>
      </View>
      <AppText variant="title" center style={styles.title}>
        {title}
      </AppText>
      {message ? (
        <AppText variant="body" secondary center style={styles.message}>
          {message}
        </AppText>
      ) : null}
      {cta ? (
        <AppButton
          label={cta.label}
          onPress={cta.onPress}
          fullWidth={false}
          style={styles.btn}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  icon: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { marginBottom: spacing.xs },
  message: { marginBottom: spacing.md, maxWidth: 320 },
  btn: { marginTop: spacing.sm },
});
