// ─── Guardian Route Screen ─────────────────
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import * as Location from 'expo-location';
import { useNightStore } from '../store/nightStore';
import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/AppNavigator';

type GuardianRouteProps = {
  navigation: StackNavigationProp<RootStackParamList, 'GuardianRoute'>;
};

export default function GuardianRouteScreen({ navigation }: GuardianRouteProps) {
  const { activeNight, routes, loadRoutes, loadActiveRoute, createRoute, activateRoute } = useNightStore();
  const { user } = useAuthStore();

  const [destName, setDestName] = useState('');
  const [destAddress, setDestAddress] = useState('');
  const [currentLoc, setCurrentLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [creating, setCreating] = useState(false);
  const [shareWithTribe, setShareWithTribe] = useState(true);

  useEffect(() => {
    loadRoutes();
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos GPS para el Guardian de Ruta');
      return;
    }
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setCurrentLoc({ lat: loc.coords.latitude, lng: loc.coords.longitude });
  };

  const handleCreate = async () => {
    if (!destName.trim() || !destAddress.trim()) {
      Alert.alert('Faltan datos', 'Nombre del destino y direccion son obligatorios');
      return;
    }
    if (!activeNight) {
      Alert.alert('Sin noche activa', 'Primero inicia una noche desde el inicio');
      return;
    }

    setCreating(true);
    try {
      // Para demo usamos coordenadas simuladas del destino (en produccion usarias geocoding)
      const destLat = currentLoc ? currentLoc.lat + 0.005 : 40.4168;
      const destLng = currentLoc ? currentLoc.lng + 0.005 : -3.7038;

      const data = await createRoute({
        night_id: activeNight.id,
        destination_name: destName.trim(),
        destination_address: destAddress.trim(),
        destination_latitude: destLat,
        destination_longitude: destLng,
        transport_mode: 'walking',
      });

      if (data?.route) {
        Alert.alert('🛡️ Ruta creada', `${destName.trim()} guardado como destino`);
        setDestName('');
        setDestAddress('');
        await loadRoutes();
      }
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleActivate = async (route: any) => {
    try {
      await activateRoute(route.id);
      await loadActiveRoute();
      Alert.alert('🛡️ Guardian activado', `Ruta a ${route.destination_name} activa`);
      if (shareWithTribe) {
        Alert.alert('Tribu notificada', 'Tu tribu puede ver tu ruta');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const activeRoute = routes.find((r) => r.status === 'active');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>🛡️ Guardian de Ruta</Text>
      <Text style={styles.subheader}>
        {activeRoute
          ? `Guardian activo hacia ${activeRoute.destination_name}`
          : 'Configura tu destino ANTES de salir'}
      </Text>

      {/* Formulario nueva ruta */}
      {!activeRoute && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>📍 ¿Donde vas a dormir?</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre del lugar (ej: Casa de Luis)"
            placeholderTextColor={colors.textMuted}
            value={destName}
            onChangeText={setDestName}
          />
          <TextInput
            style={styles.input}
            placeholder="Direccion completa"
            placeholderTextColor={colors.textMuted}
            value={destAddress}
            onChangeText={setDestAddress}
          />

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Compartir ruta con mi tribu</Text>
            <TouchableOpacity onPress={() => setShareWithTribe(!shareWithTribe)}>
              <Text style={styles.toggleValue}>{shareWithTribe ? '✅ Si' : '❌ No'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.createBtn} onPress={handleCreate} disabled={creating}>
            <Text style={styles.createBtnText}>
              {creating ? 'Guardando...' : '💾 Guardar destino'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Lista de rutas planificadas */}
      {routes.filter((r) => r.status === 'planned').length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Rutas planificadas</Text>
          {routes
            .filter((r) => r.status === 'planned')
            .map((route) => (
              <View key={route.id} style={styles.routeCard}>
                <Text style={styles.routeName}>{route.destination_name}</Text>
                <Text style={styles.routeAddress}>📍 {route.destination_address}</Text>
                <TouchableOpacity
                  style={styles.activateBtn}
                  onPress={() => handleActivate(route)}
                >
                  <Text style={styles.activateText}>🧭 ACTIVAR GUARDIAN</Text>
                </TouchableOpacity>
              </View>
            ))}
        </View>
      )}

      {/* Ruta activa */}
      {activeRoute && (
        <View style={styles.activeCard}>
          <Text style={styles.activeTitle}>🛡️ Guardian Activo</Text>
          <Text style={styles.activeMeta}>Hacia: {activeRoute.destination_name}</Text>
          <Text style={styles.activeMeta}>Direccion: {activeRoute.destination_address}</Text>
          <TouchableOpacity
            style={styles.zombieBtn}
            onPress={() => navigation.navigate('ZombieMode')}
          >
            <Text style={styles.zombieBtnText}>🧟 MODO ZOMBI</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingBottom: 40 },
  header: {
    fontSize: 24,
    color: colors.text,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subheader: {
    color: colors.textMuted,
    marginBottom: 20,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  formTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  input: {
    backgroundColor: colors.background,
    color: colors.text,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 8,
  },
  toggleLabel: {
    color: colors.text,
    fontSize: 14,
  },
  toggleValue: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  createBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  createBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  routeCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  routeName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: 'bold',
  },
  routeAddress: {
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 10,
  },
  activateBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  activateText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  activeCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: colors.success,
  },
  activeTitle: {
    color: colors.success,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  activeMeta: {
    color: colors.textMuted,
    marginBottom: 4,
  },
  zombieBtn: {
    backgroundColor: '#000',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 16,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  zombieBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
  },
});
