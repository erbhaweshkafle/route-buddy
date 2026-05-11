import { StyleSheet, Text, type TextProps } from 'react-native';
import { colors } from '../theme/colors.js';
import { typography, type TypographyVariant } from '../theme/typography.js';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  muted?: boolean;
  secondary?: boolean;
  center?: boolean;
}

/**
 * The one Text component the app uses. Centralizes font stack, color, and
 * weight so screens never hand-style typography.
 */
export function AppText({
  variant = 'body',
  color,
  muted,
  secondary,
  center,
  style,
  children,
  ...rest
}: AppTextProps) {
  const resolvedColor = color ?? (muted ? colors.textMuted : secondary ? colors.textSecondary : colors.text);
  return (
    <Text
      allowFontScaling
      {...rest}
      style={[
        styles.base,
        typography[variant],
        { color: resolvedColor },
        center && styles.center,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: typography.fontFamily,
  },
  center: { textAlign: 'center' },
});
