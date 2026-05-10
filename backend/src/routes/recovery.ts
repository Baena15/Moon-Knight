// ─── Recovery Routes (Recuperacion Matutina) ─────────────────
import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { pool } from '../db';

const router = Router();

router.get('/night/:night_id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const nightId = req.params.night_id;

    // Datos de la noche
    const nightRes = await pool.query('SELECT * FROM nights WHERE id = $1', [nightId]);
    const night = nightRes.rows[0];

    // Eventos (memories)
    const eventsRes = await pool.query(
      'SELECT * FROM events WHERE night_id = $1 ORDER BY created_at ASC',
      [nightId]
    );

    // Gastos
    const expensesRes = await pool.query(
      'SELECT * FROM expenses WHERE night_id = $1 ORDER BY created_at ASC',
      [nightId]
    );

    // Check-ins
    const checkinsRes = await pool.query(
      'SELECT * FROM check_ins WHERE night_id = $1 ORDER BY created_at ASC',
      [nightId]
    );

    // Resumen generado (si existe)
    const summaryRes = await pool.query(
      'SELECT * FROM summaries WHERE night_id = $1',
      [nightId]
    );

    res.json({
      night,
      events: eventsRes.rows,
      expenses: expensesRes.rows,
      checkins: checkinsRes.rows,
      summary: summaryRes.rows[0] || null,
    });
  } catch (err: any) {
    console.error('Error en GET /recovery:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

router.get('/excuse', authMiddleware, async (_req, res) => {
  try {
    const excuses = [
      'Se me rompio el despertador (de verdad, lo tengo en foto)',
      'Tuve una emergencia familiar con mi perro',
      'Me quede sin bateria y sin cargador en casa de un amigo',
      'El metro se averio y tube que volver caminando',
      'Estaba en una llamada importante con el banco',
    ];
    const excuse = excuses[Math.floor(Math.random() * excuses.length)];
    res.json({ excuse });
  } catch (err: any) {
    console.error('Error en GET /excuse:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

router.get('/plan', authMiddleware, async (_req, res) => {
  try {
    res.json({
      plan: [
        { time: '09:00', action: 'Medio litro de agua con electrolitos', done: false },
        { time: '09:30', action: 'Ducha tibia (no caliente)', done: false },
        { time: '10:00', action: 'Tostada con aguacate', done: false },
        { time: '11:00', action: 'Siesta de 20 min (no mas)', done: false },
        { time: '14:00', action: 'Comida ligera: pollo y arroz', done: false },
        { time: '18:00', action: 'Caminata suave 15 min', done: false },
      ],
    });
  } catch (err: any) {
    console.error('Error en GET /plan:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

export default router;
