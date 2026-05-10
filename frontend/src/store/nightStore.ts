// ─── Night Store (Zustand) ─────────────────
import { create } from 'zustand';
import { api } from '../services/api';
import { NightSummary, GuardianRoute, Checkin, Memory, Expense, RecoverySummary, RecoveryPlanItem } from '../types';

interface NightState {
  activeNight: any | null;
  activeRoute: any | null;
  summary: NightSummary | null;
  routes: GuardianRoute[];
  checkins: Checkin[];
  memories: Memory[];
  expenses: Expense[];
  recoverySummary: RecoverySummary | null;
  recoveryPlan: RecoveryPlanItem[];
  story: string | null;
  excuse: string | null;
  isLoading: boolean;
  error: string | null;

  createNight: () => Promise<any | null>;
  loadActiveNight: () => Promise<void>;
  loadActiveRoute: () => Promise<void>;
  setNightTimer: (nightId: string, minutes: number, active: boolean) => Promise<void>;
  sendCheckin: (checkin: any) => Promise<void>;
  sendMissedCheckin: (nightId: string, minutesLate: number) => Promise<any>;
  getCheckinsByNight: (nightId: string) => Promise<any[]>;
  loadSummary: (nightId: string) => Promise<void>;
  generateSummary: (nightId: string) => Promise<void>;
  loadRoutes: () => Promise<void>;
  loadCheckins: () => Promise<void>;
  loadMemories: (nightId: string) => Promise<void>;
  loadExpenses: (nightId: string) => Promise<void>;
  loadRecovery: () => Promise<void>;
  generateExcuse: () => Promise<void>;
  addMemory: (memory: any) => Promise<void>;
  addExpense: (expense: any) => Promise<void>;
  createRoute: (route: any) => Promise<void>;
  activateRoute: (id: string) => Promise<void>;
  completeRoute: (id: string) => Promise<void>;
  checkRouteLocation: (id: string, lat: number, lng: number) => Promise<any>;
}

export const useNightStore = create<NightState>((set) => ({
  activeNight: null,
  activeRoute: null,
  summary: null,
  routes: [],
  checkins: [],
  memories: [],
  expenses: [],
  recoverySummary: null,
  recoveryPlan: [],
  story: null,
  excuse: null,
  isLoading: false,
  error: null,

  createNight: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.createNight();
      set({ activeNight: data.night, isLoading: false });
      return data.night;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      return null;
    }
  },

  loadActiveNight: async () => {
    try {
      const data = await api.getActiveNight();
      set({ activeNight: data.night });
    } catch (err: any) {
      console.error('Error cargando noche activa:', err.message);
    }
  },

  loadSummary: async (nightId) => {
    set({ isLoading: true });
    try {
      const data = await api.getSummary(nightId);
      set({ summary: data.summary, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  generateSummary: async (nightId) => {
    set({ isLoading: true });
    try {
      const data = await api.generateSummary(nightId);
      set({ summary: data.summary, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  loadRoutes: async () => {
    set({ isLoading: true });
    try {
      const data = await api.getRoutes();
      set({ routes: data.routes, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  loadActiveRoute: async () => {
    try {
      const data = await api.getActiveRoute();
      if (data.route) {
        set((state) => ({
          activeRoute: data.route,
          routes: state.routes.map((r) => (r.id === data.route.id ? data.route : r)),
        }));
      } else {
        set({ activeRoute: null });
      }
    } catch (err: any) {
      console.error('Error cargando ruta activa:', err.message);
    }
  },

  loadCheckins: async () => {
    set({ isLoading: true });
    try {
      const data = await api.getCheckins();
      set({ checkins: data.checkins, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  loadMemories: async (nightId) => {
    set({ isLoading: true });
    try {
      const data = await api.getMemories(nightId);
      set({ memories: data.memories, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  loadExpenses: async (nightId) => {
    set({ isLoading: true });
    try {
      const data = await api.getExpenses(nightId);
      set({ expenses: data.expenses, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  loadRecovery: async () => {
    set({ isLoading: true });
    try {
      const [excuseData, planData] = await Promise.all([
        api.getExcuse(),
        api.getRecoveryPlan(),
      ]);
      set({
        excuse: excuseData.excuse,
        recoveryPlan: planData.plan,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  generateExcuse: async () => {
    set({ isLoading: true });
    try {
      const data = await api.getExcuse();
      set({ excuse: data.excuse, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  addMemory: async (memory) => {
    try {
      const data = await api.addMemory(memory);
      set((state) => ({ memories: [...state.memories, data.memory] }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  addExpense: async (expense) => {
    try {
      const data = await api.addExpense(expense);
      set((state) => ({ expenses: [...state.expenses, data.expense] }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  setNightTimer: async (nightId, minutes, active) => {
    try {
      const data = await api.setNightTimer(nightId, minutes, active);
      if (data.night) {
        set((state) => ({
          activeNight: state.activeNight?.id === nightId ? data.night : state.activeNight,
        }));
      }
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  sendCheckin: async (checkin) => {
    try {
      const data = await api.sendCheckin(checkin);
      set((state) => ({ checkins: [...state.checkins, data.checkin] }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  sendMissedCheckin: async (nightId, minutesLate) => {
    try {
      const data = await api.sendMissedCheckin(nightId, minutesLate);
      return data;
    } catch (err: any) {
      set({ error: err.message });
      return null;
    }
  },

  getCheckinsByNight: async (nightId) => {
    try {
      const data = await api.getCheckinsByNight(nightId);
      set({ checkins: data.checkins });
      return data.checkins;
    } catch (err: any) {
      set({ error: err.message });
      return [];
    }
  },

  createRoute: async (route) => {
    try {
      const data = await api.createRoute(route);
      set((state) => ({ routes: [...state.routes, data.route] }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  activateRoute: async (id) => {
    try {
      const data = await api.activateRoute(id);
      set((state) => ({
        routes: state.routes.map((r) => (r.id === id ? data.route : r)),
      }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  completeRoute: async (id) => {
    try {
      const data = await api.completeRoute(id);
      set((state) => ({
        routes: state.routes.map((r) => (r.id === id ? data.route : r)),
      }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  checkRouteLocation: async (id, lat, lng) => {
    try {
      const data = await api.checkRouteLocation(id, lat, lng);
      return data;
    } catch (err: any) {
      set({ error: err.message });
      return null;
    }
  },
}));
