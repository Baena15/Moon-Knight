// ─── Moon Knight Types ─────────────────

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface TribeMember {
  id: string;
  name: string;
  phone: string;
  relation: string;
  priority: number;
}

export interface GuardianRoute {
  id: string;
  name: string;
  destination: {
    lat: number;
    lng: number;
    address: string;
  };
  transportMode: 'walking' | 'taxi' | 'public' | 'car';
  estimatedArrival: string;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
}

export interface Checkin {
  id: string;
  type?: 'manual' | 'auto' | 'timer';
  status?: 'ok' | 'late' | 'missed' | 'sos';
  message?: string;
  note?: string;
  location?: {
    lat: number;
    lng: number;
  };
  latitude?: number;
  longitude?: number;
  timestamp?: string;
  created_at?: string;
  night_id?: string;
  guardian_route_id?: string;
}

export interface Memory {
  id: string;
  type: 'voice' | 'photo' | 'ticket' | 'text' | 'location' | 'system';
  content?: string;
  data?: string;
  transcription?: string;
  media_url?: string;
  metadata?: Record<string, any>;
  timestamp?: string;
  created_at?: string;
  latitude?: number;
  longitude?: number;
  night_id?: string;
}

export interface Expense {
  id: string;
  concept: string;
  amount: number;
  category: 'bebida' | 'entrada' | 'taxi' | 'comida' | 'otro';
  venue?: string;
  timestamp: string;
}

export interface RecoverySummary {
  sleepQuality: string;
  hydrationLevel: string;
  recommendedFood: string;
  painLevel: number;
  regretIndex: number;
  heroMoment: string;
}

export interface RecoveryPlanItem {
  time: string;
  action: string;
  done: boolean;
}

export interface NightSummary {
  tonightStatus?: string;
  tribeOnline?: number;
  guardianRoute?: string;
  totalSpent?: number;
  memoriesCaptured?: number;
  checkinsSent?: number;
  nextCheckin?: string;
  moonPhase?: string;
  message?: string;
  safetyScore?: number;
  // Morning AI summary fields
  story?: string;
  excuse?: string;
  recovery_plan?: RecoveryPlanItem[];
  sleep_quality?: string;
  hydration_level?: string;
  recommended_food?: string;
  pain_level?: number;
  regret_index?: number;
  hero_moment?: string;
  total_memories?: number;
  total_expenses?: number;
  total_checkins?: number;
  created_at?: string;
}
