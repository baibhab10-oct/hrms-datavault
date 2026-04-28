const { query } = require('../../../lib/db');
const { requireAuth } = require('../../../lib/auth');

export default async function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const { search, department } = req.query;
      let sql = 'SELECT * FROM employees WHERE 1=1';
      const params = [];
      if (search) {
        params.push(`%${search}%`);
        sql += ` AND (first_name ILIKE $${params.length} OR last_name ILIKE $${params.length} OR email ILIKE $${params.length} OR job_title ILIKE $${params.length})`;
      }
      if (department) {
        params.push(department);
        sql += ` AND department = $${params.length}`;
      }
      sql += ' ORDER BY id ASC';
      const result = await query(sql, params);
      return res.status(200).json(result.rows);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to fetch employees' });
    }
  }

  if (req.method === 'POST') {
    const { first_name, last_name, email, job_title, department, band, status, location, salary, hire_date, gender, emp_type, skills } = req.body;
    if (!first_name || !last_name || !email) return res.status(400).json({ error: 'Name and email required' });
    try {
      const result = await query(
        `INSERT INTO employees (first_name, last_name, email, job_title, department, band, status, location, salary, hire_date, gender, emp_type, skills)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
        [first_name, last_name, email, job_title, department, band||'L1', status||'Active', location, salary||0, hire_date||new Date(), gender, emp_type||'Full-time', skills||[]]
      );
      await query(`INSERT INTO audit_logs (action, module, performed_by, description) VALUES ($1,$2,$3,$4)`,
        ['CREATE', 'employees', user.email, `Added employee: ${first_name} ${last_name}`]);
      return res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error(err);
      if (err.code === '23505') return res.status(400).json({ error: 'Email already exists' });
      return res.status(500).json({ error: 'Failed to create employee' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
