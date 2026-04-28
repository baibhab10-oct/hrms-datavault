const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const result = await query('SELECT * FROM performance_reviews ORDER BY created_at DESC');
      return res.status(200).json(result.rows);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch reviews' });
    }
  }

  if (req.method === 'POST') {
    const { employee_name, department, period, technical, communication, teamwork, leadership, rating } = req.body;
    if (!employee_name) return res.status(400).json({ error: 'Employee name required' });
    const t = parseFloat(technical)||0, c = parseFloat(communication)||0, tw = parseFloat(teamwork)||0, l = parseFloat(leadership)||0;
    const overall = ((t+c+tw+l)/4).toFixed(1);
    try {
      const result = await query(
        `INSERT INTO performance_reviews (employee_name, department, period, technical, communication, teamwork, leadership, overall, rating)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [employee_name, department, period, t, c, tw, l, overall, rating||'Meets Expectations']
      );
      return res.status(201).json(result.rows[0]);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to create review' });
    }
  }

  if (req.method === 'PUT') {
    const { id, employee_name, department, period, technical, communication, teamwork, leadership, rating } = req.body;
    const t = parseFloat(technical)||0, c = parseFloat(communication)||0, tw = parseFloat(teamwork)||0, l = parseFloat(leadership)||0;
    const overall = ((t+c+tw+l)/4).toFixed(1);
    try {
      const result = await query(
        `UPDATE performance_reviews SET employee_name=$1, department=$2, period=$3, technical=$4, communication=$5, teamwork=$6, leadership=$7, overall=$8, rating=$9
         WHERE id=$10 RETURNING *`,
        [employee_name, department, period, t, c, tw, l, overall, rating, id]
      );
      return res.status(200).json(result.rows[0]);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to update review' });
    }
  }

  if (req.method === 'DELETE') {
    const { id } = req.query;
    try {
      await query('DELETE FROM performance_reviews WHERE id=$1', [id]);
      return res.status(200).json({ ok: true });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to delete review' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
