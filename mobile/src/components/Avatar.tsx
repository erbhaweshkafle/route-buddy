import { StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from '../theme/colors.js';
import { radius } from '../theme/radius.js';
import { AppText } from './AppText.js';
import { initialsFromName } from '../utils/format.js';

export interface AvatarProps {
  name?: string;
  email?: string;
  size?: number;
  style?: ViewStyle;
}

export function Avatar({ name, email, size = 44, style }: AvatarProps) {
  const initials = initialsFromName(name, email);
  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, borderRadius: radius.pill },
        style,
      ]}
    >
      <AppText
        variant={size >= 56 ? 'h2' : 'bodyStrong'}
        style={{ color: colors.accent }}
      >
        {initials}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
