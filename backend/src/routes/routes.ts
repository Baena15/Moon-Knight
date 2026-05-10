// ─── Guardian Route Routes ─────────────────
import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { pool } from '../db';

const router = Router();

// GET /api/v1/routes/active — ruta activa del usuario
router.get('/active', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM guardian_routes
       WHERE user_id = $1 AND status = 'active'
       ORDER BY created_at DESC
       LIMIT 1`,
      [req.user!.id]
    );
    res.json({ route: result.rows[0] || null });
  } catch (err: any) {
    console.error('Error en GET /routes/active:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// GET /api/v1/routes — todas las rutas del usuario
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM guardian_routes
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user!.id]
    );
    res.json({ routes: result.rows });
  } catch (err: any) {
    console.error('Error en GET /routes:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// POST /api/v1/routes — crear nueva ruta
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const {
      night_id,
      destination_name,
      destination_latitude,
      destination_longitude,
      destination_address,
      estimated_return_time,
      transport_mode,
    } = req.body;

    const result = await pool.query(
      `INSERT INTO guardian_routes
       (user_id, night_id, destination_name, destination_latitude, destination_longitude, destination_address, estimated_return_time, transport_mode, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'planned')
       RETURNING *`,
      [
        req.user!.id,
        night_id || null,
        destination_name,
        destination_latitude || null,
        destination_longitude || null,
        destination_address || null,
        estimated_return_time || null,
        transport_mode || 'walking',
      ]
    );
    res.status(201).json({ route: result.rows[0] });
  } catch (err: any) {
    console.error('Error en POST /routes:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// PATCH /api/v1/routes/:id/activate — activar ruta
router.patch('/:id/activate', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `UPDATE guardian_routes
       SET status = 'active', activated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user!.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'ruta no encontrada' });
    }
    res.json({ route: result.rows[0] });
  } catch (err: any) {
    console.error('Error en PATCH /routes/activate:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// PATCH /api/v1/routes/:id/complete — marcar como completada
router.patch('/:id/complete', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `UPDATE guardian_routes
       SET status = 'completed', arrived_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user!.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'ruta no encontrada' });
    }
    res.json({ route: result.rows[0] });
  } catch (err: any) {
    console.error('Error en PATCH /routes/complete:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

// POST /api/v1/routes/:id/check-location — geofencing
router.post('/:id/check-location', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { latitude, longitude } = req.body;
    const routeResult = await pool.query(
      'SELECT * FROM guardian_routes WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user!.id]
    );

    if (routeResult.rows.length === 0) {
      return res.status(404).json({ error: 'ruta no encontrada' });
    }

    const route = routeResult.rows[0];
    const destLat = parseFloat(route.destination_latitude);
    const destLng = parseFloat(route.destination_longitude);

    // Fórmula de Haversine para distancia en metros
    const R = 6371000;
    const dLat = (destLat - latitude) * Math.PI / 180;
    const dLng = (destLng - longitude) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(latitude * Math.PI / 180) *
        Math.cos(destLat * Math.PI / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    const isDeviated = distance > 500;

    // Si se desvía, buscar miembros de la tribu para alertar
    let alertedTribe: any[] = [];
    if (isDeviated) {
      const tribeResult = await pool.query(
        'SELECT * FROM tribe_members WHERE owner_id = $1 AND can_receive_alerts = true',
        [req.user!.id]
      );
      alertedTribe = tribeResult.rows;
    }

    res.json({
      distance: Math.round(distance),
      isDeviated,
      route: {
        id: route.id,
        destination_name: route.destination_name,
        destination_latitude: destLat,
        destination_longitude: destLng,
      },
      alertedTribe: alertedTribe.map((m) => m.display_name),
    });
  } catch (err: any) {
    console.error('Error en POST /routes/check-location:', err.message);
    res.status(500).json({ error: 'error interno del servidor' });
  }
});

export default router;
