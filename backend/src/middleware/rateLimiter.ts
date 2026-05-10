// ─── Rate Limiter ─────────────────
import rateLimit from 'express-rate-limit';

export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // limite por IP
  message: { error: 'demasiadas peticiones, intenta mas tarde' },
  standardHeaders: true,
  legacyHeaders: false,
});
