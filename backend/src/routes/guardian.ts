// ─── Guardian Routes ─────────────────
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

const missions: { id: string; title: string; status: string; priority: string }[] = [
  { id: '1', title: 'Proteger la zona norte', status: 'pendiente', priority: 'alta' },
];

router.get('/missions', authMiddleware, (_req, res) => {
  res.json({ missions });
});

router.post('/missions', authMiddleware, (req, res) => {
  const { title, priority } = req.body;
  const mission = { id: String(missions.length + 1), title, status: 'pendiente', priority };
  missions.push(mission);
  res.status(201).json({ mission });
});

export default router;
