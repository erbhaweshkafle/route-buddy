import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, View } from 'react-native';
import { HomeScreen } from '../screens/home/HomeScreen.js';
import { ParcelsListScreen } from '../screens/parcels/ParcelsListScreen.js';
import { ProfileScreen } from '../screens/profile/ProfileScreen.js';
import { ScanScreen } from '../screens/scan/ScanScreen.js';
import { colors } from '../theme/colors.js';
import { AppText } from '../components/AppText.js';
import type { AppTabParamList } from './types.js';

const Tab = createBottomTabNavigator<AppTabParamList>();

function TabIcon({ focused, label }: { focused: boolean; label: string }) {
  return (
    <View style={styles.icon}>
      <AppText
        variant="caption"
        style={{ color: focused ? colors.accent : colors.textMuted, fontSize: 20 }}
      >
        {label}
      </AppText>
    </View>
  );
}

export function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 68,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon focused={focused} label="⌂" />,
        }}
      />
      <Tab.Screen
        name="Scan"
        component={ScanScreen}
        options={{
          tabBarLabel: 'Scan',
          tabBarIcon: ({ focused }) => <TabIcon focused={focused} label="▣" />,
        }}
      />
      <Tab.Screen
        name="Parcels"
        component={ParcelsListScreen}
        options={{
          tabBarLabel: 'Parcels',
          tabBarIcon: ({ focused }) => <TabIcon focused={focused} label="▦" />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused }) => <TabIcon focused={focused} label="◉" />,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  icon: { alignItems: 'center', justifyContent: 'center' },
});
