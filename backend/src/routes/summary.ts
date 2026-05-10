// ─── Summary Routes (Resumen IA — La Mañana Después) ─────────────────
import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { pool } from '../db';

const router = Router();

// ─── Helpers ─────────────────
function formatDate(d: string | Date | null): string {
  if (!d) return 'desconocida';
  const date = new Date(d);
  return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);
}

// ─── Build OpenAI prompt from night data ─────────────────
function buildPrompt(night: any, events: any[], expenses: any[], checkins: any[], route: any | null): string {
  const eventLines = events.length
    ? events.map((e, i) => {
        const time = formatDate(e.created_at);
        if (e.type === 'voice' && e.transcription) return `  ${i + 1}. [${time}] Nota de voz: "${e.transcription}"`;
        if (e.type === 'text') return `  ${i + 1}. [${time}] Nota: "${e.data}"`;
        if (e.type === 'photo') return `  ${i + 1}. [${time}] Foto: ${e.data || 'sin descripción'}`;
        if (e.type === 'location') return `  ${i + 1}. [${time}] Ubicación guardada`;
        if (e.type === 'ticket') return `  ${i + 1}. [${time}] Ticket / entrada`;
        return `  ${i + 1}. [${time}] Evento ${e.type}`;
      }).join('\n')
    : '  (Sin eventos registrados)';

  const expenseLines = expenses.length
    ? expenses.map((e, i) => `  ${i + 1}. ${e.description || e.category || 'gasto'} — ${formatCurrency(e.amount)}`).join('\n')
    : '  (Sin gastos registrados)';

  const checkinLines = checkins.length
    ? checkins.map((c, i) => {
        const time = formatDate(c.created_at);
        const statusEmoji = c.status === 'ok' ? '✅' : c.status === 'sos' ? '🚨' : c.status === 'missed' ? '❌' : '⏰';
        return `  ${i + 1}. [${time}] ${statusEmoji} ${c.note || 'Check-in automático'}`;
      }).join('\n')
    : '  (Sin check-ins registrados)';

  const routeLine = route
    ? `  Destino: ${route.destination_name || 'Casa'} (${route.destination_address || 'sin dirección'})\n  Estado: ${route.status}\n  Llegada: ${formatDate(route.arrived_at)}`
    : '  (Sin ruta de guardián activa)';

  return `Eres el "Oráculo de la Mañana" de Moon Knight, una app nocturna española.
Analiza los datos de una noche de salida y genera un resumen matutino HUMORÍSTICO pero ÚTIL.
Sé ingenioso, usa referencias culturales españolas/memes si encajan, pero mantén la utilidad real.

DATOS DE LA NOCHE:
- Inicio: ${formatDate(night.started_at)}
- Fin: ${night.ended_at ? formatDate(night.ended_at) : 'Aún no finalizada'}
- Gasto total: ${formatCurrency(night.total_expenses || 0)}

EVENTOS / MEMORIAS:
${eventLines}

GASTOS:
${expenseLines}

CHECK-INS:
${checkinLines}

RUTA DEL GUARDIÁN:
${routeLine}

GENERA UN JSON con esta estructura EXACTA (sin markdown, solo JSON puro):
{
  "story": "Narrativa divertida de la noche en 3-5 frases. Si no hay eventos, inventa algo genérico y gracioso.",
  "excuse": "Excusa creativa y verosímil para no ir al trabajo / universidad hoy.",
  "recovery_plan": [
    {"time": "09:00", "action": "Primer paso de recuperación", "done": false},
    {"time": "10:30", "action": "Segundo paso", "done": false},
    {"time": "12:00", "action": "Tercer paso", "done": false},
    {"time": "14:00", "action": "Cuarto paso", "done": false},
    {"time": "18:00", "action": "Quinto paso", "done": false}
  ],
  "sleep_quality": "interrumpida | mala | regular | buena | inexistente",
  "hydration_level": "critica | baja | moderada | optima",
  "recommended_food": "Comida española reconfortante recomendada",
  "pain_level": número del 1 al 10,
  "regret_index": número del 1 al 10,
  "hero_moment": "Algo bueno o divertido que hizo el usuario, aunque sea mínimo. Si no hay datos, algo genérico positivo."
}

Responde ÚNICAMENTE con el JSON válido. Sin explicaciones, sin markdown.`;
}

