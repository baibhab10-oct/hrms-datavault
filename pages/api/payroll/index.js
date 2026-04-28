const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const result = await query('SELECT * FROM employees WHERE status=$1 ORDER BY salary DESC', ['Active']);
      const rows = result.rows.map(e => {
        const basic = Math.round(e.salary * 0.5);
        const hra = Math.round(e.salary * 0.2);
        const da = Math.round(e.salary * 0.1);
        const bonus = Math.round(e.salary * 0.05);
        const deductions = Math.round(e.salary * 0.12);
        const net = basic + hra + da + bonus - deductions;
        return { ...e, basic, hra, da, bonus, deductions, net };
      });
      return res.status(200).json(rows);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch payroll' });
    }
  }
  return res.status(405).json({ error: 'Method not allowed' });
}
