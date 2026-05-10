// ─── Nights Routes (Salidas Nocturnas) ─────────────────
import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { pool } from '../db';
import { generateNightSummary } from './summary';

const router = Router();

// POST /api/v1/nights — crear noche activa
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `INSERT INTO nights (user_id, status, started_at, total_expenses, safety_score, check_in_interval_minutes, timer_active)
       VALUES ($1, 'active', NOW(), 0, 100, 30, false)
       RETURNING *`,
      [req.user!.id]
    );
    res.status(201).json({ night: result.rows[0] });
  } catch (err: any) {
    console.error('Error en POST /nights:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// GET /api/v1/nights — listar noches del usuario
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM nights WHERE user_id = $1 ORDER BY started_at DESC`,
      [req.user!.id]
    );
    res.json({ nights: result.rows });
  } catch (err: any) {
    console.error('Error en GET /nights:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// GET /api/v1/nights/active — noche activa actual
router.get('/active', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM nights WHERE user_id = $1 AND status = 'active' ORDER BY started_at DESC LIMIT 1`,
      [req.user!.id]
    );
    res.json({ night: result.rows[0] || null });
  } catch (err: any) {
    console.error('Error en GET /nights/active:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// PATCH /api/v1/nights/:id/complete — finalizar noche
router.patch('/:id/complete', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `UPDATE nights SET status = 'completed', ended_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING *`,
      [req.params.id, req.user!.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'noche no encontrada' });
    }
    res.json({ night: result.rows[0] });
  } catch (err: any) {
    console.error('Error en PATCH /nights/complete:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// POST /api/v1/nights/:id/timer — configurar timer de check-ins
router.post('/:id/timer', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { check_in_interval_minutes, timer_active } = req.body;
    const result = await pool.query(
      `UPDATE nights
       SET check_in_interval_minutes = $1, timer_active = $2
       WHERE id = $3 AND user_id = $4
       RETURNING *`,
      [
        check_in_interval_minutes || 30,
        timer_active ?? true,
        req.params.id,
        req.user!.id,
      ]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'noche no encontrada' });
    }
    res.json({ night: result.rows[0] });
  } catch (err: any) {
    console.error('Error en POST /nights/timer:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// POST /api/v1/nights/:id/summarize — generar resumen IA para una noche
router.post('/:id/summarize', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const nightId = req.params.id;
    const summary = await generateNightSummary(nightId, req.user!.id);
    res.json({ summary });
  } catch (err: any) {
    console.error('Error en POST /nights/:id/summarize:', err.message);
    if (err.message === 'noche no encontrada') {
      return res.status(404).json({ error: err.message });
    }
    res.status(500).json({ error: err.message || 'error generando resumen' });
  }
});

export default router;
