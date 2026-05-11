import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { BarcodeType } from '@route-buddy/contracts';

/**
 * Centralized navigation types. Screens import these instead of typing
 * `navigation` and `route` by hand.
 */

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  OtpVerify: { phone: string };
};

export type AppTabParamList = {
  Home: undefined;
  Scan: undefined;
  Parcels: undefined;
  Profile: undefined;
};

export type AppStackParamList = {
  Tabs: NavigatorScreenParams<AppTabParamList> | undefined;
  Subscription: undefined;
  ParcelCreate: {
    /** From a barcode scan (raw decoded value) or blank in manual mode. */
    trackingNumber?: string;
    barcodeType?: BarcodeType;
    source?: 'barcode' | 'qr' | 'manual';
  };
  ParcelDetail: { id: string };
  RouteGenerate: { parcelIds: string[] };
  RouteMap: { routeId: string };
};

export type AuthScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;

export type AppTabScreenProps<T extends keyof AppTabParamList> = CompositeScreenProps<
  BottomTabScreenProps<AppTabParamList, T>,
  NativeStackScreenProps<AppStackParamList>
>;

export type AppStackScreenProps<T extends keyof AppStackParamList> =
  NativeStackScreenProps<AppStackParamList, T>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends AppStackParamList {}
  }
}
