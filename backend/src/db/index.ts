// ─── PostgreSQL Pool (Railway) ─────────────────
import { Pool } from 'pg';

const isRailway = process.env.DATABASE_URL?.includes('railway') || process.env.DATABASE_URL?.includes('rlwy');

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isRailway ? { rejectUnauthorized: false } : undefined,
});

// Test de conexion al arrancar
export async function testConnection() {
  try {
    const res = await pool.query('SELECT NOW()');
    console.log('🌙 Conectado a Railway PostgreSQL ✅', res.rows[0].now);
  } catch (err: any) {
    console.error('💥 Error conectando a PostgreSQL:', err.message);
    throw err;
  }
}
