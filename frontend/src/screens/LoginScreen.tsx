// ─── Login Screen ─────────────────
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/AppNavigator';

type LoginScreenProps = {
  navigation: StackNavigationProp<RootStackParamList, 'Login'>;
};

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const { login, register, isLoading, error, clearError } = useAuthStore();

  const handleSubmit = async () => {
    clearError();
    let ok: boolean;
    if (isRegister) {
      ok = await register(name, email, password);
    } else {
      ok = await login(email, password);
    }
    if (ok) {
      navigation.replace('Home');
    }
  };

  const getErrorMessage = () => {
    if (!error) return null;
    if (error.includes('servidor descansa')) return 'El servidor descansa 😴';
    if (error.includes('incorrectos') || error.includes('invalidas')) return 'Email o contraseña incorrectos';
    return error;
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.emoji}>🌙</Text>
      <Text style={styles.title}>Moon Knight</Text>
      <Text style={styles.subtitle}>
        {isRegister
          ? 'Unete a la tribu nocturna'
          : 'Porque la noche no deberia ser un agujero negro'}
      </Text>

      {isRegister && (
        <TextInput
          style={styles.input}
          placeholder="Tu nombre de guardian"
          placeholderTextColor={colors.textMuted}
          value={name}
          onChangeText={setName}
        />
      )}

      <TextInput
        style={styles.input}
        placeholder="Correo electronico"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Contrasena"
        placeholderTextColor={colors.textMuted}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {error && <Text style={styles.error}>{getErrorMessage()}</Text>}

      <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={isLoading}>
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            {isRegister ? 'Crear cuenta' : 'Entrar a la noche'}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => { setIsRegister(!isRegister); clearError(); }}>
        <Text style={styles.link}>
          {isRegister ? 'Ya eres de la tribu? Entra' : 'Nuevo guardian? Registrate'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: colors.background,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 64,
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    color: colors.text,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  input: {
    backgroundColor: colors.card,
    color: colors.text,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    width: '100%',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
    width: '100%',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  link: {
    color: colors.secondary,
    textAlign: 'center',
    marginTop: 24,
  },
  error: {
    color: colors.danger,
    textAlign: 'center',
    marginBottom: 12,
    fontWeight: '600',
  },
});
