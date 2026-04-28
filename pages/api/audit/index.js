const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  if (req.method === 'GET') {
    const result = await query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100');
    return res.status(200).json(result.rows);
  }
  return res.status(405).json({ error: 'Method not allowed' });
}
