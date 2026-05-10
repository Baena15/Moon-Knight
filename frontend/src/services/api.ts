// ─── API Service ─────────────────
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

let onUnauthorized: (() => void) | null = null;

export function setOnUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  const token = await AsyncStorage.getItem('token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (networkErr: any) {
    throw new Error(' El servidor descansa');
  }

  if (res.status === 401) {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    onUnauthorized?.();
    throw new Error('Sesion expirada. Inicia sesion de nuevo.');
  }

  let data: any;
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    throw new Error(data.error || `Error ${res.status}`);
  }
  return data;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string) =>
    request<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  // Nights
  createNight: () =>
    request<{ night: any }>('/nights', { method: 'POST' }),

  getNights: () =>
    request<{ nights: any[] }>('/nights'),

  getActiveNight: () =>
    request<{ night: any | null }>('/nights/active'),

  completeNight: (id: string) =>
    request<{ night: any }>(`/nights/${id}/complete`, { method: 'PATCH' }),
  setNightTimer: (id: string, minutes: number, active: boolean) =>
    request<{ night: any }>(`/nights/${id}/timer`, {
      method: 'POST',
      body: JSON.stringify({ check_in_interval_minutes: minutes, timer_active: active }),
    }),

  // Tribe
  getTribe: () => request<{ members: any[] }>('/tribe'),
  addTribeMember: (member: any) =>
    request<{ member: any }>('/tribe', { method: 'POST', body: JSON.stringify(member) }),
  deleteTribeMember: (id: string) =>
    request<{ message: string }>(`/tribe/${id}`, { method: 'DELETE' }),

  // Routes
  getRoutes: () => request<{ routes: any[] }>('/routes'),
  getActiveRoute: () => request<{ route: any | null }>('/routes/active'),
  createRoute: (route: any) =>
    request<{ route: any }>('/routes', { method: 'POST', body: JSON.stringify(route) }),
  activateRoute: (id: string) =>
    request<{ route: any }>(`/routes/${id}/activate`, { method: 'PATCH' }),
  completeRoute: (id: string) =>
    request<{ route: any }>(`/routes/${id}/complete`, { method: 'PATCH' }),
  checkRouteLocation: (id: string, lat: number, lng: number) =>
    request<{ distance: number; isDeviated: boolean; route: any; alertedTribe: string[] }>(`/routes/${id}/check-location`, {
      method: 'POST',
      body: JSON.stringify({ latitude: lat, longitude: lng }),
    }),

  // Checkins
  getCheckins: () => request<{ checkins: any[] }>('/checkins'),
  getCheckinsByNight: (nightId: string) => request<{ checkins: any[] }>(`/checkins/night/${nightId}`),
  sendCheckin: (checkin: any) =>
    request<{ checkin: any }>('/checkins', { method: 'POST', body: JSON.stringify(checkin) }),
  sendMissedCheckin: (nightId: string, minutesLate: number) =>
    request<{ checkin: any; alerted: string[] }>('/checkins/missed', {
      method: 'POST',
      body: JSON.stringify({ night_id: nightId, minutes_late: minutesLate }),
    }),

  // Memories
  getMemories: (nightId: string) => request<{ memories: any[] }>(`/memories/night/${nightId}`),
  addMemory: (memory: any) =>
    request<{ memory: any }>('/memories', { method: 'POST', body: JSON.stringify(memory) }),

  // Expenses
  getExpenses: (nightId: string) => request<{ expenses: any[]; total: number }>(`/expenses/night/${nightId}`),
  addExpense: (expense: any) =>
    request<{ expense: any }>('/expenses', { method: 'POST', body: JSON.stringify(expense) }),

  // Recovery
  getRecovery: (nightId: string) => request<{ night: any; events: any[]; expenses: any[]; checkins: any[]; summary: any }>(`/recovery/night/${nightId}`),
  getExcuse: () => request<{ excuse: string }>('/recovery/excuse'),
  getRecoveryPlan: () => request<{ plan: any[] }>('/recovery/plan'),

  // Summary
  getSummary: (nightId: string) => request<{ summary: any }>(`/summary/night/${nightId}`),
  generateSummary: (nightId: string) =>
    request<{ summary: any }>(`/nights/${nightId}/summarize`, { method: 'POST' }),
};
