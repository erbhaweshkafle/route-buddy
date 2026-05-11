import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type ViewStyle,
} from 'react-native';
import { colors } from '../theme/colors.js';
import { radius } from '../theme/radius.js';
import { spacing } from '../theme/spacing.js';
import { typography } from '../theme/typography.js';
import { AppText } from './AppText.js';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg';

export interface AppButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  style?: ViewStyle;
}

/**
 * One button. Four variants. Everything else routes through props.
 * Touch feedback is a subtle opacity + background shift — no over-designed
 * animations.
 */
export function AppButton({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = true,
  style,
  onPress,
  ...rest
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      {...rest}
      onPress={isDisabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        sizeStyles[size],
        variantStyles[variant].container,
        pressed && !isDisabled && variantStyles[variant].pressed,
        isDisabled && styles.disabled,
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      <View style={styles.row}>
        {leftIcon && !loading ? <View style={styles.iconLeft}>{leftIcon}</View> : null}
        {loading ? (
          <ActivityIndicator
            color={variantStyles[variant].labelColor}
            style={styles.spinner}
          />
        ) : null}
        <AppText
          variant="button"
          style={{ color: variantStyles[variant].labelColor }}
        >
          {label}
        </AppText>
        {rightIcon ? <View style={styles.iconRight}>{rightIcon}</View> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { opacity: 0.55 },
  spinner: { marginRight: spacing.sm },
  iconLeft: { marginRight: spacing.sm },
  iconRight: { marginLeft: spacing.sm },
});

const sizeStyles: Record<ButtonSize, ViewStyle> = {
  md: { height: 44 },
  lg: { height: 52, paddingHorizontal: spacing.xl },
};

const variantStyles: Record<
  ButtonVariant,
  { container: ViewStyle; pressed: ViewStyle; labelColor: string }
> = {
  primary: {
    container: { backgroundColor: colors.accent },
    pressed: { backgroundColor: colors.accentPressed },
    labelColor: colors.textInverse,
  },
  secondary: {
    container: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
    pressed: { backgroundColor: colors.background },
    labelColor: colors.text,
  },
  ghost: {
    container: { backgroundColor: 'transparent' },
    pressed: { backgroundColor: colors.background },
    labelColor: colors.accent,
  },
  danger: {
    container: { backgroundColor: colors.error },
    pressed: { backgroundColor: '#DC2626' },
    labelColor: colors.textInverse,
  },
};

// Silence unused typography import hint — imported for future bold variants.
void typography;
