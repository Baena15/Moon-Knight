// ─── Dashboard Screen (Panel de Control) ─────────────────
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useNightStore } from '../store/nightStore';
import { colors } from '../theme/colors';

export default function DashboardScreen() {
  const { summary, loadSummary } = useNightStore();

  useEffect(() => {
    loadSummary();
  }, []);

  if (!summary) {
    return (
      <View style={styles.center}>
        <Text style={styles.loading}>Cargando datos...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>📊 Panel de Control</Text>
      <Text style={styles.message}>"{summary.message}"</Text>

      <View style={styles.scoreCard}>
        <Text style={styles.scoreLabel}>Puntuacion de Seguridad</Text>
        <Text style={styles.scoreValue}>{summary.safetyScore}</Text>
        <View style={styles.scoreBar}>
          <View style={[styles.scoreFill, { width: `${summary.safetyScore}%` }]} />
        </View>
      </View>

      <View style={styles.grid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{summary.memoriesCaptured}</Text>
          <Text style={styles.statLabel}>Memorias</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{summary.tribeOnline}</Text>
          <Text style={styles.statLabel}>Tribu online</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>${summary.totalSpent}</Text>
          <Text style={styles.statLabel}>Gastado</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{summary.checkinsSent}</Text>
          <Text style={styles.statLabel}>Check-ins</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoText}>🌙 Fase lunar: {summary.moonPhase}</Text>
        <Text style={styles.infoText}>🛡️ Ruta: {summary.guardianRoute}</Text>
        <Text style={styles.infoText}>🔔 Proximo check-in: {summary.nextCheckin}</Text>
        <Text style={styles.infoText}>
          📡 Estado: {summary.tonightStatus === 'activa' ? 'Noche activa' : 'Descansando'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24 },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loading: { color: colors.textMuted },
  header: {
    fontSize: 24,
    color: colors.text,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  message: {
    color: colors.secondary,
    fontStyle: 'italic',
    marginBottom: 24,
  },
  scoreCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  scoreLabel: {
    color: colors.textMuted,
    fontSize: 14,
    marginBottom: 8,
  },
  scoreValue: {
    color: colors.primary,
    fontSize: 48,
    fontWeight: 'bold',
  },
  scoreBar: {
    width: '100%',
    height: 8,
    backgroundColor: colors.background,
    borderRadius: 4,
    marginTop: 12,
    overflow: 'hidden',
  },
  scoreFill: {
    height: '100%',
    backgroundColor: colors.success,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    width: '47%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    color: colors.textMuted,
    marginTop: 4,
    fontSize: 12,
  },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  infoText: {
    color: colors.text,
    fontSize: 15,
  },
});
