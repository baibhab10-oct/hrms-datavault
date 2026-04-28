const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const result = await query('SELECT * FROM assets ORDER BY id ASC');
      return res.status(200).json(result.rows);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch assets' });
    }
  }

  if (req.method === 'POST') {
    const { name, type, serial_number, assigned_to, purchase_cost, condition, warranty_expiry, status } = req.body;
    if (!name) return res.status(400).json({ error: 'Asset name required' });
    try {
      const result = await query(
        `INSERT INTO assets (name, type, serial_number, assigned_to, purchase_cost, condition, warranty_expiry, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [name, type||'Laptop', serial_number, assigned_to, purchase_cost||0, condition||'Good', warranty_expiry||null, status||'Assigned']
      );
      await query(`INSERT INTO audit_logs (action, module, performed_by, description) VALUES ($1,$2,$3,$4)`,
        ['CREATE', 'assets', user.email, `Added asset: ${name}`]);
      return res.status(201).json(result.rows[0]);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to create asset' });
    }
  }

  if (req.method === 'PUT') {
    const { id, name, type, serial_number, assigned_to, purchase_cost, condition, warranty_expiry, status } = req.body;
    try {
      const result = await query(
        `UPDATE assets SET name=$1, type=$2, serial_number=$3, assigned_to=$4, purchase_cost=$5, condition=$6, warranty_expiry=$7, status=$8
         WHERE id=$9 RETURNING *`,
        [name, type, serial_number, assigned_to, purchase_cost, condition, warranty_expiry||null, status, id]
      );
      return res.status(200).json(result.rows[0]);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to update asset' });
    }
  }

  if (req.method === 'DELETE') {
    const { id } = req.query;
    try {
      await query('DELETE FROM assets WHERE id=$1', [id]);
      return res.status(200).json({ ok: true });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to delete asset' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
