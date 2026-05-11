import { ActivityIndicator, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from '../theme/colors.js';
import { spacing } from '../theme/spacing.js';
import { AppText } from './AppText.js';

export interface LoadingStateProps {
  label?: string;
  inline?: boolean;
  style?: ViewStyle;
}

export function LoadingState({ label = 'Loading…', inline = false, style }: LoadingStateProps) {
  return (
    <View style={[inline ? styles.inline : styles.centered, style]}>
      <ActivityIndicator color={colors.accent} />
      {label ? (
        <AppText variant="caption" secondary style={styles.label}>
          {label}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  label: { marginTop: spacing.sm, marginLeft: spacing.sm },
});
