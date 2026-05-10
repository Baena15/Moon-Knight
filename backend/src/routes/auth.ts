// ─── Auth Routes ─────────────────
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db';

const router = Router();
const secret = process.env.JWT_SECRET || 'default_secret';

// POST /api/v1/auth/register
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, phone } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'email y password son requeridos' });
    }

    // Verificar si existe
    const exists = await pool.query('SELECT id FROM profiles WHERE email = $1', [email]);
    if (exists.rows.length > 0) {
      return res.status(409).json({ error: 'usuario ya existe' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO profiles (email, password_hash, display_name, phone, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, email, display_name, phone`,
      [email, hashed, name || null, phone || null]
    );

    const user = result.rows[0];
    const token = jwt.sign(
      { id: user.id, email: user.email },
      secret as string,
      { expiresIn: (process.env.JWT_EXPIRES_IN as any) || '24h' }
    );

    return res.status(201).json({
      message: 'usuario registrado',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.display_name,
        phone: user.phone,
      },
    });
  } catch (err: any) {
    console.error('Error en register:', err.message);
    return res.status(500).json({ error: 'error interno del servidor' });
  }
});

// POST /api/v1/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'email y password requeridos' });
    }

    const result = await pool.query(
      'SELECT id, email, password_hash, display_name, phone FROM profiles WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'credenciales invalidas' });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'credenciales invalidas' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      secret as string,
      { expiresIn: (process.env.JWT_EXPIRES_IN as any) || '24h' }
    );

    return res.json({
      message: 'login exitoso',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.display_name,
        phone: user.phone,
      },
    });
  } catch (err: any) {
    console.error('Error en login:', err.message);
    return res.status(500).json({ error: 'error interno del servidor' });
  }
});

export default router;
