// ─── Locations Routes ─────────────────
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

const locations: { id: string; name: string; lat: number; lng: number }[] = [
  { id: '1', name: 'Torre del Vigilante', lat: 40.4168, lng: -3.7038 },
];

router.get('/', authMiddleware, (_req, res) => {
  res.json({ locations });
});

router.post('/', authMiddleware, (req, res) => {
  const { name, lat, lng } = req.body;
  const loc = { id: String(locations.length + 1), name, lat, lng };
  locations.push(loc);
  res.status(201).json({ location: loc });
});

export default router;
