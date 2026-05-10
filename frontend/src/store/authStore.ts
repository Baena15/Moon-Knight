// ─── Auth Store (Zustand) ─────────────────
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  loadToken: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.login(email, password);
      await AsyncStorage.setItem('token', data.token);
      await AsyncStorage.setItem('user', JSON.stringify(data.user));
      set({ token: data.token, user: data.user, isLoading: false });
      console.log(`🌙 Conectado como ${data.user.name || data.user.display_name || data.user.email}`);
      return true;
    } catch (err: any) {
      const msg = err.message?.includes('El servidor descansa')
        ? 'El servidor descansa'
        : err.message?.includes('invalidas')
        ? 'Email o contraseña incorrectos'
        : err.message || 'Error al iniciar sesion';
      set({ error: msg, isLoading: false });
      console.error('💥 Error login:', err.message);
      return false;
    }
  },

  register: async (name, email, password) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.register(name, email, password);
      await AsyncStorage.setItem('token', data.token);
      await AsyncStorage.setItem('user', JSON.stringify(data.user));
      set({ token: data.token, user: data.user, isLoading: false });
      console.log(`🌙 Registro exitoso: ${data.user.name || data.user.display_name || data.user.email}`);
      return true;
    } catch (err: any) {
      const msg = err.message?.includes('El servidor descansa')
        ? 'El servidor descansa'
        : err.message || 'Error al registrarse';
      set({ error: msg, isLoading: false });
      console.error('💥 Error registro:', err.message);
      return false;
    }
  },

  logout: async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    set({ token: null, user: null, error: null });
  },

  loadToken: async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const userStr = await AsyncStorage.getItem('user');
      if (token && userStr) {
        const user = JSON.parse(userStr);
        set({ token, user });
      }
    } catch (err: any) {
      console.error('Error cargando token:', err.message);
    }
  },

  clearError: () => set({ error: null }),
}));
