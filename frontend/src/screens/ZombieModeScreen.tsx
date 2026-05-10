// ─── Zombie Mode Screen (Modo Zombi) ─────────────────
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import * as Location from 'expo-location';
import { useNightStore } from '../store/nightStore';
import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/AppNavigator';

type ZombieModeProps = {
  navigation: StackNavigationProp<RootStackParamList, 'ZombieMode'>;
};

export default function ZombieModeScreen({ navigation }: ZombieModeProps) {
  const { activeNight, activeRoute, completeRoute, checkRouteLocation, loadActiveRoute } = useNightStore();
  const { user } = useAuthStore();
  const [distance, setDistance] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    loadActiveRoute();
    const interval = setInterval(updateLocation, 5000);
    return () => clearInterval(interval);
  }, []);

  const updateLocation = async () => {
    if (!activeRoute) return;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const data = await checkRouteLocation(activeRoute.id, loc.coords.latitude, loc.coords.longitude);
      if (data) {
        setDistance(data.distance);
        if (data.isDeviated && data.alertedTribe.length > 0) {
          // La tribu ya fue alertada por el backend
        }
      }
    } catch (err: any) {
      console.error('Error GPS:', err.message);
    }
  };

  const handleArrived = async () => {
    if (!activeRoute) return;
    setChecking(true);
    try {
      await completeRoute(activeRoute.id);
      // Check-in automático
      if (activeNight) {
        await api.sendCheckin({
          guardian_route_id: activeRoute.id,
          night_id: activeNight.id,
          status: 'ok',
          note: 'Llegada a casa via Modo Zombi',
        });
      }
      Alert.alert('🏠 Bienvenido a casa', 'Tu tribu ha sido notificada', [
        { text: 'OK', onPress: () => navigation.replace('Home') },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>🧟</Text>

      {activeRoute && (
        <>
          <Text style={styles.destLabel}>DESTINO</Text>
          <Text style={styles.destName}>{activeRoute.destination_name}</Text>

          <View style={styles.arrowBox}>
            <Text style={styles.arrow}>⬆️</Text>
          </View>

          <Text style={styles.distance}>
            {distance !== null ? `${distance}m` : '...'}
          </Text>
          <Text style={styles.distanceLabel}>hasta casa</Text>
        </>
      )}

      {!activeRoute && (
        <Text style={styles.noRoute}>No hay ruta activa</Text>
      )}

      <TouchableOpacity
        style={styles.arrivedBtn}
        onPress={handleArrived}
        disabled={checking}
      >
        <Text style={styles.arrivedText}>
          {checking ? '...' : '🏠 LLEGUE A CASA'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  destLabel: {
    color: colors.textMuted,
    fontSize: 14,
    letterSpacing: 4,
    marginBottom: 4,
  },
  destName: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 32,
  },
  arrowBox: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#1a1a2e',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.primary,
    marginBottom: 24,
  },
  arrow: {
    fontSize: 72,
  },
  distance: {
    color: colors.primary,
    fontSize: 64,
    fontWeight: 'bold',
  },
  distanceLabel: {
    color: colors.textMuted,
    fontSize: 18,
    marginBottom: 40,
  },
  arrivedBtn: {
    backgroundColor: colors.success,
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 40,
    width: '100%',
    alignItems: 'center',
  },
  arrivedText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  noRoute: {
    color: colors.danger,
    fontSize: 20,
  },
});
