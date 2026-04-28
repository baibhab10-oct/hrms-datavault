const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  if (req.method === 'GET') {
    const result = await query('SELECT * FROM campaigns ORDER BY created_at DESC');
    return res.status(200).json(result.rows);
  }
  if (req.method === 'POST') {
    const { name, description, goal, icon, end_date } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const result = await query(
      `INSERT INTO campaigns (name, description, goal, raised, icon, end_date, status) VALUES ($1,$2,$3,0,$4,$5,'Active') RETURNING *`,
      [name, description, goal||0, icon||'🌟', end_date||null]
    );
    return res.status(201).json(result.rows[0]);
  }
  if (req.method === 'DELETE') {
    const { id } = req.query;
    await query('DELETE FROM campaigns WHERE id=$1', [id]);
    return res.status(200).json({ ok: true });
  }
  return res.status(405).json({ error: 'Method not allowed' });
}
