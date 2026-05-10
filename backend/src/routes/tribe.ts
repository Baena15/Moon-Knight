// ─── Tribe Routes (Contactos de Confianza) ─────────────────
import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { pool } from '../db';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      'SELECT id, display_name, phone, relation, can_see_location, can_receive_alerts, priority, created_at FROM tribe_members WHERE owner_id = $1 ORDER BY priority',
      [req.user!.id]
    );
    res.json({ members: result.rows });
  } catch (err: any) {
    console.error('Error en GET /tribe:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { display_name, phone, relation, can_see_location, can_receive_alerts, priority } = req.body;
    const result = await pool.query(
      `INSERT INTO tribe_members (owner_id, display_name, phone, relation, can_see_location, can_receive_alerts, priority)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [req.user!.id, display_name, phone, relation || null, can_see_location ?? true, can_receive_alerts ?? true, priority || 1]
    );
    res.status(201).json({ member: result.rows[0] });
  } catch (err: any) {
    console.error('Error en POST /tribe:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM tribe_members WHERE id = $1 AND owner_id = $2 RETURNING id',
      [req.params.id, req.user!.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'miembro no encontrado' });
    }
    res.json({ message: 'miembro eliminado' });
  } catch (err: any) {
    console.error('Error en DELETE /tribe:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

export default router;
