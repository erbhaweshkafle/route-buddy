import { Platform } from 'react-native';

// Flat, subtle shadows consistent with the premium-light design brief.
// iOS gets shadowColor/offset/opacity/radius. Android gets elevation.

function shadow(ios: { offsetY: number; opacity: number; radius: number }, elevation: number) {
  return Platform.select({
    ios: {
      shadowColor: '#101828',
      shadowOffset: { width: 0, height: ios.offsetY },
      shadowOpacity: ios.opacity,
      shadowRadius: ios.radius,
    },
    android: {
      elevation,
    },
    default: {},
  }) as {
    shadowColor?: string;
    shadowOffset?: { width: number; height: number };
    shadowOpacity?: number;
    shadowRadius?: number;
    elevation?: number;
  };
}

export const shadows = {
  none: {} as ReturnType<typeof shadow>,
  sm:  shadow({ offsetY: 1, opacity: 0.05, radius: 2 }, 1),
  md:  shadow({ offsetY: 2, opacity: 0.08, radius: 8 }, 3),
  lg:  shadow({ offsetY: 6, opacity: 0.10, radius: 14 }, 6),
} as const;

export type ShadowKey = keyof typeof shadows;
