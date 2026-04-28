const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const { status } = req.query;
      let sql = 'SELECT * FROM leave_requests';
      const params = [];
      if (status && status !== 'all') {
        params.push(status);
        sql += ' WHERE status = $1';
      }
      sql += ' ORDER BY created_at DESC';
      const result = await query(sql, params);
      return res.status(200).json(result.rows);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch leaves' });
    }
  }

  if (req.method === 'POST') {
    const { employee_name, leave_type, from_date, to_date, days, reason } = req.body;
    if (!employee_name || !from_date || !to_date) return res.status(400).json({ error: 'Required fields missing' });
    try {
      const result = await query(
        `INSERT INTO leave_requests (employee_name, leave_type, from_date, to_date, days, reason, status)
         VALUES ($1,$2,$3,$4,$5,$6,'Pending') RETURNING *`,
        [employee_name, leave_type||'Casual', from_date, to_date, days||1, reason]
      );
      return res.status(201).json(result.rows[0]);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to create leave request' });
    }
  }

  if (req.method === 'PATCH') {
    const { id, status } = req.body;
    try {
      const result = await query(
        'UPDATE leave_requests SET status=$1 WHERE id=$2 RETURNING *',
        [status, id]
      );
      return res.status(200).json(result.rows[0]);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to update leave' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
