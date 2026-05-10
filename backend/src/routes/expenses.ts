// ─── Expense Routes (Gastos Nocturnos) ─────────────────
import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { pool } from '../db';

const router = Router();

router.get('/night/:night_id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM expenses WHERE night_id = $1 ORDER BY created_at DESC`,
      [req.params.night_id]
    );
    const total = result.rows.reduce((sum: number, e: any) => sum + parseFloat(e.amount), 0);
    res.json({ expenses: result.rows, total });
  } catch (err: any) {
    console.error('Error en GET /expenses:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { night_id, amount, category, description, location_name, latitude, longitude } = req.body;
    const result = await pool.query(
      `INSERT INTO expenses (user_id, night_id, amount, category, description, location_name, latitude, longitude)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        req.user!.id,
        night_id || null,
        amount,
        category || 'otro',
        description || null,
        location_name || null,
        latitude || null,
        longitude || null,
      ]
    );
    res.status(201).json({ expense: result.rows[0] });
  } catch (err: any) {
    console.error('Error en POST /expenses:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

export default router;
