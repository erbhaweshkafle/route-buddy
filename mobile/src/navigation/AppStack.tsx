import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ParcelCreateScreen } from '../screens/parcels/ParcelCreateScreen.js';
import { ParcelDetailScreen } from '../screens/parcels/ParcelDetailScreen.js';
import { RouteGenerateScreen } from '../screens/routes/RouteGenerateScreen.js';
import { RouteMapScreen } from '../screens/routes/RouteMapScreen.js';
import { SubscriptionScreen } from '../screens/subscription/SubscriptionScreen.js';
import { AppTabs } from './AppTabs.js';
import type { AppStackParamList } from './types.js';

const Stack = createNativeStackNavigator<AppStackParamList>();

export function AppStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen name="Tabs" component={AppTabs} />
      <Stack.Screen
        name="Subscription"
        component={SubscriptionScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="ParcelCreate"
        component={ParcelCreateScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="ParcelDetail"
        component={ParcelDetailScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="RouteGenerate"
        component={RouteGenerateScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="RouteMap"
        component={RouteMapScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
    </Stack.Navigator>
  );
}
