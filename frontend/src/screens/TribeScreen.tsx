// ─── Tribe Screen (Mi Tribu) ─────────────────
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../services/api';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/AppNavigator';

type TribeScreenProps = {
  navigation: StackNavigationProp<RootStackParamList, 'Tribe'>;
};

interface TribeMember {
  id: string;
  display_name: string;
  phone: string;
  relation?: string;
  can_see_location: boolean;
  can_receive_alerts: boolean;
  priority: number;
}

export default function TribeScreen({ navigation }: TribeScreenProps) {
  const [members, setMembers] = useState<TribeMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  // Formulario nuevo contacto
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('');
  const [canSeeLocation, setCanSeeLocation] = useState(true);
  const [canReceiveAlerts, setCanReceiveAlerts] = useState(true);

  const loadTribe = async () => {
    setLoading(true);
    try {
      const data = await api.getTribe();
      setMembers(data.members || []);
    } catch (err: any) {
      console.error('Error cargando tribu:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadTribe();
    }, [])
  );

  const handleSave = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Faltan datos', 'Nombre y telefono son obligatorios');
      return;
    }
    setSaving(true);
    try {
      await api.addTribeMember({
        display_name: name.trim(),
        phone: phone.trim(),
        relation: relation.trim() || null,
        can_see_location: canSeeLocation,
        can_receive_alerts: canReceiveAlerts,
        priority: 1,
      });
      setModalVisible(false);
      resetForm();
      await loadTribe();
      Alert.alert('👥 Tribu actualizada', `${name.trim()} ahora esta en tu tribu`);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (member: TribeMember) => {
    Alert.alert(
      'Eliminar de la tribu',
      `Eliminar a ${member.display_name} de tu tribu?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteTribeMember(member.id);
              await loadTribe();
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setRelation('');
    setCanSeeLocation(true);
    setCanReceiveAlerts(true);
  };

  const renderMember = (member: TribeMember) => (
    <View key={member.id} style={styles.memberCard}>
      <View style={styles.memberHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {member.display_name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>{member.display_name}</Text>
          <Text style={styles.memberPhone}>📱 {member.phone}</Text>
          {member.relation && (
            <Text style={styles.memberRelation}>{member.relation}</Text>
          )}
        </View>
        <TouchableOpacity onPress={() => handleDelete(member)} style={styles.deleteBtn}>
          <Text style={styles.deleteText}>🗑️</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.permissionsRow}>
        <View style={styles.permission}>
          <Text style={styles.permissionText}>
            {member.can_see_location ? '📍 Ubicacion' : '❌ Sin ubicacion'}
          </Text>
        </View>
        <View style={styles.permission}>
          <Text style={styles.permissionText}>
            {member.can_receive_alerts ? '🚨 Alertas' : '❌ Sin alertas'}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.header}>👥 Mi Tribu</Text>
        <Text style={styles.subheader}>
          {members.length > 0
            ? `Tienes ${members.length} guardian${members.length > 1 ? 'es' : ''} de confianza`
            : 'La tribu es sagrada. Añade a alguien de confianza.'}
        </Text>

        {loading && members.length === 0 && (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        )}

        {members.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🌑</Text>
            <Text style={styles.emptyTitle}>Aun no tienes tribu</Text>
            <Text style={styles.emptyDesc}>
              Añade a 1-3 personas de confianza que te cuiden cuando sales.
            </Text>
          </View>
        )}

        {members.map(renderMember)}
      </ScrollView>

      {/* Boton flotante */}
      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Text style={styles.fabText}>➕</Text>
      </TouchableOpacity>

      {/* Modal añadir contacto */}
      <Modal
        animationType="slide"
        transparent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>➕ Añadir a la tribu</Text>

            <TextInput
              style={styles.input}
              placeholder="Nombre *"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Telefono *"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
            <TextInput
              style={styles.input}
              placeholder="Relacion (pareja, amigo, hermano...)"
              placeholderTextColor={colors.textMuted}
              value={relation}
              onChangeText={setRelation}
            />

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Puede ver mi ubicacion</Text>
              <Switch
                value={canSeeLocation}
                onValueChange={setCanSeeLocation}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#fff"
              />
            </View>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Recibe alertas de emergencia</Text>
              <Switch
                value={canReceiveAlerts}
                onValueChange={setCanReceiveAlerts}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#fff"
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => { setModalVisible(false); resetForm(); }}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveBtnText}>Guardar en mi tribu</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingBottom: 100 },
  header: {
    fontSize: 28,
    color: colors.text,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subheader: {
    color: colors.textMuted,
    marginBottom: 24,
  },
  memberCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: 'bold',
  },
  memberPhone: {
    color: colors.textMuted,
    marginTop: 2,
  },
  memberRelation: {
    color: colors.accent,
    marginTop: 2,
    fontSize: 12,
    textTransform: 'capitalize',
  },
  deleteBtn: {
    padding: 8,
  },
  deleteText: {
    fontSize: 18,
  },
  permissionsRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  permission: {
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  permissionText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 60,
    paddingHorizontal: 20,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    color: colors.text,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptyDesc: {
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: {
    fontSize: 28,
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 22,
    color: colors.text,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  input: {
    backgroundColor: colors.background,
    color: colors.text,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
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
    fontSize: 15,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  modalBtn: {
    flex: 1,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  cancelBtn: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelBtnText: {
    color: colors.text,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: colors.primary,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});
