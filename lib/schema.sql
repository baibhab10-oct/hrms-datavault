-- DATA VAULT HRMS Schema
-- Run this in your PostgreSQL database (Neon/Supabase/Railway)

-- Users table (auth)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'admin',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Departments
CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  head VARCHAR(100),
  budget NUMERIC(15,2) DEFAULT 0,
  employee_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Employees
CREATE TABLE IF NOT EXISTS employees (
  id SERIAL PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  job_title VARCHAR(150),
  department VARCHAR(100),
  band VARCHAR(10) DEFAULT 'L1',
  status VARCHAR(50) DEFAULT 'Active',
  location VARCHAR(100),
  salary NUMERIC(12,2) DEFAULT 0,
  hire_date DATE DEFAULT CURRENT_DATE,
  gender VARCHAR(20),
  emp_type VARCHAR(50) DEFAULT 'Full-time',
  skills TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Leave Requests
CREATE TABLE IF NOT EXISTS leave_requests (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER REFERENCES employees(id) ON DELETE CASCADE,
  employee_name VARCHAR(200),
  leave_type VARCHAR(50) DEFAULT 'Casual',
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  days INTEGER DEFAULT 1,
  reason TEXT,
  status VARCHAR(20) DEFAULT 'Pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Assets
CREATE TABLE IF NOT EXISTS assets (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  type VARCHAR(100) DEFAULT 'Laptop',
  serial_number VARCHAR(100),
  assigned_to VARCHAR(200),
  purchase_cost NUMERIC(12,2) DEFAULT 0,
  condition VARCHAR(50) DEFAULT 'Good',
  warranty_expiry DATE,
  status VARCHAR(50) DEFAULT 'Assigned',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance Reviews
CREATE TABLE IF NOT EXISTS performance_reviews (
  id SERIAL PRIMARY KEY,
  employee_name VARCHAR(200) NOT NULL,
  department VARCHAR(100),
  period VARCHAR(50),
  technical NUMERIC(3,1) DEFAULT 0,
  communication NUMERIC(3,1) DEFAULT 0,
  teamwork NUMERIC(3,1) DEFAULT 0,
  leadership NUMERIC(3,1) DEFAULT 0,
  overall NUMERIC(3,1) DEFAULT 0,
  rating VARCHAR(50) DEFAULT 'Meets Expectations',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Training Programs
CREATE TABLE IF NOT EXISTS training_programs (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  type VARCHAR(50) DEFAULT 'Technical',
  mode VARCHAR(50) DEFAULT 'Online',
  duration INTEGER DEFAULT 8,
  cost NUMERIC(10,2) DEFAULT 0,
  enrolled INTEGER DEFAULT 0,
  completed INTEGER DEFAULT 0,
  department VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Attendance
CREATE TABLE IF NOT EXISTS attendance (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER REFERENCES employees(id) ON DELETE CASCADE,
  employee_name VARCHAR(200),
  month VARCHAR(20),
  year INTEGER,
  days_tracked INTEGER DEFAULT 22,
  present INTEGER DEFAULT 0,
  absent INTEGER DEFAULT 0,
  half_days INTEGER DEFAULT 0,
  avg_hours NUMERIC(4,1) DEFAULT 8.0,
  total_hours NUMERIC(6,1) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  action VARCHAR(100),
  module VARCHAR(50),
  performed_by VARCHAR(100),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Donations
CREATE TABLE IF NOT EXISTS donations (
  id SERIAL PRIMARY KEY,
  donor VARCHAR(200) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  campaign VARCHAR(200),
  method VARCHAR(50) DEFAULT 'UPI',
  donation_date DATE DEFAULT CURRENT_DATE,
  status VARCHAR(50) DEFAULT 'Confirmed',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Campaigns
CREATE TABLE IF NOT EXISTS campaigns (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  goal NUMERIC(12,2) DEFAULT 0,
  raised NUMERIC(12,2) DEFAULT 0,
  icon VARCHAR(10) DEFAULT '🌟',
  end_date DATE,
  status VARCHAR(50) DEFAULT 'Active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default admin user (password: admin123)
INSERT INTO users (email, password_hash, name, role)
VALUES (
  'admin@datavault.com',
  '$2b$10$rOxDPdLfI/6APD1mByZRmuL1G8kXE/Qs0WqJGjjAdH5vG1BOm8Tgq',
  'James Borg',
  'admin'
) ON CONFLICT (email) DO NOTHING;

-- Seed departments
INSERT INTO departments (name, head, budget, employee_count) VALUES
  ('Engineering', 'Franklin Wong', 5000000, 8),
  ('Human Resources', 'Jennifer Wallace', 1500000, 4),
  ('Finance', 'Ramesh Patel', 2000000, 3),
  ('Marketing', 'Neha Sharma', 1800000, 4),
  ('Operations', 'James Borg', 3000000, 3),
  ('Research & Development', 'Dr. Sunil Mehta', 4000000, 3),
  ('Sales', 'Kiran Reddy', 2500000, 3),
  ('IT Support', 'Arjun Nair', 1200000, 2),
  ('Legal & Compliance', 'Deepa Krishnan', 900000, 1),
  ('Customer Success', 'Priya Menon', 1100000, 2)
ON CONFLICT (name) DO NOTHING;

-- Seed employees
INSERT INTO employees (first_name, last_name, email, job_title, department, band, status, location, salary, hire_date, gender, emp_type, skills) VALUES
  ('James','Borg','james.borg@nexus.com','CEO','Operations','L7','Active','Mumbai',320000,'2002-11-01','Male','Full-time',ARRAY['leadership','strategy','finance']),
  ('Franklin','Wong','franklin.wong@nexus.com','VP Engineering','Engineering','L6','Active','Bengaluru',280000,'2009-02-15','Male','Full-time',ARRAY['java','architecture','agile']),
  ('John','Smith','john.smith@nexus.com','Senior Engineer','Engineering','L4','Active','Bengaluru',150000,'2015-06-01','Male','Full-time',ARRAY['python','react','aws']),
  ('Sneha','Iyer','sneha.iyer@nexus.com','HR Manager','Human Resources','L4','Active','Mumbai',120000,'2017-03-20','Female','Full-time',ARRAY['recruitment','payroll','compliance']),
  ('Rohan','Verma','rohan.verma@nexus.com','Frontend Developer','Engineering','L3','Active','Hyderabad',95000,'2020-07-10','Male','Full-time',ARRAY['react','css','figma']),
  ('Priya','Nair','priya.nair@nexus.com','Data Analyst','Finance','L3','Active','Pune',90000,'2021-01-15','Female','Full-time',ARRAY['sql','excel','tableau']),
  ('Aditya','Kulkarni','aditya.kulkarni@nexus.com','DevOps Engineer','Engineering','L4','Active','Bengaluru',140000,'2018-09-05','Male','Full-time',ARRAY['kubernetes','ci/cd','terraform']),
  ('Neha','Sharma','neha.sharma@nexus.com','Marketing Lead','Marketing','L4','Active','Delhi',115000,'2016-04-22','Female','Full-time',ARRAY['seo','content','analytics']),
  ('Vijay','Kumar','vijay.kumar@nexus.com','Sales Manager','Sales','L5','Active','Chennai',160000,'2014-11-30','Male','Full-time',ARRAY['crm','negotiation','b2b']),
  ('Ananya','Krishnan','ananya.k@nexus.com','Backend Developer','Engineering','L3','Active','Bengaluru',105000,'2022-03-14','Female','Full-time',ARRAY['node.js','postgres','redis']),
  ('Ramesh','Patel','ramesh.patel@nexus.com','CFO','Finance','L6','Active','Mumbai',260000,'2010-08-01','Male','Full-time',ARRAY['accounting','taxation','strategy']),
  ('Deepa','Krishnan','deepa.k@nexus.com','Legal Counsel','Legal & Compliance','L5','Active','Mumbai',175000,'2013-05-18','Female','Full-time',ARRAY['corporate law','compliance','contracts']),
  ('Arjun','Nair','arjun.nair@nexus.com','IT Manager','IT Support','L4','Active','Bengaluru',125000,'2019-02-28','Male','Full-time',ARRAY['networking','security','helpdesk']),
  ('Priya','Menon','priya.menon@nexus.com','Customer Success Lead','Customer Success','L4','Active','Hyderabad',110000,'2020-10-05','Female','Full-time',ARRAY['crm','onboarding','retention']),
  ('Ahmad','Jabbar','ahmad.j@nexus.com','QA Engineer','Engineering','L3','Active','Bengaluru',88000,'2021-07-19','Male','Full-time',ARRAY['selenium','jira','testing']),
  ('Kavitha','Rajan','kavitha.r@nexus.com','HR Executive','Human Resources','L2','Active','Chennai',65000,'2023-01-10','Female','Full-time',ARRAY['payroll','onboarding','attendance']),
  ('Suresh','Babu','suresh.b@nexus.com','DevOps Intern','Engineering','L1','Active','Remote',45000,'2024-01-08','Male','Intern',ARRAY['linux','docker']),
  ('Meera','Pillai','meera.p@nexus.com','Graphic Designer','Marketing','L2','Active','Kochi',68000,'2022-09-01','Female','Full-time',ARRAY['photoshop','illustrator','figma']),
  ('Kiran','Reddy','kiran.r@nexus.com','Sales VP','Sales','L5','Active','Hyderabad',180000,'2012-07-14','Male','Full-time',ARRAY['salesforce','pipeline','leadership']),
  ('Sonia','Gupta','sonia.g@nexus.com','Recruiter','Human Resources','L2','Active','Delhi',72000,'2022-05-16','Female','Full-time',ARRAY['sourcing','interviews','linkedin'])
ON CONFLICT (email) DO NOTHING;

-- Seed assets
INSERT INTO assets (name, type, serial_number, assigned_to, purchase_cost, condition, warranty_expiry, status) VALUES
  ('MacBook Pro 16"','Laptop','MBP-2024-001','John Smith',185000,'Excellent','2027-03-31','Assigned'),
  ('Dell XPS 15','Laptop','DXP-2023-045','Rohan Verma',125000,'Good','2026-06-30','Assigned'),
  ('iPhone 15 Pro','Mobile','APL-2024-112','Sneha Iyer',119900,'Excellent','2025-09-30','Assigned'),
  ('Standing Desk','Furniture','DESK-2022-007','Franklin Wong',45000,'Good',NULL,'Assigned'),
  ('Logitech MX Keys','Peripheral','LOG-2023-089','Aditya Kulkarni',8500,'Excellent','2026-01-15','Assigned'),
  ('Samsung 27" Monitor','Monitor','SAM-2023-034','Ananya Krishnan',28000,'Good','2026-08-31','Assigned'),
  ('ThinkPad T14s','Laptop','LEN-2024-023','Ahmad Jabbar',95000,'Excellent','2027-01-31','Assigned'),
  ('iPad Air','Tablet','APL-2024-089','Neha Sharma',69900,'Good','2026-03-31','Assigned'),
  ('HP LaserJet Pro','Printer','HP-2021-004',NULL,42000,'Fair','2024-12-31','Available'),
  ('Conference Webcam','Peripheral','LOG-2023-120',NULL,12000,'Excellent','2026-05-31','Available')
ON CONFLICT DO NOTHING;

-- Seed leave requests
INSERT INTO leave_requests (employee_name, leave_type, from_date, to_date, days, reason, status) VALUES
  ('Rohan Verma','Casual','2024-09-10','2024-09-11',2,'Family function','Approved'),
  ('Sneha Iyer','Medical','2024-09-03','2024-09-04',2,'Doctor appointment','Approved'),
  ('Ahmad Jabbar','Annual','2024-09-16','2024-09-20',5,'Vacation','Pending'),
  ('Ananya Krishnan','Casual','2024-09-23','2024-09-23',1,'Personal work','Pending'),
  ('Kavitha Rajan','Medical','2024-09-05','2024-09-05',1,'Checkup','Approved'),
  ('Meera Pillai','Annual','2024-10-01','2024-10-05',5,'Travel','Pending'),
  ('Suresh Babu','Casual','2024-09-18','2024-09-18',1,'Emergency','Rejected')
ON CONFLICT DO NOTHING;

-- Seed performance reviews
INSERT INTO performance_reviews (employee_name, department, period, technical, communication, teamwork, leadership, overall, rating) VALUES
  ('John Smith','Engineering','2023-Annual',9.0,7.5,8.5,6.0,7.8,'Exceeds Expectations'),
  ('Franklin Wong','Engineering','2023-Annual',9.5,9.0,9.5,9.5,9.4,'Outstanding'),
  ('Sneha Iyer','Human Resources','2023-Annual',7.0,9.0,8.5,8.0,8.1,'Exceeds Expectations'),
  ('Rohan Verma','Engineering','2023-Annual',8.0,7.0,8.0,5.5,7.1,'Meets Expectations'),
  ('Aditya Kulkarni','Engineering','2023-Annual',9.0,7.5,8.0,7.0,7.9,'Exceeds Expectations'),
  ('Vijay Kumar','Sales','2023-Annual',6.5,9.5,8.0,8.5,8.1,'Exceeds Expectations'),
  ('Neha Sharma','Marketing','2023-Annual',7.0,9.0,8.5,7.5,8.0,'Exceeds Expectations'),
  ('Ramesh Patel','Finance','2023-Annual',8.5,8.0,8.5,9.0,8.5,'Outstanding'),
  ('Ahmad Jabbar','Engineering','2024-H1',7.5,6.5,7.5,5.0,6.6,'Meets Expectations'),
  ('Ananya Krishnan','Engineering','2024-H1',8.5,7.0,8.0,6.0,7.4,'Meets Expectations')
ON CONFLICT DO NOTHING;

-- Seed training programs
INSERT INTO training_programs (name, type, mode, duration, cost, enrolled, completed, department) VALUES
  ('AWS Cloud Practitioner','Technical','Online',24,15000,12,9,'Engineering'),
  ('Agile & Scrum Master','Technical','Hybrid',16,8000,18,15,'Engineering'),
  ('HR Compliance 2024','Compliance','Online',8,3000,6,6,'Human Resources'),
  ('Communication Skills','Soft Skills','Offline',12,5000,25,22,'General'),
  ('Leadership Essentials','Leadership','Hybrid',20,12000,8,5,'Management'),
  ('Data Privacy & GDPR','Compliance','Online',6,2500,30,28,'General'),
  ('Python for Analysts','Technical','Online',30,10000,10,7,'Finance'),
  ('Safety at Workplace','Safety','Offline',4,1500,35,35,'General'),
  ('React Advanced Patterns','Technical','Online',20,8000,8,4,'Engineering'),
  ('Negotiation Skills','Soft Skills','Offline',8,6000,12,10,'Sales')
ON CONFLICT DO NOTHING;

-- Seed attendance
INSERT INTO attendance (employee_name, month, year, days_tracked, present, absent, half_days, avg_hours, total_hours) VALUES
  ('John Smith','September',2024,22,21,1,0,9.2,193.2),
  ('Franklin Wong','September',2024,22,22,0,0,9.8,215.6),
  ('Sneha Iyer','September',2024,22,20,1,1,8.5,170.0),
  ('Rohan Verma','September',2024,22,19,2,1,8.8,167.2),
  ('Aditya Kulkarni','September',2024,22,21,0,1,9.0,189.0),
  ('Neha Sharma','September',2024,22,20,2,0,8.2,164.0),
  ('Ahmad Jabbar','September',2024,22,18,3,1,8.0,144.0),
  ('Ananya Krishnan','September',2024,22,22,0,0,9.1,200.2),
  ('Vijay Kumar','September',2024,22,20,1,1,8.6,172.0),
  ('Ramesh Patel','September',2024,22,21,1,0,8.9,186.9)
ON CONFLICT DO NOTHING;

-- Seed donations
INSERT INTO donations (donor, amount, campaign, method, donation_date, status) VALUES
  ('John Smith',5000,'Education Fund','UPI','2024-09-02','Confirmed'),
  ('Sneha Iyer',3000,'Cancer Research','Net Banking','2024-09-05','Confirmed'),
  ('Franklin Wong',10000,'Education Fund','NEFT','2024-09-08','Confirmed'),
  ('Rohan Verma',2000,'Green Initiative','UPI','2024-09-10','Confirmed'),
  ('Aditya Kulkarni',5000,'Flood Relief 2024','UPI','2024-09-12','Confirmed'),
  ('Neha Sharma',3500,'Cancer Research','Cheque','2024-09-15','Confirmed'),
  ('Vijay Kumar',8000,'Education Fund','NEFT','2024-09-18','Confirmed'),
  ('Ananya Krishnan',2500,'Green Initiative','UPI','2024-09-20','Confirmed')
ON CONFLICT DO NOTHING;

-- Seed campaigns
INSERT INTO campaigns (name, description, goal, raised, icon, end_date, status) VALUES
  ('Education Fund','Scholarships for underprivileged children',500000,325000,'📚','2024-12-31','Active'),
  ('Cancer Research','Supporting medical research initiatives',300000,187000,'🎗️','2024-11-30','Active'),
  ('Green Initiative','Tree plantation & sustainability',200000,98000,'🌱','2024-10-31','Active'),
  ('Flood Relief 2024','Emergency relief for flood victims',400000,380000,'🌊','2024-09-30','Active')
ON CONFLICT DO NOTHING;
