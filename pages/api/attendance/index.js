const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const result = await query('SELECT * FROM attendance ORDER BY employee_name ASC');
      return res.status(200).json(result.rows);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch attendance' });
    }
  }
  return res.status(405).json({ error: 'Method not allowed' });
}
