const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const result = await query('SELECT * FROM training_programs ORDER BY id ASC');
      return res.status(200).json(result.rows);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch trainings' });
    }
  }

  if (req.method === 'POST') {
    const { name, type, mode, duration, cost, enrolled, department } = req.body;
    if (!name) return res.status(400).json({ error: 'Training name required' });
    try {
      const result = await query(
        `INSERT INTO training_programs (name, type, mode, duration, cost, enrolled, completed, department)
         VALUES ($1,$2,$3,$4,$5,$6,0,$7) RETURNING *`,
        [name, type||'Technical', mode||'Online', duration||8, cost||0, enrolled||0, department||'General']
      );
      return res.status(201).json(result.rows[0]);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to create training' });
    }
  }

  if (req.method === 'PUT') {
    const { id, name, type, mode, duration, cost, enrolled, completed, department } = req.body;
    try {
      const result = await query(
        `UPDATE training_programs SET name=$1, type=$2, mode=$3, duration=$4, cost=$5, enrolled=$6, completed=$7, department=$8
         WHERE id=$9 RETURNING *`,
        [name, type, mode, duration, cost, enrolled, completed||0, department, id]
      );
      return res.status(200).json(result.rows[0]);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to update training' });
    }
  }

  if (req.method === 'DELETE') {
    const { id } = req.query;
    try {
      await query('DELETE FROM training_programs WHERE id=$1', [id]);
      return res.status(200).json({ ok: true });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to delete training' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
