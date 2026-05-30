import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RouteGenerateScreen } from './src/screens/RouteGenerateScreen';
import { ScanScreen } from './src/screens/ScanScreen';

export type RootStackParamList = {
  RouteGenerate: undefined;
  Scan: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="RouteGenerate">
        <Stack.Screen
          name="RouteGenerate"
          component={RouteGenerateScreen}
          options={{ title: 'Route Generator' }}
        />
        <Stack.Screen
          name="Scan"
          component={ScanScreen}
          options={{ title: 'Scan Parcel' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
