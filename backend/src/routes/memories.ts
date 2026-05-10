// ─── Memory Routes (Memorias de la Noche) ─────────────────
import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { pool } from '../db';

const router = Router();

router.get('/night/:night_id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM events WHERE night_id = $1 ORDER BY created_at DESC`,
      [req.params.night_id]
    );
    res.json({ memories: result.rows });
  } catch (err: any) {
    console.error('Error en GET /memories/night:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { night_id, type, latitude, longitude, data, media_url, transcription } = req.body;
    const result = await pool.query(
      `INSERT INTO events (user_id, night_id, type, latitude, longitude, data, media_url, transcription)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        req.user!.id,
        night_id || null,
        type,
        latitude || null,
        longitude || null,
        data || null,
        media_url || null,
        transcription || null,
      ]
    );
    res.status(201).json({ memory: result.rows[0] });
  } catch (err: any) {
    console.error('Error en POST /memories:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

export default router;
