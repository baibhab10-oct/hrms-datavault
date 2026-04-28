const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  if (req.method === 'GET') {
    const result = await query('SELECT * FROM donations ORDER BY donation_date DESC');
    return res.status(200).json(result.rows);
  }
  if (req.method === 'POST') {
    const { donor, amount, campaign, method, donation_date } = req.body;
    if (!donor || !amount) return res.status(400).json({ error: 'Donor and amount required' });
    const result = await query(
      `INSERT INTO donations (donor, amount, campaign, method, donation_date, status) VALUES ($1,$2,$3,$4,$5,'Confirmed') RETURNING *`,
      [donor, amount, campaign, method||'UPI', donation_date||new Date()]
    );
    if (campaign) await query('UPDATE campaigns SET raised = raised + $1 WHERE name = $2', [amount, campaign]);
    return res.status(201).json(result.rows[0]);
  }
  if (req.method === 'DELETE') {
    const { id } = req.query;
    await query('DELETE FROM donations WHERE id=$1', [id]);
    return res.status(200).json({ ok: true });
  }
  return res.status(405).json({ error: 'Method not allowed' });
}
