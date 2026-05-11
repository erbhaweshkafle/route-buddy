import { StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from '../theme/colors.js';
import { radius } from '../theme/radius.js';
import { spacing } from '../theme/spacing.js';
import { AppButton } from './AppButton.js';
import { AppText } from './AppText.js';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  style?: ViewStyle;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
  style,
}: ErrorStateProps) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.badge}>
        <AppText variant="bodyStrong" style={{ color: colors.error }}>
          !
        </AppText>
      </View>
      <AppText variant="title" center style={styles.title}>
        {title}
      </AppText>
      <AppText variant="body" secondary center style={styles.message}>
        {message}
      </AppText>
      {onRetry ? (
        <AppButton
          label={retryLabel}
          variant="secondary"
          onPress={onRetry}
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
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.errorSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { marginBottom: spacing.xs },
  message: { marginBottom: spacing.md, maxWidth: 320 },
  btn: { marginTop: spacing.sm },
});
