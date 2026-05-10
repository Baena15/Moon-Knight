// ─── Error Handler ─────────────────
import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  console.error('💥 Error:', err.message);
  res.status(500).json({
    error: 'error interno del servidor',
    message: err.message,
  });
};
