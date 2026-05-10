// ─── Home Screen (Centro de Mando Nocturno) ─────────────────
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useAuthStore } from '../store/authStore';
import { useNightStore } from '../store/nightStore';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/AppNavigator';

type HomeScreenProps = {
  navigation: StackNavigationProp<RootStackParamList, 'Home'>;
};

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const { user, logout } = useAuthStore();
  const { activeNight, activeRoute, loadActiveNight, loadActiveRoute, createNight, sendCheckin } = useNightStore();
  const [isLateNight, setIsLateNight] = useState(false);

  useEffect(() => {
    loadActiveNight();
    loadActiveRoute();
    const hour = new Date().getHours();
    setIsLateNight(hour >= 2 && hour < 6);
  }, []);

  const handleStartNight = async () => {
    const night = await createNight();
    if (night) {
      Alert.alert('🌙 Noche iniciada', `ID: ${night.id.substring(0, 8)}...`);
      navigation.navigate('NightMode');
    }
  };

  const handleManualCheckin = async () => {
    if (!activeNight) return;
    try {
      await sendCheckin({
        night_id: activeNight.id,
        status: 'ok',
        note: 'Check-in manual desde Home',
      });
      Alert.alert('✅ Check-in enviado', 'Tu tribu sabe que estas bien');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const menuItems = [
    { label: '👥 Mi Tribu', screen: 'Tribe' as const, desc: 'Tus guardianes de confianza' },
    { label: '🌑 Modo Noche', screen: 'NightMode' as const, desc: 'Tracking, SOS, memorias' },
    { label: '🛡️ Guardian de Ruta', screen: 'GuardianRoute' as const, desc: 'Vuelve a casa seguro' },
    { label: '☀️ Modo Recuperacion', screen: 'Morning' as const, desc: 'Resumen y cura resaca', params: activeNight ? { nightId: activeNight.id } : undefined },
    { label: '📊 Panel de Control', screen: 'Dashboard' as const, desc: 'Metricas y estado' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.greeting}>Hola, {user?.name || user?.display_name || 'Guardian'} 🌙</Text>
      <Text style={styles.status}>
        {activeNight?.status === 'active'
          ? '🔥 Noche activa - cuidate'
          : 'Prepara tu salida antes de que caiga la noche'}
      </Text>

      {/* Boton Modo Zombi: aparece despues de las 2am con noche + ruta activa */}
      {isLateNight && activeNight && activeRoute && (
        <TouchableOpacity
          style={styles.zombieBanner}
          onPress={() => navigation.navigate('ZombieMode')}
        >
          <Text style={styles.zombieBannerEmoji}>🧟</Text>
          <Text style={styles.zombieBannerTitle}>MODO ZOMBI</Text>
          <Text style={styles.zombieBannerDesc}>Pulsa para volver a casa sin pensar</Text>
        </TouchableOpacity>
      )}

      {/* Check-in manual rapido desde Home */}
      {activeNight && (
        <TouchableOpacity style={styles.quickCheckinBtn} onPress={handleManualCheckin}>
          <Text style={styles.quickCheckinText}>✅ ESTOY BIEN</Text>
          <Text style={styles.quickCheckinSub}>Enviar check-in a tu tribu</Text>
        </TouchableOpacity>
      )}

      {!activeNight && (
        <TouchableOpacity style={styles.startNightBtn} onPress={handleStartNight}>
          <Text style={styles.startNightText}>🚀 Iniciar Noche</Text>
        </TouchableOpacity>
      )}

      {activeNight && (
        <View style={styles.activeNightCard}>
          <Text style={styles.activeNightTitle}>🌑 Noche en curso</Text>
          <Text style={styles.activeNightMeta}>Iniciada: {new Date(activeNight.started_at).toLocaleTimeString('es-ES')}</Text>
          <Text style={styles.activeNightMeta}>Gastos: ${activeNight.total_expenses}</Text>
          {activeNight.timer_active && (
            <Text style={styles.activeNightMeta}>⏱️ Timer: {activeNight.check_in_interval_minutes}min</Text>
          )}
          {activeRoute && (
            <Text style={styles.activeNightMeta}>🛡️ Ruta: {activeRoute.destination_name}</Text>
          )}
        </View>
      )}

      <Text style={styles.sectionTitle}>Modulos</Text>
      <View style={styles.grid}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.screen}
            style={styles.card}
            onPress={() => {
              if (item.params) {
                (navigation as any).navigate(item.screen, item.params);
              } else {
                (navigation as any).navigate(item.screen);
              }
            }}
          >
            <Text style={styles.cardTitle}>{item.label}</Text>
            <Text style={styles.cardDesc}>{item.desc}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Cerrar sesion</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24 },
  greeting: {
    fontSize: 28,
    color: colors.text,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  status: {
    fontSize: 14,
    color: colors.accent,
    marginBottom: 20,
  },
  zombieBanner: {
    backgroundColor: '#000',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  zombieBannerEmoji: {
    fontSize: 40,
    marginBottom: 4,
  },
  zombieBannerTitle: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  zombieBannerDesc: {
    color: colors.textMuted,
    marginTop: 4,
  },
  quickCheckinBtn: {
    backgroundColor: colors.success,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  quickCheckinText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  quickCheckinSub: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 2,
  },
  startNightBtn: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  startNightText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  activeNightCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeNightTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  activeNightMeta: {
    color: colors.textMuted,
    marginBottom: 4,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  grid: {
    gap: 12,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  cardDesc: {
    color: colors.textMuted,
    fontSize: 14,
  },
  logoutButton: {
    marginTop: 32,
    backgroundColor: colors.danger,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  logoutText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
