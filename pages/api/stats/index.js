const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  try {
    const [empR, leaveR, assetR, reviewR, trainingR] = await Promise.all([
      query("SELECT COUNT(*) as c FROM employees WHERE status='Active'"),
      query("SELECT COUNT(*) as c FROM leave_requests WHERE status='Pending'"),
      query("SELECT COUNT(*) as c FROM assets"),
      query("SELECT ROUND(AVG(overall),1) as avg FROM performance_reviews"),
      query("SELECT COUNT(*) as c FROM training_programs"),
    ]);
    return res.status(200).json({
      employees: parseInt(empR.rows[0].c),
      pendingLeaves: parseInt(leaveR.rows[0].c),
      assets: parseInt(assetR.rows[0].c),
      avgPerformance: parseFloat(reviewR.rows[0].avg)||0,
      trainings: parseInt(trainingR.rows[0].c),
    });
  } catch(err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch stats' });
  }
}
