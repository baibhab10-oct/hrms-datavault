const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  const { id } = req.query;

  if (req.method === 'GET') {
    try {
      const result = await query('SELECT * FROM employees WHERE id = $1', [id]);
      if (!result.rows[0]) return res.status(404).json({ error: 'Employee not found' });
      return res.status(200).json(result.rows[0]);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch employee' });
    }
  }

  if (req.method === 'PUT') {
    const { first_name, last_name, email, job_title, department, band, status, location, salary, hire_date, gender, emp_type, skills } = req.body;
    try {
      const result = await query(
        `UPDATE employees SET first_name=$1, last_name=$2, email=$3, job_title=$4, department=$5, band=$6, status=$7, location=$8, salary=$9, hire_date=$10, gender=$11, emp_type=$12, skills=$13
         WHERE id=$14 RETURNING *`,
        [first_name, last_name, email, job_title, department, band, status, location, salary, hire_date, gender, emp_type, skills, id]
      );
      if (!result.rows[0]) return res.status(404).json({ error: 'Employee not found' });
      await query(`INSERT INTO audit_logs (action, module, performed_by, description) VALUES ($1,$2,$3,$4)`,
        ['UPDATE', 'employees', user.email, `Updated employee: ${first_name} ${last_name}`]);
      return res.status(200).json(result.rows[0]);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to update employee' });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const emp = await query('SELECT * FROM employees WHERE id=$1', [id]);
      if (!emp.rows[0]) return res.status(404).json({ error: 'Employee not found' });
      await query('DELETE FROM employees WHERE id=$1', [id]);
      await query(`INSERT INTO audit_logs (action, module, performed_by, description) VALUES ($1,$2,$3,$4)`,
        ['DELETE', 'employees', user.email, `Deleted employee: ${emp.rows[0].first_name} ${emp.rows[0].last_name}`]);
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to delete employee' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
