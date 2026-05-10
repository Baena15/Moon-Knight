// ─── App Navigator ─────────────────
import React, { useEffect, useRef } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from '../store/authStore';
import { setOnUnauthorizedHandler } from '../services/api';

import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import NightModeScreen from '../screens/NightModeScreen';
import MorningScreen from '../screens/MorningScreen';
import GuardianRouteScreen from '../screens/GuardianRouteScreen';
import DashboardScreen from '../screens/DashboardScreen';
import TribeScreen from '../screens/TribeScreen';
import ZombieModeScreen from '../screens/ZombieModeScreen';
import { colors } from '../theme/colors';

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  NightMode: undefined;
  Morning: { nightId?: string };
  GuardianRoute: undefined;
  Dashboard: undefined;
  Tribe: undefined;
  ZombieMode: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const { token, loadToken, logout } = useAuthStore();
  const navigationRef = useRef<NavigationContainerRef<RootStackParamList>>(null);

  useEffect(() => {
    loadToken();
  }, []);

  useEffect(() => {
    setOnUnauthorizedHandler(() => {
      logout();
      navigationRef.current?.navigate('Login');
    });
  }, [logout]);

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          cardStyle: { backgroundColor: colors.background },
        }}
      >
        {!token ? (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{ title: 'Inicio' }}
            />
            <Stack.Screen
              name="Tribe"
              component={TribeScreen}
              options={{ title: 'Mi Tribu' }}
            />
            <Stack.Screen
              name="NightMode"
              component={NightModeScreen}
              options={{ title: 'Modo Noche' }}
            />
            <Stack.Screen
              name="Morning"
              component={MorningScreen}
              options={{ title: 'Modo Recuperacion' }}
            />
            <Stack.Screen
              name="GuardianRoute"
              component={GuardianRouteScreen}
              options={{ title: 'Guardian de Ruta' }}
            />
            <Stack.Screen
              name="ZombieMode"
              component={ZombieModeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Dashboard"
              component={DashboardScreen}
              options={{ title: 'Panel de Control' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
