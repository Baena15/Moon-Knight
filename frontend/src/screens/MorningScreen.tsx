// ─── Morning Screen (La Mañana Después — Resumen IA) ─────────────────
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNightStore } from '../store/nightStore';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/AppNavigator';

type MorningScreenProps = {
  navigation: StackNavigationProp<RootStackParamList, 'Morning'>;
  route: RouteProp<RootStackParamList, 'Morning'>;
};

export default function MorningScreen({ route }: MorningScreenProps) {
  const nightId = route.params?.nightId;
  const {
    summary,
    expenses,
    memories,
    checkins,
    activeRoute,
    isLoading,
    error,
    loadSummary,
    generateSummary,
    loadExpenses,
    loadMemories,
    getCheckinsByNight,
    generateExcuse,
    excuse,
  } = useNightStore();

  const [hasTriggered, setHasTriggered] = useState(false);

  useEffect(() => {
    if (nightId) {
      loadSummary(nightId);
      loadExpenses(nightId);
      loadMemories(nightId);
      getCheckinsByNight(nightId);
    }
  }, [nightId]);

  const handleGenerate = async () => {
    if (!nightId) return;
    setHasTriggered(true);
    await generateSummary(nightId);
  };

  const recoveryPlan = summary?.recovery_plan || [];
  const totalMemories = memories.length;
  const totalCheckins = checkins.length;
  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>☀️ La Mañana Después</Text>
      <Text style={styles.subheader}>{summary ? 'Tu noche resumida por IA' : 'Genera tu resumen matutino'}</Text>

      {isLoading && (
        <View style={styles.loadingCard}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>
            {hasTriggered ? 'El Oráculo de la Mañana está analizando tu noche...' : 'Cargando datos...'}
          </Text>
        </View>
      )}

      {error && (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
        </View>
      )}

      {/* Botón generar resumen */}
      {!summary && !isLoading && nightId && (
        <TouchableOpacity style={styles.generateBtn} onPress={handleGenerate}>
          <Text style={styles.generateBtnEmoji}>✨</Text>
          <Text style={styles.generateBtnText}>Generar resumen con IA</Text>
          <Text style={styles.generateBtnSub}>Analiza tus eventos, gastos y check-ins</Text>
        </TouchableOpacity>
      )}

      {/* Story / Historia */}
      {summary?.story && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📖 Tu historia de anoche</Text>
          <Text style={styles.storyText}>{summary.story}</Text>
        </View>
      )}

      {/* Diagnóstico matutino */}
      {summary && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🩺 Diagnóstico matutino</Text>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Calidad sueño</Text>
            <Text style={styles.statValue}>{summary.sleep_quality}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Hidratación</Text>
            <Text style={styles.statValue}>{summary.hydration_level}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Comida recomendada</Text>
            <Text style={styles.statValue}>{summary.recommended_food}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Dolor</Text>
            <Text style={styles.statValue}>{summary.pain_level}/10</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Índice arrepentimiento</Text>
            <Text style={styles.statValue}>{summary.regret_index}/10</Text>
          </View>
          {summary.hero_moment && (
            <Text style={styles.hero}>🦸 Momento héroe: {summary.hero_moment}</Text>
          )}
        </View>
      )}

      {/* Excusa para el curro */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>💼 Excusa para el curro</Text>
        {excuse ? (
          <Text style={styles.excuseText}>"{excuse}"</Text>
        ) : summary?.excuse ? (
          <Text style={styles.excuseText}>"{summary.excuse}"</Text>
        ) : (
          <Text style={styles.placeholderText}>Toca el botón para generar una excusa</Text>
        )}
        <TouchableOpacity style={styles.button} onPress={generateExcuse}>
          <Text style={styles.buttonText}>Generar otra excusa</Text>
        </TouchableOpacity>
      </View>

      {/* Stats rápidos */}
      {nightId && (
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statBoxNumber}>{totalMemories}</Text>
            <Text style={styles.statBoxLabel}>Memorias</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statBoxNumber}>{totalCheckins}</Text>
            <Text style={styles.statBoxLabel}>Check-ins</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statBoxNumber}>${totalExpenses.toFixed(2)}</Text>
            <Text style={styles.statBoxLabel}>Gastos</Text>
          </View>
        </View>
      )}

      {/* Gastos */}
      {expenses.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>💸 Gastos de anoche</Text>
          {expenses.map((e) => (
            <View key={e.id} style={styles.expenseRow}>
              <Text style={styles.expenseConcept}>{e.concept || e.category || 'Gasto'}</Text>
              <Text style={styles.expenseAmount}>${Number(e.amount).toFixed(2)}</Text>
            </View>
          ))}
          <View style={styles.expenseTotalRow}>
            <Text style={styles.expenseTotalLabel}>Total</Text>
            <Text style={styles.expenseTotalAmount}>${totalExpenses.toFixed(2)}</Text>
          </View>
        </View>
      )}

      {/* Memorias / Eventos */}
      {memories.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📝 Memorias capturadas</Text>
          {memories.map((m) => (
            <View key={m.id} style={styles.memoryRow}>
              <Text style={styles.memoryType}>{m.type === 'voice' ? '🎙️' : m.type === 'photo' ? '📸' : m.type === 'text' ? '📝' : '📍'}</Text>
              <Text style={styles.memoryText} numberOfLines={2}>
                {m.transcription || m.data || m.content || 'Sin contenido'}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Check-ins */}
      {checkins.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>✅ Check-ins enviados</Text>
          {checkins.map((c) => (
            <View key={c.id} style={styles.checkinRow}>
              <Text style={styles.checkinStatus}>
                {c.status === 'ok' ? '✅' : c.status === 'sos' ? '🚨' : c.status === 'missed' ? '❌' : '⏰'}
              </Text>
              <Text style={styles.checkinText}>{c.note || 'Check-in automático'}</Text>
              <Text style={styles.checkinTime}>
                {new Date(c.created_at || Date.now()).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Ruta del Guardián */}
      {activeRoute && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🛡️ Ruta del Guardián</Text>
          <Text style={styles.routeText}>Destino: {activeRoute.destination_name || 'Casa'}</Text>
          <Text style={styles.routeText}>Estado: {activeRoute.status}</Text>
          {activeRoute.arrived_at && (
            <Text style={styles.routeText}>
              Llegada: {new Date(activeRoute.arrived_at).toLocaleTimeString('es-ES')}
            </Text>
          )}
        </View>
      )}

      {/* Plan de recuperación */}
      {recoveryPlan.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📋 Plan de recuperación</Text>
          {recoveryPlan.map((item: any, idx: number) => (
            <View key={idx} style={styles.planRow}>
              <Text style={styles.planTime}>{item.time}</Text>
              <Text style={styles.planAction}>{item.action}</Text>
            </View>
          ))}
        </View>
      )}

      {!nightId && !isLoading && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No hay noche seleccionada</Text>
          <Text style={styles.emptySub}>Inicia una noche primero para ver tu resumen</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingBottom: 48 },
  header: {
    fontSize: 28,
    color: colors.text,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subheader: {
    color: colors.textMuted,
    marginBottom: 20,
  },
  loadingCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  loadingText: {
    color: colors.textMuted,
    marginTop: 12,
    textAlign: 'center',
  },
  errorCard: {
    backgroundColor: 'rgba(233, 69, 96, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  errorText: {
    color: colors.danger,
    textAlign: 'center',
  },
  generateBtn: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  generateBtnEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  generateBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  generateBtnSub: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    marginTop: 4,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  storyText: {
    color: colors.textMuted,
    fontStyle: 'italic',
    lineHeight: 22,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statLabel: {
    color: colors.textMuted,
  },
  statValue: {
    color: colors.text,
    fontWeight: '600',
  },
  hero: {
    color: colors.accent,
    marginTop: 8,
    fontWeight: '600',
  },
  excuseText: {
    color: colors.secondary,
    fontStyle: 'italic',
    marginBottom: 12,
    fontSize: 16,
  },
  placeholderText: {
    color: colors.textMuted,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statBoxNumber: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: 'bold',
  },
  statBoxLabel: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  expenseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  expenseConcept: {
    color: colors.text,
  },
  expenseAmount: {
    color: colors.danger,
    fontWeight: 'bold',
  },
  expenseTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  expenseTotalLabel: {
    color: colors.text,
    fontWeight: 'bold',
  },
  expenseTotalAmount: {
    color: colors.danger,
    fontWeight: 'bold',
    fontSize: 16,
  },
  memoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  memoryType: {
    fontSize: 16,
    marginRight: 8,
  },
  memoryText: {
    color: colors.textMuted,
    flex: 1,
  },
  checkinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  checkinStatus: {
    fontSize: 16,
    marginRight: 8,
  },
  checkinText: {
    color: colors.textMuted,
    flex: 1,
  },
  checkinTime: {
    color: colors.textMuted,
    fontSize: 12,
  },
  routeText: {
    color: colors.textMuted,
    marginBottom: 4,
  },
  planRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  planTime: {
    color: colors.primary,
    width: 50,
    fontWeight: 'bold',
  },
  planAction: {
    color: colors.textMuted,
    flex: 1,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: {
    color: colors.text,
    fontWeight: 'bold',
    fontSize: 16,
  },
  emptySub: {
    color: colors.textMuted,
    marginTop: 8,
    textAlign: 'center',
  },
});
