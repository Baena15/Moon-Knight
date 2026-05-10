-- ─── Moon Knight Schema ─────────────────

-- Profiles (usuarios)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  emergency_pin TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Nights (cada salida nocturna)
CREATE TABLE IF NOT EXISTS nights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  total_expenses DECIMAL(10,2) DEFAULT 0,
  safety_score INTEGER DEFAULT 100,
  hangover_level INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tribe Members (contactos de confianza)
CREATE TABLE IF NOT EXISTS tribe_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  relation TEXT,
  can_see_location BOOLEAN DEFAULT true,
  can_receive_alerts BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Guardian Routes (rutas de regreso a casa)
CREATE TABLE IF NOT EXISTS guardian_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  night_id UUID REFERENCES nights(id) ON DELETE CASCADE,
  destination_name TEXT,
  destination_latitude DECIMAL(10, 8),
  destination_longitude DECIMAL(11, 8),
  destination_address TEXT,
  estimated_return_time TIMESTAMPTZ,
  transport_mode TEXT DEFAULT 'walking' CHECK (transport_mode IN ('walking', 'taxi', 'public', 'car')),
  status TEXT DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'completed', 'cancelled')),
  arrived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Events / Memories (memorias de la noche)
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  night_id UUID REFERENCES nights(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('text', 'voice', 'photo', 'ticket', 'location', 'system')),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  data TEXT,
  media_url TEXT,
  transcription TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Expenses (gastos nocturnos)
CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  night_id UUID REFERENCES nights(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  category TEXT DEFAULT 'otro' CHECK (category IN ('bebida', 'entrada', 'taxi', 'comida', 'otro')),
  description TEXT,
  location_name TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger para actualizar nights.total_expenses
CREATE OR REPLACE FUNCTION update_night_total_expenses()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE nights SET total_expenses = (
    SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE night_id = NEW.night_id
  ) WHERE id = NEW.night_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_night_expenses ON expenses;
CREATE TRIGGER trg_update_night_expenses
AFTER INSERT OR UPDATE OR DELETE ON expenses
FOR EACH ROW
EXECUTE FUNCTION update_night_total_expenses();

-- Check-ins (seguridad)
CREATE TABLE IF NOT EXISTS check_ins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  guardian_route_id UUID REFERENCES guardian_routes(id) ON DELETE SET NULL,
  night_id UUID REFERENCES nights(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'ok' CHECK (status IN ('ok', 'late', 'missed', 'sos')),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Summaries (resúmenes matutinos generados)
CREATE TABLE IF NOT EXISTS summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  night_id UUID REFERENCES nights(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  story TEXT,
  excuse TEXT,
  recovery_plan JSONB,
  sleep_quality TEXT,
  hydration_level TEXT,
  recommended_food TEXT,
  pain_level INTEGER,
  regret_index INTEGER,
  hero_moment TEXT,
  total_memories INTEGER DEFAULT 0,
  total_expenses DECIMAL(10,2) DEFAULT 0,
  total_checkins INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
