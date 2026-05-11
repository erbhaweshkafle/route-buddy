import { forwardRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { colors } from '../theme/colors.js';
import { radius } from '../theme/radius.js';
import { spacing } from '../theme/spacing.js';
import { typography } from '../theme/typography.js';
import { AppText } from './AppText.js';

export interface AppInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  helper?: string;
  error?: string | null;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  containerStyle?: ViewStyle;
}

/**
 * Form input with label + helper/error text. Focus shifts the border to
 * accent. Error state wins over focus.
 */
export const AppInput = forwardRef<TextInput, AppInputProps>(function AppInput(
  { label, helper, error, leftSlot, rightSlot, containerStyle, onFocus, onBlur, ...rest },
  ref
) {
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? colors.error
    : focused
      ? colors.accent
      : colors.border;

  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? (
        <AppText variant="caption" secondary style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <View style={[styles.field, { borderColor }]}>
        {leftSlot ? <View style={styles.slot}>{leftSlot}</View> : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textMuted}
          {...rest}
          style={styles.input}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
        {rightSlot ? <View style={styles.slot}>{rightSlot}</View> : null}
      </View>
      {error ? (
        <AppText variant="small" style={styles.error}>
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="small" muted style={styles.helper}>
          {helper}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { marginBottom: spacing.xs },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: colors.card,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    paddingVertical: 0,
  },
  slot: { paddingHorizontal: spacing.xs },
  helper: { marginTop: spacing.xs },
  error: { marginTop: spacing.xs, color: colors.error },
});