// ─── Call OpenAI API ─────────────────
async function generateWithOpenAI(prompt: string): Promise<any> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey.includes('demo')) {
    throw new Error('OPENAI_API_KEY no configurada');
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'Eres un asistente nocturno español. Generas resúmenes matutinos en español. Responde solo JSON válido.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.85,
      max_tokens: 1200,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI error ${res.status}: ${errText}`);
  }

  const data: any = await res.json();
  const content = data.choices?.[0]?.message?.content || '';

  // Strip markdown code fences if present
  const clean = content.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '').trim();

  try {
    return JSON.parse(clean);
  } catch (parseErr: any) {
    console.error('Error parseando JSON de OpenAI:', clean);
    throw new Error('Respuesta de OpenAI no es JSON válido');
  }
}

// ─── Fallback generator (offline / no API key) ─────────────────
function generateFallbackSummary(night: any, events: any[], expenses: any[], checkins: any[]): any {
  const total = night.total_expenses || 0;
  return {
    story: `Saliste a las ${formatDate(night.started_at)}. ${events.length ? `Capturaste ${events.length} momentos.` : 'No guardaste memorias, pero seguro lo pasaste bien.'} Gastaste ${formatCurrency(total)}. La noche es joven y los recuerdos, eternos.`,
    excuse: 'Se me rompió el despertador (de verdad, lo tengo en foto)',
    recovery_plan: [
      { time: '09:00', action: 'Medio litro de agua con electrolitos', done: false },
      { time: '09:30', action: 'Ducha tibia (no caliente)', done: false },
      { time: '10:00', action: 'Tostada con aguacate', done: false },
      { time: '11:00', action: 'Siesta de 20 min (no más)', done: false },
      { time: '14:00', action: 'Comida ligera: pollo y arroz', done: false },
    ],
    sleep_quality: 'interrumpida',
    hydration_level: 'critica',
    recommended_food: 'arepas con huevo',
    pain_level: 7,
    regret_index: 3,
    hero_moment: 'Le diste agua a un desconocido',
  };
}

// ─── Core summary generation logic (shared) ─────────────────
export async function generateNightSummary(nightId: string, userId: string) {
  // Fetch night
  const nightRes = await pool.query('SELECT * FROM nights WHERE id = $1 AND user_id = $2', [nightId, userId]);
  if (nightRes.rows.length === 0) {
    throw new Error('noche no encontrada');
  }
  const night = nightRes.rows[0];

  // Fetch events
  const eventsRes = await pool.query(
    'SELECT * FROM events WHERE night_id = $1 ORDER BY created_at ASC',
    [nightId]
  );

  // Fetch expenses
  const expensesRes = await pool.query(
    'SELECT * FROM expenses WHERE night_id = $1 ORDER BY created_at ASC',
    [nightId]
  );

  // Fetch check-ins
  const checkinsRes = await pool.query(
    'SELECT * FROM check_ins WHERE night_id = $1 ORDER BY created_at ASC',
    [nightId]
  );

  // Fetch route
  const routeRes = await pool.query(
    'SELECT * FROM guardian_routes WHERE night_id = $1 ORDER BY created_at DESC LIMIT 1',
    [nightId]
  );
  const route = routeRes.rows[0] || null;

  let aiData: any;
  try {
    const prompt = buildPrompt(night, eventsRes.rows, expensesRes.rows, checkinsRes.rows, route);
    aiData = await generateWithOpenAI(prompt);
  } catch (aiErr: any) {
    console.error('OpenAI falló, usando fallback:', aiErr.message);
    aiData = generateFallbackSummary(night, eventsRes.rows, expensesRes.rows, checkinsRes.rows);
  }

  // Upsert summary (delete old + insert new to avoid unique constraint issues)
  await pool.query('DELETE FROM summaries WHERE night_id = $1', [nightId]);

  const insertRes = await pool.query(
    `INSERT INTO summaries
     (night_id, user_id, story, excuse, recovery_plan, sleep_quality, hydration_level, recommended_food, pain_level, regret_index, hero_moment, total_memories, total_expenses, total_checkins)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     RETURNING *`,
    [
      nightId,
      userId,
      aiData.story,
      aiData.excuse,
      JSON.stringify(aiData.recovery_plan || []),
      aiData.sleep_quality,
      aiData.hydration_level,
      aiData.recommended_food,
      aiData.pain_level,
      aiData.regret_index,
      aiData.hero_moment,
      eventsRes.rows.length,
      night.total_expenses || 0,
      checkinsRes.rows.length,
    ]
  );

  return insertRes.rows[0];
}

// ─── GET /api/v1/summary/night/:night_id ─────────────────
router.get('/night/:night_id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const nightId = req.params.night_id;

    const existing = await pool.query(
      'SELECT * FROM summaries WHERE night_id = $1',
      [nightId]
    );

    if (existing.rows.length > 0) {
      return res.json({ summary: existing.rows[0] });
    }

    // No summary yet — return null so frontend can trigger generation
    res.json({ summary: null });
  } catch (err: any) {
    console.error('Error en GET /summary/night/:night_id:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// ─── POST /api/v1/summary/generate/:night_id ─────────────────
router.post('/generate/:night_id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const nightId = req.params.night_id;
    const summary = await generateNightSummary(nightId, req.user!.id);
    res.json({ summary });
  } catch (err: any) {
    console.error('Error en POST /summary/generate:', err.message);
    if (err.message === 'noche no encontrada') {
      return res.status(404).json({ error: err.message });
    }
    res.status(500).json({ error: err.message || 'error generando resumen' });
  }
});

export default router;
