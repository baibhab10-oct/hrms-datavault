const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const [empCount, activeLeave, trainings, avgPerf, assets, depts, payroll] = await Promise.all([
        query("SELECT COUNT(*) as total, COUNT(CASE WHEN status='Active' THEN 1 END) as active FROM employees"),
        query("SELECT COUNT(*) as total FROM leave_requests WHERE status='Pending'"),
        query("SELECT COUNT(*) as total, SUM(enrolled) as enrolled FROM training_programs"),
        query("SELECT AVG(overall) as avg FROM performance_reviews"),
        query("SELECT COUNT(*) as total FROM assets"),
        query("SELECT department, COUNT(*) as count FROM employees GROUP BY department ORDER BY count DESC"),
        query("SELECT SUM(salary) as total FROM employees WHERE status='Active'"),
      ]);

      return res.status(200).json({
        employees: { total: parseInt(empCount.rows[0].total), active: parseInt(empCount.rows[0].active) },
        pendingLeave: parseInt(activeLeave.rows[0].total),
        trainings: { total: parseInt(trainings.rows[0].total), enrolled: parseInt(trainings.rows[0].enrolled) || 0 },
        avgPerformance: parseFloat(avgPerf.rows[0].avg || 0).toFixed(1),
        assets: parseInt(assets.rows[0].total),
        departments: depts.rows,
        monthlyPayroll: parseInt(payroll.rows[0].total || 0),
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to fetch stats' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
