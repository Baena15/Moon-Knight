// ─── Check-in Routes (Seguridad) ─────────────────
import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { pool } from '../db';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM check_ins WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [req.user!.id]
    );
    res.json({ checkins: result.rows });
  } catch (err: any) {
    console.error('Error en GET /checkins:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

router.get('/night/:night_id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM check_ins WHERE night_id = $1 AND user_id = $2 ORDER BY created_at DESC`,
      [req.params.night_id, req.user!.id]
    );
    res.json({ checkins: result.rows });
  } catch (err: any) {
    console.error('Error en GET /checkins/night:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { guardian_route_id, night_id, status, latitude, longitude, note } = req.body;
    const result = await pool.query(
      `INSERT INTO check_ins (user_id, guardian_route_id, night_id, status, latitude, longitude, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.user!.id,
        guardian_route_id || null,
        night_id || null,
        status || 'ok',
        latitude || null,
        longitude || null,
        note || null,
      ]
    );
    res.status(201).json({ checkin: result.rows[0] });
  } catch (err: any) {
    console.error('Error en POST /checkins:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

router.post('/missed', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { night_id, minutes_late } = req.body;

    const result = await pool.query(
      `INSERT INTO check_ins (user_id, night_id, status, note)
       VALUES ($1, $2, 'missed', $3)
       RETURNING *`,
      [req.user!.id, night_id || null, `check-in perdido: ${minutes_late || 5} minutos`]
    );

    // Buscar tribu para alertar
    const tribe = await pool.query(
      'SELECT * FROM tribe_members WHERE owner_id = $1 AND can_receive_alerts = true',
      [req.user!.id]
    );

    res.status(201).json({
      checkin: result.rows[0],
      alerted: tribe.rows.map((m) => m.display_name),
      message: 'alerta enviada a la tribu',
    });
  } catch (err: any) {
    console.error('Error en POST /checkins/missed:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

export default router;
