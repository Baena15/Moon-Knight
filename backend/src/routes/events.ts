// ─── Events Routes ─────────────────
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

const events: { id: string; title: string; date: string; type: string }[] = [
  { id: '1', title: 'Patrulla Nocturna', date: '2024-06-15', type: 'guardia' },
  { id: '2', title: 'Reunion de la Tribu', date: '2024-06-20', type: 'social' },
];

router.get('/', authMiddleware, (_req, res) => {
  res.json({ events });
});

router.post('/', authMiddleware, (req, res) => {
  const { title, date, type } = req.body;
  const event = { id: String(events.length + 1), title, date, type };
  events.push(event);
  res.status(201).json({ event });
});

export default router;
