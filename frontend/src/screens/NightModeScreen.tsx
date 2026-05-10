// ─── Night Mode Screen (Modo Noche Activo) ─────────────────
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { useNightStore } from '../store/nightStore';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/colors';
import {
  requestNotificationPermissions,
  scheduleCheckInNotification,
  cancelAllNotifications,
  sendMissedCheckInAlert,
} from '../services/notifications';
import {
  requestAudioPermissions,
  startRecording,
  stopRecording,
  playRecording,
  deleteRecording,
} from '../services/voiceNotes';
import { transcribeAudio } from '../services/whisper';

const TIMER_OPTIONS = [15, 30, 45, 60];

interface VoiceNote {
  id: string;
  uri: string;
  text: string;
  duration: number;
  timestamp: string;
}

export default function NightModeScreen() {
  const [note, setNote] = useState('');
  const [expenseConcept, setExpenseConcept] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [timerMinutes, setTimerMinutes] = useState(30);
  const [timerActive, setTimerActive] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [lastCheckin, setLastCheckin] = useState<Date | null>(null);

  // Voice notes state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [transcription, setTranscription] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNote[]>([]);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const maxRecordingRef = useRef<NodeJS.Timeout | null>(null);

  const {
    activeNight,
    checkins,
    memories,
    expenses,
    sendCheckin,
    addMemory,
    addExpense,
    setNightTimer,
    loadCheckins,
    loadMemories,
    loadExpenses,
  } = useNightStore();

  const countdownRef = useRef<NodeJS.Timeout | null>(null);
  const missedRef = useRef<NodeJS.Timeout | null>(null);
  const sosRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadCheckins();
    if (activeNight?.id) {
      loadMemories(activeNight.id);
      loadExpenses(activeNight.id);
    }
    requestNotificationPermissions();
    requestAudioPermissions();

    if (activeNight?.timer_active && activeNight?.check_in_interval_minutes) {
      setTimerMinutes(activeNight.check_in_interval_minutes);
      setTimerActive(true);
      startCountdown(activeNight.check_in_interval_minutes * 60);
    }

    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (missedRef.current) clearTimeout(missedRef.current);
      if (sosRef.current) clearTimeout(sosRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (maxRecordingRef.current) clearTimeout(maxRecordingRef.current);
    };
  }, []);

  const startCountdown = (seconds: number) => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(seconds);

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleToggleTimer = async (value: boolean) => {
    if (!activeNight) {
      Alert.alert('Sin noche activa', 'Inicia una noche primero');
      return;
    }
    setTimerActive(value);
    await setNightTimer(activeNight.id, timerMinutes, value);

    if (value) {
      await scheduleCheckInNotification(timerMinutes);
      startCountdown(timerMinutes * 60);
      missedRef.current = setTimeout(() => {
        handleMissedCheckin(5);
      }, (timerMinutes + 5) * 60 * 1000);
      sosRef.current = setTimeout(() => {
        handleMissedCheckin(15);
      }, (timerMinutes + 15) * 60 * 1000);
    } else {
      await cancelAllNotifications();
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (missedRef.current) clearTimeout(missedRef.current);
      if (sosRef.current) clearTimeout(sosRef.current);
      setCountdown(0);
    }
  };

  const handleCheckin = async () => {
    if (!activeNight) return;
    try {
      await sendCheckin({
        night_id: activeNight.id,
        status: 'ok',
        note: note || 'Check-in manual desde app',
      });
      setLastCheckin(new Date());
      setNote('');
      Alert.alert('✅ Check-in enviado', 'Tu tribu sabe que estas bien');

      if (timerActive) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        if (missedRef.current) clearTimeout(missedRef.current);
        if (sosRef.current) clearTimeout(sosRef.current);
        await scheduleCheckInNotification(timerMinutes);
        startCountdown(timerMinutes * 60);
        missedRef.current = setTimeout(() => handleMissedCheckin(5), (timerMinutes + 5) * 60 * 1000);
        sosRef.current = setTimeout(() => handleMissedCheckin(15), (timerMinutes + 15) * 60 * 1000);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleMissedCheckin = async (minutesLate: number) => {
    if (!activeNight) return;
    try {
      const data = await useNightStore.getState().sendMissedCheckin(activeNight.id, minutesLate);
      if (data) {
        await sendMissedCheckInAlert(minutesLate);
        console.log(`⚠️ Check-in perdido: ${minutesLate}min. Alertados:`, data.alerted?.join(', '));
      }
    } catch (err: any) {
      console.error('Error missed checkin:', err.message);
    }
  };

  const handleSOS = () => {
    Alert.alert(
      '🚨 SOS',
      'Se ha notificado a tu tribu con tu ubicacion',
      [{ text: 'OK' }]
    );
  };

  const handleAddMemory = () => {
    if (!note.trim()) return;
    addMemory({ type: 'text', content: note });
    setNote('');
  };

  const handleAddExpense = () => {
    if (!expenseConcept || !expenseAmount) return;
    addExpense({
      concept: expenseConcept,
      amount: parseFloat(expenseAmount),
      category: 'otro',
    });
    setExpenseConcept('');
    setExpenseAmount('');
  };

  // ─── Voice Note Handlers ─────────────────
  const handleStartRecording = async () => {
    try {
      const granted = await requestAudioPermissions();
      if (!granted) {
        Alert.alert('Permiso denegado', 'Necesitamos acceso al microfono');
        return;
      }
      await startRecording();
      setIsRecording(true);
      setRecordingSeconds(0);
      setRecordingUri(null);
      setTranscription('');

      // Contador de segundos
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      // Auto-stop a los 30 segundos
      maxRecordingRef.current = setTimeout(() => {
        handleStopRecording();
      }, 30000);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleStopRecording = async () => {
    try {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (maxRecordingRef.current) clearTimeout(maxRecordingRef.current);

      const uri = await stopRecording();
      setIsRecording(false);

      if (uri) {
        setRecordingUri(uri);
        setIsTranscribing(true);
        try {
          const text = await transcribeAudio(uri);
          setTranscription(text);
        } catch (err: any) {
          Alert.alert('Error de transcripcion', err.message);
          setTranscription('(No se pudo transcribir)');
        } finally {
          setIsTranscribing(false);
        }
      }
    } catch (err: any) {
      Alert.alert('Error', err.message);
      setIsRecording(false);
    }
  };

  const handleSaveVoiceNote = async () => {
    if (!recordingUri || !activeNight) return;
    try {
      await addMemory({
        type: 'voice',
        content: transcription || '(Nota de voz sin transcripcion)',
        night_id: activeNight.id,
        media_url: recordingUri,
        transcription: transcription,
      });

      const newNote: VoiceNote = {
        id: Date.now().toString(),
        uri: recordingUri,
        text: transcription,
        duration: recordingSeconds,
        timestamp: new Date().toISOString(),
      };
      setVoiceNotes((prev) => [newNote, ...prev]);

      setRecordingUri(null);
      setTranscription('');
      setRecordingSeconds(0);
      Alert.alert('💾 Nota guardada', transcription || 'Nota de voz guardada');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleDiscardVoiceNote = () => {
    if (recordingUri) {
      deleteRecording(recordingUri);
    }
    setRecordingUri(null);
    setTranscription('');
    setRecordingSeconds(0);
  };

  const handlePlayVoiceNote = async (uri: string) => {
    try {
      await playRecording(uri);
    } catch (err: any) {
      Alert.alert('Error', 'No se pudo reproducir el audio');
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>🌑 Modo Noche</Text>
      <Text style={styles.subheader}>Tu cerebro puede fallar, Moon Knight no</Text>

      {/* Timer de seguridad */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>⏱️ Timer de Seguridad</Text>
        <View style={styles.timerRow}>
          {TIMER_OPTIONS.map((min) => (
            <TouchableOpacity
              key={min}
              style={[styles.timerBtn, timerMinutes === min && styles.timerBtnActive]}
              onPress={() => setTimerMinutes(min)}
            >
              <Text style={[styles.timerBtnText, timerMinutes === min && styles.timerBtnTextActive]}>
                {min}m
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Activar check-ins automáticos</Text>
          <Switch
            value={timerActive}
            onValueChange={handleToggleTimer}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#fff"
          />
        </View>
        {timerActive && countdown > 0 && (
          <Text style={styles.countdown}>Próximo check-in: {formatTime(countdown)}</Text>
        )}
      </View>

      {/* Check-in manual grande */}
      <TouchableOpacity style={styles.checkinBtn} onPress={handleCheckin}>
        <Text style={styles.checkinBtnText}>✅ ESTOY BIEN</Text>
        {lastCheckin && (
          <Text style={styles.lastCheckin}>Último: {lastCheckin.toLocaleTimeString('es-ES')}</Text>
        )}
      </TouchableOpacity>

      {/* SOS */}
      <View style={styles.actionsRow}>
        <TouchableOpacity style={[styles.actionBtn, styles.sosBtn]} onPress={handleSOS}>
          <Text style={styles.actionText}>🚨 SOS</Text>
        </TouchableOpacity>
      </View>

      {/* ─── NOTAS DE VOZ ───────────────── */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🎙️ Nota de Voz</Text>

        {!recordingUri && !isRecording && (
          <TouchableOpacity style={styles.recordBtn} onPress={handleStartRecording}>
            <Text style={styles.recordBtnText}>🎙️ GRABAR NOTA DE VOZ</Text>
            <Text style={styles.recordHint}>Máximo 30 segundos</Text>
          </TouchableOpacity>
        )}

        {isRecording && (
          <View style={styles.recordingActive}>
            <View style={styles.waveform}>
              <View style={[styles.waveBar, { height: 20 + Math.random() * 40 }]} />
              <View style={[styles.waveBar, { height: 20 + Math.random() * 40 }]} />
              <View style={[styles.waveBar, { height: 20 + Math.random() * 40 }]} />
              <View style={[styles.waveBar, { height: 20 + Math.random() * 40 }]} />
              <View style={[styles.waveBar, { height: 20 + Math.random() * 40 }]} />
              <View style={[styles.waveBar, { height: 20 + Math.random() * 40 }]} />
              <View style={[styles.waveBar, { height: 20 + Math.random() * 40 }]} />
            </View>
            <Text style={styles.recordingTime}>Grabando... {recordingSeconds}s</Text>
            <TouchableOpacity style={styles.stopRecordBtn} onPress={handleStopRecording}>
              <Text style={styles.stopRecordText}>⏹️ Detener</Text>
            </TouchableOpacity>
          </View>
        )}

        {recordingUri && !isRecording && (
          <View style={styles.transcriptionBox}>
            {isTranscribing ? (
              <View style={styles.transcribingBox}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.transcribingText}>Transcribiendo...</Text>
              </View>
            ) : (
              <>
                <Text style={styles.transcriptionLabel}>📝 Transcripcion:</Text>
                <Text style={styles.transcriptionText}>{transcription || '(Sin texto)'}</Text>
                <View style={styles.voiceActions}>
                  <TouchableOpacity style={[styles.voiceActionBtn, styles.saveBtn]} onPress={handleSaveVoiceNote}>
                    <Text style={styles.saveBtnText}>💾 Guardar en mi noche</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.voiceActionBtn, styles.discardBtn]} onPress={handleDiscardVoiceNote}>
                    <Text style={styles.discardBtnText}>🗑️ Borrar</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        )}
      </View>

      {/* Notas guardadas */}
      {voiceNotes.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📝 Notas de esta noche</Text>
          {voiceNotes.map((vn) => (
            <TouchableOpacity key={vn.id} style={styles.voiceNoteItem} onPress={() => handlePlayVoiceNote(vn.uri)}>
              <Text style={styles.voiceNoteEmoji}>▶️</Text>
              <View style={styles.voiceNoteInfo}>
                <Text style={styles.voiceNoteText} numberOfLines={2}>{vn.text || '(Nota de voz)'}</Text>
                <Text style={styles.voiceNoteMeta}>
                  {vn.duration}s — {new Date(vn.timestamp).toLocaleTimeString('es-ES')}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Nota rápida de texto */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>✏️ Nota de Texto</Text>
        <TextInput
          style={styles.input}
          placeholder="Qué está pasando ahora..."
          placeholderTextColor={colors.textMuted}
          value={note}
          onChangeText={setNote}
        />
        <TouchableOpacity style={styles.button} onPress={handleAddMemory}>
          <Text style={styles.buttonText}>Guardar memoria</Text>
        </TouchableOpacity>
      </View>

      {/* Gasto rápido */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>💸 Gasto Rápido</Text>
        <TextInput
          style={styles.input}
          placeholder="Concepto"
          placeholderTextColor={colors.textMuted}
          value={expenseConcept}
          onChangeText={setExpenseConcept}
        />
        <TextInput
          style={styles.input}
          placeholder="Cantidad (€)"
          placeholderTextColor={colors.textMuted}
          keyboardType="numeric"
          value={expenseAmount}
          onChangeText={setExpenseAmount}
        />
        <TouchableOpacity style={styles.button} onPress={handleAddExpense}>
          <Text style={styles.buttonText}>Añadir gasto</Text>
        </TouchableOpacity>
      </View>

      {/* Resumen */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📊 Esta noche</Text>
        <Text style={styles.statText}>Check-ins: {checkins.length}</Text>
        <Text style={styles.statText}>Memorias: {memories.length}</Text>
        <Text style={styles.statText}>Gastos: {expenses.length}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24 },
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
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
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
  timerRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  timerBtn: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  timerBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  timerBtnText: {
    color: colors.textMuted,
    fontWeight: '600',
  },
  timerBtnTextActive: {
    color: '#fff',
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
  countdown: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 8,
  },
  checkinBtn: {
    backgroundColor: colors.success,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  checkinBtnText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  lastCheckin: {
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
    fontSize: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  sosBtn: { backgroundColor: colors.danger },
  actionText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  // Voice notes
  recordBtn: {
    backgroundColor: colors.accent,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  recordBtnText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  recordHint: {
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
    fontSize: 12,
  },
  recordingActive: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
    height: 60,
  },
  waveBar: {
    width: 8,
    backgroundColor: colors.danger,
    borderRadius: 4,
  },
  recordingTime: {
    color: colors.danger,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  stopRecordBtn: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    borderWidth: 2,
    borderColor: colors.danger,
  },
  stopRecordText: {
    color: colors.danger,
    fontWeight: 'bold',
    fontSize: 16,
  },
  transcriptionBox: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
  },
  transcribingBox: {
    alignItems: 'center',
    padding: 20,
  },
  transcribingText: {
    color: colors.textMuted,
    marginTop: 12,
  },
  transcriptionLabel: {
    color: colors.primary,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  transcriptionText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  voiceActions: {
    flexDirection: 'row',
    gap: 12,
  },
  voiceActionBtn: {
    flex: 1,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  saveBtn: {
    backgroundColor: colors.success,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  discardBtn: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  discardBtnText: {
    color: colors.textMuted,
  },
  voiceNoteItem: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    alignItems: 'center',
  },
  voiceNoteEmoji: {
    fontSize: 20,
    marginRight: 10,
  },
  voiceNoteInfo: {
    flex: 1,
  },
  voiceNoteText: {
    color: colors.text,
    fontSize: 14,
  },
  voiceNoteMeta: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  input: {
    backgroundColor: colors.background,
    color: colors.text,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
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
  statText: {
    color: colors.textMuted,
    marginBottom: 4,
  },
});
