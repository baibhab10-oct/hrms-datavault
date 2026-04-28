import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';

const fmtINR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const ini = (fn, ln) => ((fn||'?')[0] + (ln||'?')[0]).toUpperCase();

const THEMES = ['aurora','dark','light','corporate','neon','mono'];

function Toast({ toasts }) {
  return (
    <div style={{position:'fixed',bottom:'1.5rem',right:'1.5rem',zIndex:9999,display:'flex',flexDirection:'column',gap:'.5rem'}}>
      {toasts.map(t => (
        <div key={t.id} style={{
          padding:'.75rem 1.25rem',borderRadius:'12px',fontFamily:'DM Sans,sans-serif',fontSize:'.875rem',fontWeight:500,
          boxShadow:'0 8px 32px rgba(0,0,0,.3)',
          background: t.type==='success'?'rgba(74,222,128,.15)':t.type==='error'?'rgba(248,113,113,.15)':'rgba(96,165,250,.15)',
          border: `1px solid ${t.type==='success'?'rgba(74,222,128,.4)':t.type==='error'?'rgba(248,113,113,.4)':'rgba(96,165,250,.4)'}`,
          color: t.type==='success'?'#4ade80':t.type==='error'?'#f87171':'#60a5fa',
          animation:'fadeIn .3s ease'
        }}>
          {t.type==='success'?'✓ ':t.type==='error'?'✕ ':'ℹ '}{t.msg}
        </div>
      ))}
    </div>
  );
}

export default function HRMS() {
  const [page, setPage] = useState('login');
  const [theme, setTheme] = useState('aurora');
  const [user, setUser] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(false);

  // Data state
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [assets, setAssets] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [training, setTraining] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [donations, setDonations] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [stats, setStats] = useState({});

  // UI state
  const [empSearch, setEmpSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [leaveFilter, setLeaveFilter] = useState('all');
  const [modal, setModal] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState({});
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [auditOpen, setAuditOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const toast = useCallback((msg, type='success') => {
    const id = Date.now();
    setToasts(t => [...t, {id,msg,type}]);
    setTimeout(() => setToasts(t => t.filter(x=>x.id!==id)), 3500);
  }, []);

  const apiFetch = useCallback(async (url, opts={}) => {
    try {
      const res = await fetch(url, { headers:{'Content-Type':'application/json'}, ...opts });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      return data;
    } catch(e) { toast(e.message,'error'); throw e; }
  }, [toast]);

  // Load all data
  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [e,d,l,a,p,tr,at,pay,don,camp,s] = await Promise.all([
        apiFetch('/api/employees'),
        apiFetch('/api/departments'),
        apiFetch('/api/leave'),
        apiFetch('/api/assets'),
        apiFetch('/api/performance'),
        apiFetch('/api/training'),
        apiFetch('/api/attendance'),
        apiFetch('/api/payroll'),
        apiFetch('/api/donations'),
        apiFetch('/api/campaigns'),
        apiFetch('/api/stats'),
      ]);
      setEmployees(e); setDepartments(d); setLeaves(l); setAssets(a);
      setPerformance(p); setTraining(tr); setAttendance(at); setPayroll(pay);
      setDonations(don); setCampaigns(camp); setStats(s);
    } catch(e) { console.error(e); }
    setLoading(false);
  }, [apiFetch]);

  useEffect(() => {
    const saved = localStorage.getItem('hrms_theme') || 'aurora';
    setTheme(saved);
    // Check auth
    apiFetch('/api/auth/me').then(d => {
      setUser(d.user);
      setPage('dashboard');
      loadAll();
    }).catch(() => {});
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    const email = e.target.email.value;
    const password = e.target.password.value;
    try {
      const data = await apiFetch('/api/auth/login', {method:'POST', body:JSON.stringify({email,password})});
      setUser(data.user);
      setPage('dashboard');
      toast('Welcome back, ' + data.user.name.split(' ')[0] + '!','success');
      loadAll();
    } catch {}
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', {method:'POST'});
    setUser(null); setPage('login');
    toast('Logged out','success');
  };

  const switchTheme = (t) => {
    setTheme(t);
    localStorage.setItem('hrms_theme', t);
    setThemeMenuOpen(false);
  };

  const openModal = (name, target=null) => {
    setModal(name);
    setEditTarget(target);
    if(target) setForm({...target});
    else setForm({});
  };
  const closeModal = () => { setModal(null); setEditTarget(null); setForm({}); };

  // --- Employees ---
  const filteredEmployees = employees.filter(e => {
    const q = empSearch.toLowerCase();
    const match = !q || `${e.first_name} ${e.last_name} ${e.email} ${e.job_title}`.toLowerCase().includes(q);
    const dMatch = !deptFilter || e.department === deptFilter;
    return match && dMatch;
  });

  const saveEmployee = async () => {
    try {
      if (editTarget?.id) {
        const updated = await apiFetch(`/api/employees/${editTarget.id}`, {method:'PUT', body:JSON.stringify(form)});
        setEmployees(prev => prev.map(e => e.id===updated.id ? updated : e));
        toast('Employee updated!');
      } else {
        const created = await apiFetch('/api/employees', {method:'POST', body:JSON.stringify(form)});
        setEmployees(prev => [...prev, created]);
        toast('Employee added!');
      }
      const s = await apiFetch('/api/stats');
      setStats(s);
      closeModal();
    } catch {}
  };

  const deleteEmployee = async (id) => {
    if (!confirm('Delete this employee?')) return;
    try {
      await apiFetch(`/api/employees/${id}`, {method:'DELETE'});
      setEmployees(prev => prev.filter(e=>e.id!==id));
      toast('Employee deleted','error');
      const s = await apiFetch('/api/stats');
      setStats(s);
    } catch {}
  };

  // --- Leave ---
  const saveLeave = async () => {
    try {
      const from = new Date(form.from_date), to = new Date(form.to_date);
      const days = Math.max(1,Math.round((to-from)/(1000*60*60*24))+1);
      if (editTarget?.id) {
        const updated = await apiFetch('/api/leave', {method:'PATCH', body:JSON.stringify({id:editTarget.id, status:form.status||editTarget.status})});
        setLeaves(prev=>prev.map(l=>l.id===updated.id?updated:l));
        toast('Leave updated!');
      } else {
        const created = await apiFetch('/api/leave', {method:'POST', body:JSON.stringify({...form,days})});
        setLeaves(prev=>[...prev, created]);
        toast('Leave request submitted!');
      }
      closeModal();
    } catch {}
  };

  const updateLeave = async (id, status) => {
    try {
      const updated = await apiFetch('/api/leave', {method:'PATCH', body:JSON.stringify({id,status})});
      setLeaves(prev=>prev.map(l=>l.id===updated.id?updated:l));
      toast(status==='Approved'?'Leave approved!':'Leave rejected', status==='Approved'?'success':'error');
    } catch {}
  };

  // --- Assets ---
  const saveAsset = async () => {
    try {
      if (editTarget?.id) {
        const updated = await apiFetch('/api/assets', {method:'PUT', body:JSON.stringify({...form,id:editTarget.id})});
        setAssets(prev=>prev.map(a=>a.id===updated.id?updated:a));
        toast('Asset updated!');
      } else {
        const created = await apiFetch('/api/assets', {method:'POST', body:JSON.stringify(form)});
        setAssets(prev=>[...prev, created]);
        toast('Asset added!');
      }
      closeModal();
    } catch {}
  };

  const deleteAsset = async (id) => {
    if(!confirm('Delete asset?')) return;
    await apiFetch(`/api/assets?id=${id}`, {method:'DELETE'});
    setAssets(prev=>prev.filter(a=>a.id!==id));
    toast('Asset deleted','error');
  };

  // --- Performance ---
  const saveReview = async () => {
    try {
      const t=parseFloat(form.technical)||0, c=parseFloat(form.communication)||0, tw=parseFloat(form.teamwork)||0, l=parseFloat(form.leadership)||0;
      const overall=((t+c+tw+l)/4).toFixed(1);
      if (editTarget?.id) {
        const updated = await apiFetch('/api/performance', {method:'PUT', body:JSON.stringify({...form,id:editTarget.id,overall})});
        setPerformance(prev=>prev.map(p=>p.id===updated.id?updated:p));
        toast('Review updated!');
      } else {
        const created = await apiFetch('/api/performance', {method:'POST', body:JSON.stringify({...form,overall})});
        setPerformance(prev=>[...prev, created]);
        toast('Review saved!');
      }
      closeModal();
    } catch {}
  };

  const deleteReview = async (id) => {
    if(!confirm('Delete review?')) return;
    await apiFetch(`/api/performance?id=${id}`, {method:'DELETE'});
    setPerformance(prev=>prev.filter(p=>p.id!==id));
    toast('Review deleted','error');
  };

  // --- Training ---
  const saveTraining = async () => {
    try {
      if (editTarget?.id) {
        const updated = await apiFetch('/api/training', {method:'PUT', body:JSON.stringify({...form,id:editTarget.id})});
        setTraining(prev=>prev.map(t=>t.id===updated.id?updated:t));
        toast('Training updated!');
      } else {
        const created = await apiFetch('/api/training', {method:'POST', body:JSON.stringify(form)});
        setTraining(prev=>[...prev, created]);
        toast('Training program created!');
      }
      closeModal();
    } catch {}
  };

  const deleteTraining = async (id) => {
    if(!confirm('Delete training?')) return;
    await apiFetch(`/api/training?id=${id}`, {method:'DELETE'});
    setTraining(prev=>prev.filter(t=>t.id!==id));
    toast('Training deleted','error');
  };

  // --- Donations ---
  const saveDonation = async () => {
    try {
      const created = await apiFetch('/api/donations', {method:'POST', body:JSON.stringify(form)});
      setDonations(prev=>[created,...prev]);
      const camp = await apiFetch('/api/campaigns');
      setCampaigns(camp);
      toast('Donation recorded!');
      closeModal();
    } catch {}
  };

  const deleteDonation = async (id) => {
    if(!confirm('Delete donation?')) return;
    await apiFetch(`/api/donations?id=${id}`, {method:'DELETE'});
    setDonations(prev=>prev.filter(d=>d.id!==id));
    toast('Donation deleted','error');
  };

  // --- Campaigns ---
  const saveCampaign = async () => {
    try {
      const created = await apiFetch('/api/campaigns', {method:'POST', body:JSON.stringify(form)});
      setCampaigns(prev=>[created,...prev]);
      toast('Campaign created!');
      closeModal();
    } catch {}
  };

  const deleteCampaign = async (id) => {
    if(!confirm('Delete campaign?')) return;
    await apiFetch(`/api/campaigns?id=${id}`, {method:'DELETE'});
    setCampaigns(prev=>prev.filter(c=>c.id!==id));
    toast('Campaign deleted','error');
  };

  const loadAudit = async () => {
    const logs = await apiFetch('/api/audit');
    setAuditLogs(logs);
    setAuditOpen(true);
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const filteredLeaves = leaveFilter === 'all' ? leaves : leaves.filter(l=>l.status===leaveFilter);

  // ===================== RENDER =====================
  if (page === 'login') return (
    <div data-theme={theme} style={{minHeight:'100vh',background:'var(--bg-base)',display:'flex',alignItems:'center',justifyContent:'center',position:'relative'}}>
      <div style={{position:'fixed',inset:0,background:'var(--gradient-hero)',pointerEvents:'none'}}/>
      <style>{CSS}</style>
      <div className="login-card">
        <div className="login-logo">
          <h1>DATA <span>VAULT</span></h1>
          <p>Company Record System · HR Portal</p>
        </div>
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input name="email" className="form-input" type="email" defaultValue="admin@datavault.com" required placeholder="admin@datavault.com"/>
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input name="password" className="form-input" type="password" defaultValue="admin123" required placeholder="••••••••"/>
          </div>
          <button type="submit" className="btn btn-primary" style={{width:'100%',justifyContent:'center',padding:'.75rem'}}>
            Sign In →
          </button>
        </form>
        <div className="login-divider">demo credentials pre-filled</div>
        <div style={{textAlign:'center',fontSize:'.78rem',color:'var(--text-muted)'}}>
          admin@datavault.com · admin123
        </div>
      </div>
      <Toast toasts={toasts}/>
    </div>
  );

  const NAV_ITEMS = [
    {id:'dashboard',icon:'⊞',label:'Dashboard'},
    {id:'employees',icon:'👥',label:'Employees'},
    {id:'departments',icon:'🏢',label:'Departments'},
    {id:'payroll',icon:'💰',label:'Payroll'},
    {id:'leave',icon:'📅',label:'Leave',badge:leaves.filter(l=>l.status==='Pending').length||null},
    {id:'attendance',icon:'⏱',label:'Attendance'},
    {id:'performance',icon:'⭐',label:'Performance'},
    {id:'training',icon:'🎓',label:'Training'},
    {id:'assets',icon:'💻',label:'Assets'},
    {id:'donations',icon:'💝',label:'Donations'},
    {id:'campaigns',icon:'🎯',label:'Campaigns'},
    {id:'reports',icon:'📊',label:'Reports'},
    {id:'analytics',icon:'📈',label:'Analytics'},
  ];

  const DEPT_NAMES = [...new Set(employees.map(e=>e.department).filter(Boolean))].sort();

  return (
    <div data-theme={theme} style={{minHeight:'100vh',background:'var(--bg-base)',color:'var(--text-primary)'}}>
      <Head><title>DATA VAULT — HRMS</title></Head>
      <style>{CSS}</style>

      {/* NAV */}
      <nav>
        <div className="nav-logo">
          <span style={{fontSize:'1.4rem'}}>⬡</span> DATA <span>VAULT</span>
        </div>
        <div className="nav-links">
          {['Dashboard','Employees','Payroll','Analytics'].map(n=>(
            <button key={n} className={`nav-link${page===n.toLowerCase()?` active`:''}`}
              onClick={()=>setPage(n.toLowerCase())}>{n}</button>
          ))}
        </div>
        <div className="nav-right" style={{position:'relative'}}>
          <button className="theme-btn" onClick={()=>setThemeMenuOpen(v=>!v)}>🎨</button>
          {themeMenuOpen && (
            <div style={{position:'absolute',top:'46px',right:'180px',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:'12px',padding:'.5rem',display:'flex',gap:'.35rem',flexWrap:'wrap',width:'160px',zIndex:2000}}>
              {THEMES.map(t=>(
                <button key={t} onClick={()=>switchTheme(t)}
                  style={{padding:'.3rem .6rem',borderRadius:'8px',border:`1px solid ${theme===t?'var(--accent)':'var(--border)'}`,background:theme===t?'var(--accent-glow)':'transparent',color:'var(--text-secondary)',cursor:'pointer',fontSize:'.72rem',fontFamily:'DM Sans,sans-serif'}}>
                  {t}
                </button>
              ))}
            </div>
          )}
          <button className="btn btn-ghost btn-sm" onClick={()=>setNotifOpen(true)}>
            🔔 {leaves.filter(l=>l.status==='Pending').length>0&&<span style={{marginLeft:'.2rem',background:'var(--accent)',color:'#fff',borderRadius:'99px',padding:'0 .3rem',fontSize:'.65rem'}}>{leaves.filter(l=>l.status==='Pending').length}</span>}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={()=>setProfileOpen(true)}>
            <span style={{width:26,height:26,borderRadius:'50%',background:'var(--accent)',color:'#fff',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'.7rem',fontWeight:700}}>{user?.name?.split(' ').map(w=>w[0]).join('').slice(0,2)}</span>
            {user?.name?.split(' ')[0]}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout}>⏻</button>
        </div>
      </nav>

      <div className="layout">
        {/* SIDEBAR */}
        <aside className="sidebar">
          {NAV_ITEMS.map(item => (
            <button key={item.id} className={`sidebar-item${page===item.id?' active':''}`} onClick={()=>setPage(item.id)}>
              <span className="icon">{item.icon}</span>
              {item.label}
              {item.badge ? <span className="sidebar-badge">{item.badge}</span> : null}
            </button>
          ))}
          <div style={{borderTop:'1px solid var(--border)',marginTop:'1rem',paddingTop:'1rem'}}>
            <button className="sidebar-item" onClick={loadAudit}><span className="icon">🔍</span>Audit Log</button>
            <button className="sidebar-item" onClick={()=>setSettingsOpen(true)}><span className="icon">⚙️</span>Settings</button>
          </div>
        </aside>

        <main className="main">
          {loading && <div style={{textAlign:'center',padding:'4rem',color:'var(--text-muted)'}}>Loading...</div>}

          {/* ===== DASHBOARD ===== */}
          {page==='dashboard' && (
            <div className="page active">
              <div className="dashboard-hero">
                <div className="hero-greeting">{greeting}, <em>{user?.name?.split(' ')[0]}</em> 👋</div>
                <div className="hero-sub">Here's what's happening at Nexus Corp today</div>
                <div className="hero-date">📅 {new Date().toDateString()}</div>
              </div>
              <div className="stats-grid">
                {[
                  {label:'Total Employees',value:stats.employees||employees.length,icon:'👥',change:'Active headcount'},
                  {label:'Pending Leaves',value:stats.pendingLeaves||0,icon:'📅',change:'Awaiting approval'},
                  {label:'Trainings Running',value:stats.trainings||0,icon:'🎓',change:'Active programs'},
                  {label:'Avg Performance',value:stats.avgPerformance||'—',icon:'⭐',change:'Last review cycle'},
                  {label:'Assets Managed',value:stats.assets||0,icon:'💻',change:'Company assets'},
                ].map((s,i)=>(
                  <div key={i} className="stat-card">
                    <div className="stat-label">{s.label}</div>
                    <div className="stat-value">{s.value}</div>
                    <div className="stat-change">{s.change}</div>
                    <div className="stat-icon">{s.icon}</div>
                  </div>
                ))}
              </div>
              <div className="grid-2">
                <div className="card">
                  <div className="card-title">Department Headcount</div>
                  {departments.map(d=>(
                    <div key={d.name} style={{marginBottom:'.75rem'}}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'.25rem'}}>
                        <span style={{fontSize:'.82rem',color:'var(--text-secondary)'}}>{d.name}</span>
                        <span style={{fontSize:'.82rem',fontWeight:600}}>{d.employee_count} staff</span>
                      </div>
                      <div className="progress"><div className="progress-fill" style={{width:`${Math.min(d.employee_count/15*100,100)}%`}}/></div>
                    </div>
                  ))}
                </div>
                <div className="card">
                  <div className="card-title">Pending Actions</div>
                  {leaves.filter(l=>l.status==='Pending').slice(0,5).map(l=>(
                    <div key={l.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'.6rem 0',borderBottom:'1px solid var(--border)'}}>
                      <div>
                        <div style={{fontSize:'.85rem',fontWeight:500,color:'var(--text-primary)'}}>{l.employee_name}</div>
                        <div style={{fontSize:'.75rem',color:'var(--text-muted)'}}>{l.leave_type} · {l.days} day(s)</div>
                      </div>
                      <div style={{display:'flex',gap:'.35rem'}}>
                        <button className="btn btn-primary btn-sm" onClick={()=>updateLeave(l.id,'Approved')}>✓</button>
                        <button className="btn btn-danger btn-sm" onClick={()=>updateLeave(l.id,'Rejected')}>✕</button>
                      </div>
                    </div>
                  ))}
                  {leaves.filter(l=>l.status==='Pending').length===0&&<div style={{color:'var(--text-muted)',fontSize:'.85rem'}}>No pending requests</div>}
                </div>
              </div>
            </div>
          )}

          {/* ===== EMPLOYEES ===== */}
          {page==='employees' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Employee Directory</div>
                <div className="page-subtitle">{employees.length} employees across {departments.length} departments</div>
                <div className="page-actions">
                  <div className="search-bar">
                    <span style={{color:'var(--text-muted)'}}>🔍</span>
                    <input value={empSearch} onChange={e=>setEmpSearch(e.target.value)} placeholder="Search employees..."/>
                  </div>
                  <select className="form-select" style={{width:160}} value={deptFilter} onChange={e=>setDeptFilter(e.target.value)}>
                    <option value="">All Departments</option>
                    {DEPT_NAMES.map(d=><option key={d}>{d}</option>)}
                  </select>
                  <button className="btn btn-primary" onClick={()=>openModal('employee')}>＋ Add Employee</button>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Employee</th><th>Job Title</th><th>Department</th><th>Band</th><th>Status</th><th>Location</th><th>Net Salary</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredEmployees.map(e=>(
                      <tr key={e.id}>
                        <td>
                          <div style={{display:'flex',alignItems:'center',gap:'.6rem'}}>
                            <div className="avatar">{ini(e.first_name,e.last_name)}</div>
                            <div>
                              <div style={{fontWeight:500,color:'var(--text-primary)'}}>{e.first_name} {e.last_name}</div>
                              <div style={{fontSize:'.75rem',color:'var(--text-muted)'}}>{e.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>{e.job_title}</td>
                        <td><span className="badge badge-muted">{e.department}</span></td>
                        <td><span className="badge badge-blue">{e.band}</span></td>
                        <td><span className={`badge badge-${e.status==='Active'?'green':e.status==='On Leave'?'amber':'red'}`}>{e.status}</span></td>
                        <td>{e.location}</td>
                        <td style={{fontWeight:600,color:'var(--accent)'}}>{fmtINR(e.salary)}</td>
                        <td>
                          <div style={{display:'flex',gap:'.3rem'}}>
                            <button className="btn btn-ghost btn-sm" onClick={()=>openModal('employee',e)}>✏️</button>
                            <button className="btn btn-ghost btn-sm" style={{color:'var(--stat-dn)'}} onClick={()=>deleteEmployee(e.id)}>🗑</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===== DEPARTMENTS ===== */}
          {page==='departments' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Departments</div>
                <div className="page-subtitle">{departments.length} departments — budget overview</div>
              </div>
              <div className="grid-2">
                {departments.map(d=>{
                  const deptPay = employees.filter(e=>e.department===d.name).reduce((s,e)=>s+Number(e.salary||0),0);
                  const util = d.budget ? Math.round(deptPay*12/d.budget*100) : 0;
                  return (
                    <div key={d.name} className="card">
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'1rem'}}>
                        <div>
                          <div style={{fontFamily:'Syne,sans-serif',fontWeight:700,fontSize:'1.05rem'}}>{d.name}</div>
                          <div style={{fontSize:'.78rem',color:'var(--text-muted)'}}>Manager: {d.head}</div>
                        </div>
                        <span className="badge badge-pink">{employees.filter(e=>e.department===d.name).length} staff</span>
                      </div>
                      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'.75rem',marginBottom:'1rem'}}>
                        <div style={{background:'var(--bg-card2)',borderRadius:10,padding:'.75rem'}}>
                          <div style={{fontSize:'.7rem',color:'var(--text-muted)'}}>ANNUAL BUDGET</div>
                          <div style={{fontWeight:700,marginTop:'.2rem'}}>{fmtINR(d.budget)}</div>
                        </div>
                        <div style={{background:'var(--bg-card2)',borderRadius:10,padding:'.75rem'}}>
                          <div style={{fontSize:'.7rem',color:'var(--text-muted)'}}>MONTHLY PAYROLL</div>
                          <div style={{fontWeight:700,marginTop:'.2rem'}}>{fmtINR(deptPay)}</div>
                        </div>
                      </div>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'.35rem'}}>
                        <span style={{fontSize:'.75rem',color:'var(--text-muted)'}}>Budget Utilisation</span>
                        <span style={{fontSize:'.75rem',fontWeight:600,color:util>90?'var(--stat-dn)':util>70?'#fbbf24':'var(--stat-up)'}}>{util}%</span>
                      </div>
                      <div className="progress"><div className="progress-fill" style={{width:`${Math.min(util,100)}%`,background:util>90?'var(--accent3)':util>70?'#fbbf24':undefined}}/></div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ===== PAYROLL ===== */}
          {page==='payroll' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Payroll Management</div>
                <div className="page-subtitle">Salary records and compensation</div>
              </div>
              <div className="stats-grid" style={{gridTemplateColumns:'repeat(4,1fr)'}}>
                {[
                  {label:'Total Monthly Payroll',value:fmtINR(payroll.reduce((s,e)=>s+Number(e.net||0),0))},
                  {label:'Highest Salary',value:fmtINR(Math.max(...payroll.map(e=>Number(e.salary||0))))},
                  {label:'Avg Net Salary',value:fmtINR(payroll.length?Math.round(payroll.reduce((s,e)=>s+Number(e.net||0),0)/payroll.length):0)},
                  {label:'Annual Payroll',value:fmtINR(payroll.reduce((s,e)=>s+Number(e.net||0),0)*12)},
                ].map((s,i)=>(
                  <div key={i} className="stat-card">
                    <div className="stat-label">{s.label}</div>
                    <div className="stat-value" style={{fontSize:'1.25rem'}}>{s.value}</div>
                  </div>
                ))}
              </div>
              <div className="table-wrap" style={{marginTop:'1rem'}}>
                <table>
                  <thead><tr><th>Employee</th><th>Department</th><th>Basic</th><th>HRA</th><th>DA</th><th>Bonus</th><th>Deductions</th><th>Net Salary</th><th>Rank</th></tr></thead>
                  <tbody>
                    {payroll.map((e,i)=>(
                      <tr key={e.id}>
                        <td><div style={{fontWeight:500,color:'var(--text-primary)'}}>{e.first_name} {e.last_name}</div></td>
                        <td><span className="badge badge-muted">{e.department}</span></td>
                        <td>{fmtINR(e.basic)}</td>
                        <td>{fmtINR(e.hra)}</td>
                        <td>{fmtINR(e.da)}</td>
                        <td style={{color:'var(--stat-up)'}}>{fmtINR(e.bonus)}</td>
                        <td style={{color:'var(--stat-dn)'}}>-{fmtINR(e.deductions)}</td>
                        <td style={{fontWeight:700,color:'var(--accent)'}}>{fmtINR(e.net)}</td>
                        <td><span className={`badge badge-${i<3?'green':'muted'}`}>#{i+1}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===== LEAVE ===== */}
          {page==='leave' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Leave Requests</div>
                <div className="page-subtitle">Manage employee time-off requests</div>
                <div className="page-actions">
                  <button className="btn btn-primary" onClick={()=>openModal('leave')}>＋ Apply Leave</button>
                </div>
              </div>
              <div className="tabs">
                {['all','Pending','Approved','Rejected'].map(f=>(
                  <button key={f} className={`tab${leaveFilter===f?' active':''}`} onClick={()=>setLeaveFilter(f)}>
                    {f.charAt(0).toUpperCase()+f.slice(1)}
                    {f==='Pending'&&leaves.filter(l=>l.status==='Pending').length>0&&
                      <span className="sidebar-badge" style={{background:'#fbbf24',color:'#000',marginLeft:'.35rem'}}>{leaves.filter(l=>l.status==='Pending').length}</span>}
                  </button>
                ))}
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Employee</th><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredLeaves.map(l=>(
                      <tr key={l.id}>
                        <td style={{fontWeight:500,color:'var(--text-primary)'}}>{l.employee_name}</td>
                        <td><span className={`badge badge-${l.leave_type==='Medical'?'red':l.leave_type==='Annual'?'blue':'pink'}`}>{l.leave_type}</span></td>
                        <td>{l.from_date?.slice?.(0,10)}</td>
                        <td>{l.to_date?.slice?.(0,10)}</td>
                        <td style={{fontWeight:600}}>{l.days}</td>
                        <td style={{fontSize:'.82rem',color:'var(--text-muted)',maxWidth:200}}>{l.reason}</td>
                        <td><span className={`badge badge-${l.status==='Approved'?'green':l.status==='Pending'?'amber':'red'}`}>{l.status}</span></td>
                        <td>
                          <div style={{display:'flex',gap:'.3rem'}}>
                            {l.status==='Pending'&&<>
                              <button className="btn btn-primary btn-sm" onClick={()=>updateLeave(l.id,'Approved')}>✓</button>
                              <button className="btn btn-danger btn-sm" onClick={()=>updateLeave(l.id,'Rejected')}>✕</button>
                            </>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===== ATTENDANCE ===== */}
          {page==='attendance' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Attendance</div>
                <div className="page-subtitle">Monthly attendance overview</div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Employee</th><th>Days Tracked</th><th>Present</th><th>Absent</th><th>Half Days</th><th>Avg Hours/Day</th><th>Total Hours</th><th>Attendance %</th></tr></thead>
                  <tbody>
                    {attendance.map(a=>(
                      <tr key={a.id}>
                        <td style={{fontWeight:500,color:'var(--text-primary)'}}>{a.employee_name}</td>
                        <td>{a.days_tracked}</td>
                        <td style={{color:'var(--stat-up)',fontWeight:600}}>{a.present}</td>
                        <td style={{color:'var(--stat-dn)'}}>{a.absent}</td>
                        <td style={{color:'#fbbf24'}}>{a.half_days}</td>
                        <td>{a.avg_hours}h</td>
                        <td style={{fontWeight:600}}>{a.total_hours}h</td>
                        <td>
                          <div style={{display:'flex',alignItems:'center',gap:'.5rem'}}>
                            <div className="progress" style={{width:80}}><div className="progress-fill" style={{width:`${Math.round(a.present/a.days_tracked*100)}%`}}/></div>
                            <span style={{fontSize:'.78rem',fontWeight:600}}>{Math.round(a.present/a.days_tracked*100)}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===== PERFORMANCE ===== */}
          {page==='performance' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Performance Reviews</div>
                <div className="page-subtitle">{performance.length} reviews on record</div>
                <div className="page-actions">
                  <button className="btn btn-primary" onClick={()=>openModal('review')}>＋ Add Review</button>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Employee</th><th>Department</th><th>Period</th><th>Technical</th><th>Comm.</th><th>Teamwork</th><th>Leadership</th><th>Overall</th><th>Rating</th><th>Actions</th></tr></thead>
                  <tbody>
                    {performance.map(p=>(
                      <tr key={p.id}>
                        <td style={{fontWeight:500,color:'var(--text-primary)'}}>{p.employee_name}</td>
                        <td><span className="badge badge-muted">{p.department}</span></td>
                        <td><span className="badge badge-blue">{p.period}</span></td>
                        <td style={{textAlign:'center'}}>{p.technical}</td>
                        <td style={{textAlign:'center'}}>{p.communication}</td>
                        <td style={{textAlign:'center'}}>{p.teamwork}</td>
                        <td style={{textAlign:'center'}}>{p.leadership}</td>
                        <td style={{fontWeight:700,color:'var(--accent)',textAlign:'center'}}>{p.overall}</td>
                        <td><span className={`badge badge-${p.rating==='Outstanding'?'green':p.rating==='Exceeds Expectations'?'blue':p.rating==='Needs Improvement'?'red':'muted'}`}>{p.rating}</span></td>
                        <td>
                          <div style={{display:'flex',gap:'.3rem'}}>
                            <button className="btn btn-ghost btn-sm" onClick={()=>openModal('review',p)}>✏️</button>
                            <button className="btn btn-ghost btn-sm" style={{color:'var(--stat-dn)'}} onClick={()=>deleteReview(p.id)}>🗑</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===== TRAINING ===== */}
          {page==='training' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Training Programs</div>
                <div className="page-subtitle">{training.length} programs</div>
                <div className="page-actions">
                  <button className="btn btn-primary" onClick={()=>openModal('training')}>＋ New Program</button>
                </div>
              </div>
              <div className="grid-2">
                {training.map(t=>{
                  const pct = t.enrolled ? Math.round(t.completed/t.enrolled*100) : 0;
                  return (
                    <div key={t.id} className="card">
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'.75rem'}}>
                        <div>
                          <div style={{fontWeight:700,color:'var(--text-primary)',marginBottom:'.25rem'}}>{t.name}</div>
                          <div style={{display:'flex',gap:'.4rem',flexWrap:'wrap'}}>
                            <span className="badge badge-blue">{t.type}</span>
                            <span className="badge badge-muted">{t.mode}</span>
                            <span className="badge badge-purple">{t.department}</span>
                          </div>
                        </div>
                        <div style={{display:'flex',gap:'.35rem'}}>
                          <button className="btn btn-ghost btn-sm" onClick={()=>openModal('training',t)}>✏️</button>
                          <button className="btn btn-ghost btn-sm" style={{color:'var(--stat-dn)'}} onClick={()=>deleteTraining(t.id)}>🗑</button>
                        </div>
                      </div>
                      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'.5rem',marginBottom:'.75rem'}}>
                        {[['Duration',t.duration+'h'],['Enrolled',t.enrolled],['Cost',fmtINR(t.cost)]].map(([k,v])=>(
                          <div key={k} style={{background:'var(--bg-card2)',borderRadius:8,padding:'.5rem',textAlign:'center'}}>
                            <div style={{fontSize:'.65rem',color:'var(--text-muted)'}}>{k}</div>
                            <div style={{fontWeight:700,fontSize:'.9rem'}}>{v}</div>
                          </div>
                        ))}
                      </div>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'.35rem'}}>
                        <span style={{fontSize:'.75rem',color:'var(--text-muted)'}}>Completion</span>
                        <span style={{fontSize:'.75rem',fontWeight:600}}>{t.completed}/{t.enrolled} ({pct}%)</span>
                      </div>
                      <div className="progress"><div className="progress-fill" style={{width:`${pct}%`}}/></div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ===== ASSETS ===== */}
          {page==='assets' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Asset Management</div>
                <div className="page-subtitle">{assets.length} assets tracked</div>
                <div className="page-actions">
                  <button className="btn btn-primary" onClick={()=>openModal('asset')}>＋ Add Asset</button>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Asset</th><th>Type</th><th>Serial</th><th>Assigned To</th><th>Purchase Cost</th><th>Condition</th><th>Warranty</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {assets.map(a=>(
                      <tr key={a.id}>
                        <td style={{fontWeight:500,color:'var(--text-primary)'}}>{a.name}</td>
                        <td><span className="badge badge-muted">{a.type}</span></td>
                        <td style={{fontSize:'.8rem',color:'var(--text-muted)'}}>{a.serial_number||'—'}</td>
                        <td>{a.assigned_to||<span style={{color:'var(--text-muted)'}}>Unassigned</span>}</td>
                        <td>{fmtINR(a.purchase_cost)}</td>
                        <td><span className={`badge badge-${a.condition==='Excellent'||a.condition==='New'?'green':a.condition==='Good'?'blue':a.condition==='Fair'?'amber':'red'}`}>{a.condition}</span></td>
                        <td style={{fontSize:'.82rem'}}>{a.warranty_expiry?.slice?.(0,10)||'—'}</td>
                        <td><span className={`badge badge-${a.status==='Assigned'?'green':'blue'}`}>{a.status}</span></td>
                        <td>
                          <div style={{display:'flex',gap:'.3rem'}}>
                            <button className="btn btn-ghost btn-sm" onClick={()=>openModal('asset',a)}>✏️</button>
                            <button className="btn btn-ghost btn-sm" style={{color:'var(--stat-dn)'}} onClick={()=>deleteAsset(a.id)}>🗑</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===== DONATIONS ===== */}
          {page==='donations' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Donation Management</div>
                <div className="page-subtitle">Track all employee and corporate donations</div>
                <div className="page-actions">
                  <button className="btn btn-primary" onClick={()=>openModal('donation')}>＋ Record Donation</button>
                </div>
              </div>
              <div className="stats-grid" style={{gridTemplateColumns:'repeat(4,1fr)'}}>
                {[
                  {label:'Total Raised',value:fmtINR(donations.reduce((s,d)=>s+Number(d.amount||0),0))},
                  {label:'Active Campaigns',value:campaigns.filter(c=>c.status==='Active').length},
                  {label:'Unique Donors',value:new Set(donations.map(d=>d.donor)).size},
                  {label:'Avg Donation',value:fmtINR(donations.length?Math.round(donations.reduce((s,d)=>s+Number(d.amount||0),0)/donations.length):0)},
                ].map((s,i)=>(
                  <div key={i} className="stat-card">
                    <div className="stat-label">{s.label}</div>
                    <div className="stat-value" style={{fontSize:'1.25rem'}}>{s.value}</div>
                  </div>
                ))}
              </div>
              <div className="table-wrap" style={{marginTop:'1rem'}}>
                <table>
                  <thead><tr><th>Donor</th><th>Amount</th><th>Campaign</th><th>Method</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {donations.map(d=>(
                      <tr key={d.id}>
                        <td style={{fontWeight:500,color:'var(--text-primary)'}}>{d.donor}</td>
                        <td style={{fontWeight:700,color:'var(--accent)'}}>{fmtINR(d.amount)}</td>
                        <td>{d.campaign||'—'}</td>
                        <td><span className="badge badge-muted">{d.method}</span></td>
                        <td style={{fontSize:'.82rem'}}>{d.donation_date?.slice?.(0,10)}</td>
                        <td><span className={`badge badge-${d.status==='Confirmed'?'green':'amber'}`}>{d.status}</span></td>
                        <td><button className="btn btn-ghost btn-sm" style={{color:'var(--stat-dn)'}} onClick={()=>deleteDonation(d.id)}>🗑</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===== CAMPAIGNS ===== */}
          {page==='campaigns' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Campaigns</div>
                <div className="page-subtitle">Manage fundraising and giving campaigns</div>
                <div className="page-actions">
                  <button className="btn btn-primary" onClick={()=>openModal('campaign')}>＋ New Campaign</button>
                </div>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:'1.25rem'}}>
                {campaigns.map(c=>{
                  const pct = c.goal ? Math.round(c.raised/c.goal*100) : 0;
                  return (
                    <div key={c.id} className="card" style={{cursor:'default'}}>
                      <div style={{fontSize:'2rem',marginBottom:'.5rem'}}>{c.icon}</div>
                      <div style={{fontWeight:700,marginBottom:'.25rem'}}>{c.name}</div>
                      <div style={{fontSize:'.82rem',color:'var(--text-muted)',marginBottom:'.75rem'}}>{c.description}</div>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'.35rem'}}>
                        <span style={{fontSize:'.8rem',color:'var(--text-muted)'}}>Raised</span>
                        <span style={{fontSize:'.8rem',fontWeight:600}}>{fmtINR(c.raised)} / {fmtINR(c.goal)} ({pct}%)</span>
                      </div>
                      <div className="progress" style={{marginBottom:'.75rem'}}><div className="progress-fill" style={{width:`${Math.min(pct,100)}%`}}/></div>
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                        <span className={`badge badge-${c.status==='Active'?'green':'muted'}`}>{c.status}</span>
                        <button className="btn btn-ghost btn-sm" style={{color:'var(--stat-dn)'}} onClick={()=>deleteCampaign(c.id)}>🗑</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ===== REPORTS ===== */}
          {page==='reports' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Reports & Analytics</div>
                <div className="page-subtitle">Generate and export comprehensive reports</div>
              </div>
              <div className="grid-2">
                <div className="card">
                  <div className="card-title">Quick Reports</div>
                  {[
                    {label:'Employee Summary',icon:'👥'},
                    {label:'Payroll Register',icon:'💰'},
                    {label:'Leave Balance',icon:'📅'},
                    {label:'Asset Inventory',icon:'💻'},
                    {label:'Performance Summary',icon:'⭐'},
                    {label:'Training Completion',icon:'🎓'},
                  ].map(r=>(
                    <div key={r.label} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'.65rem 0',borderBottom:'1px solid var(--border)'}}>
                      <div style={{display:'flex',gap:'.5rem',alignItems:'center'}}>
                        <span>{r.icon}</span>
                        <span style={{fontSize:'.875rem',color:'var(--text-secondary)'}}>{r.label}</span>
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={()=>toast(`${r.label} report exported!`)}>⬇ Export</button>
                    </div>
                  ))}
                </div>
                <div className="card">
                  <div className="card-title">Department Budget vs Payroll</div>
                  {departments.slice(0,6).map(d=>{
                    const pay = employees.filter(e=>e.department===d.name).reduce((s,e)=>s+Number(e.salary||0),0);
                    const util = d.budget ? Math.round(pay*12/d.budget*100) : 0;
                    return (
                      <div key={d.name} style={{marginBottom:'.65rem'}}>
                        <div style={{display:'flex',justifyContent:'space-between',marginBottom:'.2rem'}}>
                          <span style={{fontSize:'.8rem'}}>{d.name}</span>
                          <span style={{fontSize:'.8rem',fontWeight:600,color:util>90?'var(--stat-dn)':'var(--stat-up)'}}>{util}%</span>
                        </div>
                        <div className="progress"><div className="progress-fill" style={{width:`${Math.min(util,100)}%`,background:util>90?'var(--accent3)':undefined}}/></div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ===== ANALYTICS ===== */}
          {page==='analytics' && (
            <div className="page active">
              <div className="page-header">
                <div className="page-title">Analytics</div>
                <div className="page-subtitle">Deep-dive workforce insights</div>
              </div>
              <div className="stats-grid" style={{gridTemplateColumns:'repeat(3,1fr)'}}>
                {[
                  {label:'Avg Performance Score',value:stats.avgPerformance||'—',change:'Across all reviews'},
                  {label:'Leave Approval Rate',value:leaves.length?Math.round(leaves.filter(l=>l.status==='Approved').length/leaves.length*100)+'%':'—',change:'Of all requests'},
                  {label:'Asset Utilisation',value:assets.length?Math.round(assets.filter(a=>a.status==='Assigned').length/assets.length*100)+'%':'—',change:'Assets in use'},
                ].map((s,i)=>(
                  <div key={i} className="stat-card">
                    <div className="stat-label">{s.label}</div>
                    <div className="stat-value">{s.value}</div>
                    <div className="stat-change">{s.change}</div>
                  </div>
                ))}
              </div>
              <div className="grid-2" style={{marginTop:'1.25rem'}}>
                <div className="card">
                  <div className="card-title">Band Distribution</div>
                  {['L1','L2','L3','L4','L5','L6','L7'].map(b=>{
                    const cnt = employees.filter(e=>e.band===b).length;
                    const pct = employees.length ? Math.round(cnt/employees.length*100) : 0;
                    return cnt>0 ? (
                      <div key={b} style={{marginBottom:'.65rem'}}>
                        <div style={{display:'flex',justifyContent:'space-between',marginBottom:'.2rem'}}>
                          <span style={{fontSize:'.82rem'}}>{b}</span>
                          <span style={{fontSize:'.82rem',fontWeight:600}}>{cnt} ({pct}%)</span>
                        </div>
                        <div className="progress"><div className="progress-fill" style={{width:`${pct}%`}}/></div>
                      </div>
                    ) : null;
                  })}
                </div>
                <div className="card">
                  <div className="card-title">Employees by Department</div>
                  {departments.map(d=>{
                    const cnt = employees.filter(e=>e.department===d.name).length;
                    const pct = employees.length ? Math.round(cnt/employees.length*100) : 0;
                    return cnt>0 ? (
                      <div key={d.name} style={{marginBottom:'.65rem'}}>
                        <div style={{display:'flex',justifyContent:'space-between',marginBottom:'.2rem'}}>
                          <span style={{fontSize:'.78rem'}}>{d.name}</span>
                          <span style={{fontSize:'.78rem',fontWeight:600}}>{cnt}</span>
                        </div>
                        <div className="progress"><div className="progress-fill" style={{width:`${pct}%`}}/></div>
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ===== MODALS ===== */}

      {/* Employee Modal */}
      {modal==='employee' && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{editTarget?'Edit Employee':'Add New Employee'}</div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">First Name *</label>
                <input className="form-input" value={form.first_name||''} onChange={e=>setForm(f=>({...f,first_name:e.target.value}))} placeholder="First name"/></div>
              <div className="form-group"><label className="form-label">Last Name *</label>
                <input className="form-input" value={form.last_name||''} onChange={e=>setForm(f=>({...f,last_name:e.target.value}))} placeholder="Last name"/></div>
            </div>
            <div className="form-group"><label className="form-label">Email *</label>
              <input className="form-input" type="email" value={form.email||''} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="email@company.com"/></div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Job Title</label>
                <input className="form-input" value={form.job_title||''} onChange={e=>setForm(f=>({...f,job_title:e.target.value}))} placeholder="e.g. Software Engineer"/></div>
              <div className="form-group"><label className="form-label">Department</label>
                <select className="form-select" value={form.department||''} onChange={e=>setForm(f=>({...f,department:e.target.value}))}>
                  <option value="">Select…</option>
                  {['Engineering','Human Resources','Finance','Marketing','Operations','Research & Development','Sales','IT Support','Legal & Compliance','Customer Success'].map(d=><option key={d}>{d}</option>)}
                </select></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Band</label>
                <select className="form-select" value={form.band||'L1'} onChange={e=>setForm(f=>({...f,band:e.target.value}))}>
                  {['L1','L2','L3','L4','L5','L6','L7'].map(b=><option key={b}>{b}</option>)}
                </select></div>
              <div className="form-group"><label className="form-label">Status</label>
                <select className="form-select" value={form.status||'Active'} onChange={e=>setForm(f=>({...f,status:e.target.value}))}>
                  {['Active','On Leave','Inactive'].map(s=><option key={s}>{s}</option>)}
                </select></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Location</label>
                <input className="form-input" value={form.location||''} onChange={e=>setForm(f=>({...f,location:e.target.value}))} placeholder="City"/></div>
              <div className="form-group"><label className="form-label">Salary (₹)</label>
                <input className="form-input" type="number" value={form.salary||''} onChange={e=>setForm(f=>({...f,salary:e.target.value}))} placeholder="0"/></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Gender</label>
                <select className="form-select" value={form.gender||''} onChange={e=>setForm(f=>({...f,gender:e.target.value}))}>
                  <option value="">Select…</option><option>Male</option><option>Female</option><option>Other</option>
                </select></div>
              <div className="form-group"><label className="form-label">Hire Date</label>
                <input className="form-input" type="date" value={form.hire_date?.slice?.(0,10)||''} onChange={e=>setForm(f=>({...f,hire_date:e.target.value}))}/></div>
            </div>
            <div style={{display:'flex',gap:'.75rem',justifyContent:'flex-end'}}>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={saveEmployee}>{editTarget?'Save Changes':'Add Employee'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Modal */}
      {modal==='leave' && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Apply for Leave</div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <div className="form-group"><label className="form-label">Employee Name *</label>
              <select className="form-select" value={form.employee_name||''} onChange={e=>setForm(f=>({...f,employee_name:e.target.value}))}>
                <option value="">Select employee…</option>
                {employees.map(e=><option key={e.id}>{e.first_name} {e.last_name}</option>)}
              </select></div>
            <div className="form-group"><label className="form-label">Leave Type</label>
              <select className="form-select" value={form.leave_type||'Casual'} onChange={e=>setForm(f=>({...f,leave_type:e.target.value}))}>
                {['Casual','Medical','Annual','Maternity','Paternity','Unpaid'].map(t=><option key={t}>{t}</option>)}
              </select></div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">From Date *</label>
                <input className="form-input" type="date" value={form.from_date||''} onChange={e=>setForm(f=>({...f,from_date:e.target.value}))}/></div>
              <div className="form-group"><label className="form-label">To Date *</label>
                <input className="form-input" type="date" value={form.to_date||''} onChange={e=>setForm(f=>({...f,to_date:e.target.value}))}/></div>
            </div>
            <div className="form-group"><label className="form-label">Reason</label>
              <textarea className="form-textarea" value={form.reason||''} onChange={e=>setForm(f=>({...f,reason:e.target.value}))} placeholder="Reason for leave…"/></div>
            <div style={{display:'flex',gap:'.75rem',justifyContent:'flex-end'}}>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={saveLeave}>Submit Request</button>
            </div>
          </div>
        </div>
      )}

      {/* Asset Modal */}
      {modal==='asset' && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{editTarget?'Edit Asset':'Add Asset'}</div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <div className="form-group"><label className="form-label">Asset Name *</label>
              <input className="form-input" value={form.name||''} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Dell Latitude 5520"/></div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Type</label>
                <select className="form-select" value={form.type||'Laptop'} onChange={e=>setForm(f=>({...f,type:e.target.value}))}>
                  {['Laptop','Desktop','Mobile','Tablet','Furniture','Equipment','Vehicle','Peripheral','Monitor','Printer','Other'].map(t=><option key={t}>{t}</option>)}
                </select></div>
              <div className="form-group"><label className="form-label">Serial Number</label>
                <input className="form-input" value={form.serial_number||''} onChange={e=>setForm(f=>({...f,serial_number:e.target.value}))} placeholder="SN-XXXXXXXX"/></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to||''} onChange={e=>setForm(f=>({...f,assigned_to:e.target.value}))} placeholder="Employee name"/></div>
              <div className="form-group"><label className="form-label">Condition</label>
                <select className="form-select" value={form.condition||'Good'} onChange={e=>setForm(f=>({...f,condition:e.target.value}))}>
                  {['New','Excellent','Good','Fair','Poor'].map(c=><option key={c}>{c}</option>)}
                </select></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Purchase Cost (₹)</label>
                <input className="form-input" type="number" value={form.purchase_cost||''} onChange={e=>setForm(f=>({...f,purchase_cost:e.target.value}))}/></div>
              <div className="form-group"><label className="form-label">Warranty Expiry</label>
                <input className="form-input" type="date" value={form.warranty_expiry?.slice?.(0,10)||''} onChange={e=>setForm(f=>({...f,warranty_expiry:e.target.value}))}/></div>
            </div>
            <div style={{display:'flex',gap:'.75rem',justifyContent:'flex-end'}}>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={saveAsset}>{editTarget?'Save Changes':'Add Asset'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {modal==='review' && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{editTarget?'Edit Review':'Add Performance Review'}</div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <div className="form-group"><label className="form-label">Employee</label>
              <select className="form-select" value={form.employee_name||''} onChange={e=>setForm(f=>({...f,employee_name:e.target.value}))}>
                <option value="">Select…</option>
                {employees.map(e=><option key={e.id}>{e.first_name} {e.last_name}</option>)}
              </select></div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Period</label>
                <input className="form-input" value={form.period||''} onChange={e=>setForm(f=>({...f,period:e.target.value}))} placeholder="e.g. 2024-Annual"/></div>
              <div className="form-group"><label className="form-label">Department</label>
                <input className="form-input" value={form.department||''} onChange={e=>setForm(f=>({...f,department:e.target.value}))} placeholder="e.g. Engineering"/></div>
            </div>
            <div className="grid-2">
              {[['Technical','technical'],['Communication','communication'],['Teamwork','teamwork'],['Leadership','leadership']].map(([label,key])=>(
                <div key={key} className="form-group"><label className="form-label">{label} (1-10)</label>
                  <input className="form-input" type="number" min="1" max="10" value={form[key]||''} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))}/></div>
              ))}
            </div>
            <div className="form-group"><label className="form-label">Rating</label>
              <select className="form-select" value={form.rating||'Meets Expectations'} onChange={e=>setForm(f=>({...f,rating:e.target.value}))}>
                {['Outstanding','Exceeds Expectations','Meets Expectations','Needs Improvement'].map(r=><option key={r}>{r}</option>)}
              </select></div>
            <div style={{display:'flex',gap:'.75rem',justifyContent:'flex-end'}}>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={saveReview}>{editTarget?'Save Changes':'Save Review'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Training Modal */}
      {modal==='training' && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{editTarget?'Edit Training':'New Training Program'}</div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <div className="form-group"><label className="form-label">Training Name *</label>
              <input className="form-input" value={form.name||''} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. AWS Cloud Practitioner"/></div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Type</label>
                <select className="form-select" value={form.type||'Technical'} onChange={e=>setForm(f=>({...f,type:e.target.value}))}>
                  {['Technical','Soft Skills','Compliance','Leadership','Safety'].map(t=><option key={t}>{t}</option>)}
                </select></div>
              <div className="form-group"><label className="form-label">Mode</label>
                <select className="form-select" value={form.mode||'Online'} onChange={e=>setForm(f=>({...f,mode:e.target.value}))}>
                  {['Online','Offline','Hybrid'].map(m=><option key={m}>{m}</option>)}
                </select></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Duration (hours)</label>
                <input className="form-input" type="number" value={form.duration||''} onChange={e=>setForm(f=>({...f,duration:e.target.value}))} placeholder="24"/></div>
              <div className="form-group"><label className="form-label">Cost per Person (₹)</label>
                <input className="form-input" type="number" value={form.cost||''} onChange={e=>setForm(f=>({...f,cost:e.target.value}))} placeholder="10000"/></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Enrolled</label>
                <input className="form-input" type="number" value={form.enrolled||''} onChange={e=>setForm(f=>({...f,enrolled:e.target.value}))}/></div>
              <div className="form-group"><label className="form-label">Department</label>
                <input className="form-input" value={form.department||''} onChange={e=>setForm(f=>({...f,department:e.target.value}))} placeholder="e.g. Engineering"/></div>
            </div>
            <div style={{display:'flex',gap:'.75rem',justifyContent:'flex-end'}}>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={saveTraining}>{editTarget?'Save Changes':'Create Program'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Donation Modal */}
      {modal==='donation' && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Record New Donation</div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <div className="form-group"><label className="form-label">Donor Name *</label>
              <input className="form-input" value={form.donor||''} onChange={e=>setForm(f=>({...f,donor:e.target.value}))} placeholder="Name or company"/></div>
            <div className="form-group"><label className="form-label">Amount (₹) *</label>
              <input className="form-input" type="number" value={form.amount||''} onChange={e=>setForm(f=>({...f,amount:e.target.value}))}/></div>
            <div className="form-group"><label className="form-label">Campaign</label>
              <select className="form-select" value={form.campaign||''} onChange={e=>setForm(f=>({...f,campaign:e.target.value}))}>
                <option value="">No Campaign</option>
                {campaigns.map(c=><option key={c.id}>{c.name}</option>)}
              </select></div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Method</label>
                <select className="form-select" value={form.method||'UPI'} onChange={e=>setForm(f=>({...f,method:e.target.value}))}>
                  {['UPI','Net Banking','NEFT','Credit Card','Cheque','Cash'].map(m=><option key={m}>{m}</option>)}
                </select></div>
              <div className="form-group"><label className="form-label">Date</label>
                <input className="form-input" type="date" value={form.donation_date||new Date().toISOString().slice(0,10)} onChange={e=>setForm(f=>({...f,donation_date:e.target.value}))}/></div>
            </div>
            <div style={{display:'flex',gap:'.75rem',justifyContent:'flex-end'}}>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={saveDonation}>💝 Record Donation</button>
            </div>
          </div>
        </div>
      )}

      {/* Campaign Modal */}
      {modal==='campaign' && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Create Campaign</div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <div className="form-group"><label className="form-label">Campaign Name *</label>
              <input className="form-input" value={form.name||''} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Education Fund"/></div>
            <div className="form-group"><label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description||''} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Goal Amount (₹)</label>
                <input className="form-input" type="number" value={form.goal||''} onChange={e=>setForm(f=>({...f,goal:e.target.value}))}/></div>
              <div className="form-group"><label className="form-label">Icon</label>
                <input className="form-input" value={form.icon||'🌟'} onChange={e=>setForm(f=>({...f,icon:e.target.value}))} placeholder="🌟"/></div>
            </div>
            <div className="form-group"><label className="form-label">End Date</label>
              <input className="form-input" type="date" value={form.end_date||''} onChange={e=>setForm(f=>({...f,end_date:e.target.value}))}/></div>
            <div style={{display:'flex',gap:'.75rem',justifyContent:'flex-end'}}>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={saveCampaign}>🎯 Launch Campaign</button>
            </div>
          </div>
        </div>
      )}

      {/* Notifications */}
      {notifOpen && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&setNotifOpen(false)}>
          <div className="modal" style={{maxWidth:400}}>
            <div className="modal-header">
              <div className="modal-title">🔔 Notifications</div>
              <button className="modal-close" onClick={()=>setNotifOpen(false)}>✕</button>
            </div>
            {leaves.filter(l=>l.status==='Pending').map(l=>(
              <div key={l.id} style={{padding:'.75rem 0',borderBottom:'1px solid var(--border)'}}>
                <div style={{fontSize:'.875rem',color:'var(--text-primary)',marginBottom:'.2rem'}}>
                  📅 Leave request from <strong>{l.employee_name}</strong>
                </div>
                <div style={{fontSize:'.78rem',color:'var(--text-muted)'}}>{l.leave_type} · {l.days} day(s) · {l.from_date?.slice?.(0,10)}</div>
                <div style={{display:'flex',gap:'.35rem',marginTop:'.5rem'}}>
                  <button className="btn btn-primary btn-sm" onClick={()=>{updateLeave(l.id,'Approved');setNotifOpen(false);}}>Approve</button>
                  <button className="btn btn-danger btn-sm" onClick={()=>{updateLeave(l.id,'Rejected');setNotifOpen(false);}}>Reject</button>
                </div>
              </div>
            ))}
            {leaves.filter(l=>l.status==='Pending').length===0&&<div style={{color:'var(--text-muted)',fontSize:'.875rem',padding:'1rem 0',textAlign:'center'}}>No pending notifications</div>}
          </div>
        </div>
      )}

      {/* Profile */}
      {profileOpen && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&setProfileOpen(false)}>
          <div className="modal" style={{maxWidth:380}}>
            <div className="modal-header">
              <div className="modal-title">My Profile</div>
              <button className="modal-close" onClick={()=>setProfileOpen(false)}>✕</button>
            </div>
            <div style={{textAlign:'center',marginBottom:'1.5rem'}}>
              <div className="avatar avatar-lg" style={{margin:'0 auto .75rem',background:'var(--accent)',color:'#fff',fontSize:'1.2rem'}}>
                {user?.name?.split(' ').map(w=>w[0]).join('').slice(0,2)}
              </div>
              <div style={{fontFamily:'Syne,sans-serif',fontWeight:700,fontSize:'1.1rem'}}>{user?.name}</div>
              <div style={{fontSize:'.85rem',color:'var(--text-muted)'}}>{user?.role?.toUpperCase()} · DATA VAULT</div>
              <div style={{fontSize:'.8rem',color:'var(--accent)',marginTop:'.25rem'}}>{user?.email}</div>
            </div>
            <button className="btn btn-ghost" style={{width:'100%',justifyContent:'center'}} onClick={()=>setProfileOpen(false)}>Close</button>
          </div>
        </div>
      )}

      {/* Audit Log */}
      {auditOpen && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&setAuditOpen(false)}>
          <div className="modal" style={{maxWidth:620}}>
            <div className="modal-header">
              <div className="modal-title">🔍 Audit Log</div>
              <button className="modal-close" onClick={()=>setAuditOpen(false)}>✕</button>
            </div>
            {auditLogs.map(l=>(
              <div key={l.id} style={{padding:'.65rem 0',borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                <div>
                  <span className={`badge badge-${l.action==='CREATE'?'green':l.action==='DELETE'?'red':'blue'}`} style={{marginRight:'.5rem'}}>{l.action}</span>
                  <span style={{fontSize:'.82rem',color:'var(--text-secondary)'}}>{l.description}</span>
                </div>
                <div style={{fontSize:'.72rem',color:'var(--text-muted)',whiteSpace:'nowrap',marginLeft:'1rem'}}>{new Date(l.created_at).toLocaleString('en-IN')}</div>
              </div>
            ))}
            {auditLogs.length===0&&<div style={{color:'var(--text-muted)',textAlign:'center',padding:'1rem'}}>No audit logs yet</div>}
          </div>
        </div>
      )}

      {/* Settings */}
      {settingsOpen && (
        <div className="modal-backdrop open" onClick={e=>e.target.classList.contains('modal-backdrop')&&setSettingsOpen(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">⚙️ Settings</div>
              <button className="modal-close" onClick={()=>setSettingsOpen(false)}>✕</button>
            </div>
            <div className="form-group"><label className="form-label">Company Name</label>
              <input className="form-input" defaultValue="Nexus Corp India Ltd."/></div>
            <div className="form-group"><label className="form-label">Theme</label>
              <div style={{display:'flex',gap:'.5rem',flexWrap:'wrap',marginTop:'.25rem'}}>
                {THEMES.map(t=>(
                  <button key={t} onClick={()=>switchTheme(t)}
                    style={{padding:'.35rem .75rem',borderRadius:'8px',border:`1px solid ${theme===t?'var(--accent)':'var(--border)'}`,background:theme===t?'var(--accent-glow)':'transparent',color:'var(--text-secondary)',cursor:'pointer',fontSize:'.78rem',fontFamily:'DM Sans,sans-serif'}}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div style={{display:'flex',gap:'.75rem',justifyContent:'flex-end'}}>
              <button className="btn btn-ghost" onClick={()=>setSettingsOpen(false)}>Close</button>
              <button className="btn btn-primary" onClick={()=>{toast('Settings saved!');setSettingsOpen(false);}}>Save</button>
            </div>
          </div>
        </div>
      )}

      <Toast toasts={toasts}/>
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,300&display=swap');
:root{--pink-50:#fff0f6;--pink-500:#eb2f96;--rose-500:#f43f5e;}
[data-theme="aurora"]{--bg-base:#0b0f1a;--bg-surface:#10182a;--bg-card:#141f36;--bg-card2:#182544;--bg-glass:rgba(20,30,60,0.6);--bg-input:rgba(255,255,255,0.05);--border:rgba(120,200,255,0.12);--border-strong:rgba(120,200,255,0.25);--text-primary:#e6f7ff;--text-secondary:#9ecbff;--text-muted:#6b9ac4;--accent:#38bdf8;--accent2:#818cf8;--accent3:#22c55e;--accent-glow:rgba(56,189,248,0.15);--accent-glow2:rgba(129,140,248,0.15);--nav-bg:rgba(11,15,26,0.85);--shadow-card:0 4px 32px rgba(56,189,248,0.08);--gradient-hero:radial-gradient(circle at 20% 30%,rgba(56,189,248,0.25),transparent 60%),radial-gradient(circle at 80% 70%,rgba(129,140,248,0.25),transparent 60%);--stat-up:#4ade80;--stat-dn:#f87171;}
[data-theme="dark"]{--bg-base:#0d0a0f;--bg-surface:#130e18;--bg-card:#1a1222;--bg-card2:#201629;--bg-glass:rgba(26,18,34,0.7);--bg-input:rgba(255,255,255,0.06);--border:rgba(255,133,194,0.12);--border-strong:rgba(255,133,194,0.22);--text-primary:#f5e8f0;--text-secondary:#c9a8c0;--text-muted:#8a6880;--accent:#f759ab;--accent2:#d946ef;--accent3:#e11d48;--accent-glow:rgba(247,89,171,0.18);--accent-glow2:rgba(217,70,239,0.15);--nav-bg:rgba(13,10,15,0.92);--shadow-card:0 4px 32px rgba(247,89,171,0.08);--gradient-hero:radial-gradient(ellipse 80% 60% at 60% -10%,rgba(217,70,239,0.22) 0%,transparent 60%),radial-gradient(ellipse 50% 40% at 10% 80%,rgba(247,89,171,0.14) 0%,transparent 55%);--stat-up:#4ade80;--stat-dn:#f87171;}
[data-theme="light"]{--bg-base:#fdf8fb;--bg-surface:#f7eef5;--bg-card:#ffffff;--bg-card2:#fef0f8;--bg-glass:rgba(255,255,255,0.82);--bg-input:rgba(0,0,0,0.04);--border:rgba(196,29,127,0.12);--border-strong:rgba(196,29,127,0.22);--text-primary:#1a0a14;--text-secondary:#6b2a52;--text-muted:#b06090;--accent:#c41d7f;--accent2:#9e1068;--accent3:#e11d48;--accent-glow:rgba(196,29,127,0.1);--accent-glow2:rgba(158,16,104,0.08);--nav-bg:rgba(253,248,251,0.92);--shadow-card:0 4px 32px rgba(196,29,127,0.07);--gradient-hero:radial-gradient(ellipse 70% 50% at 60% -5%,rgba(247,89,171,0.14) 0%,transparent 60%);--stat-up:#16a34a;--stat-dn:#dc2626;}
[data-theme="corporate"]{--bg-base:#0f172a;--bg-surface:#131c30;--bg-card:#1e293b;--bg-card2:#243044;--bg-input:rgba(255,255,255,0.05);--border:rgba(99,102,241,0.15);--border-strong:rgba(99,102,241,0.3);--text-primary:#e2e8f0;--text-secondary:#94a3b8;--text-muted:#64748b;--accent:#6366f1;--accent2:#4f46e5;--accent3:#22c55e;--accent-glow:rgba(99,102,241,0.15);--accent-glow2:rgba(79,70,229,0.15);--nav-bg:rgba(15,23,42,0.9);--shadow-card:0 4px 32px rgba(99,102,241,0.08);--gradient-hero:radial-gradient(circle at 30% 20%,rgba(99,102,241,0.2),transparent 60%);--stat-up:#4ade80;--stat-dn:#f87171;}
[data-theme="neon"]{--bg-base:#050505;--bg-surface:#080808;--bg-card:#0f0f0f;--bg-card2:#141414;--bg-input:rgba(0,255,204,0.05);--border:rgba(0,255,204,0.15);--border-strong:rgba(0,255,204,0.3);--text-primary:#eaffff;--text-secondary:#80ffee;--text-muted:#40998a;--accent:#00ffcc;--accent2:#ff00ff;--accent3:#00ff44;--accent-glow:rgba(0,255,204,0.12);--accent-glow2:rgba(255,0,255,0.12);--nav-bg:rgba(5,5,5,0.95);--shadow-card:0 4px 32px rgba(0,255,204,0.1);--gradient-hero:radial-gradient(circle at 50% 50%,rgba(0,255,204,0.08),transparent 70%);--stat-up:#00ff44;--stat-dn:#ff4444;}
[data-theme="mono"]{--bg-base:#111;--bg-surface:#161616;--bg-card:#1a1a1a;--bg-card2:#1f1f1f;--bg-input:rgba(255,255,255,0.05);--border:rgba(255,255,255,0.1);--border-strong:rgba(255,255,255,0.2);--text-primary:#eee;--text-secondary:#aaa;--text-muted:#666;--accent:#888;--accent2:#666;--accent3:#aaa;--accent-glow:rgba(136,136,136,0.1);--accent-glow2:rgba(102,102,102,0.1);--nav-bg:rgba(17,17,17,0.95);--shadow-card:0 4px 32px rgba(0,0,0,0.3);--gradient-hero:none;--stat-up:#88dd88;--stat-dn:#dd8888;}
*{margin:0;padding:0;box-sizing:border-box;}html{scroll-behavior:smooth;}body{font-family:'DM Sans',sans-serif;}
h1,h2,h3,h4,h5{font-family:'Syne',sans-serif;}
nav{position:fixed;top:0;left:0;right:0;z-index:1000;background:var(--nav-bg);backdrop-filter:blur(20px);border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;padding:0 2rem;height:64px;}
.nav-logo{font-family:'Syne',sans-serif;font-weight:800;font-size:1.2rem;letter-spacing:-.02em;color:var(--text-primary);display:flex;align-items:center;gap:.5rem;}
.nav-logo span{color:var(--accent);}
.nav-links{display:flex;align-items:center;gap:1.5rem;}
.nav-link{font-size:.85rem;font-weight:500;color:var(--text-secondary);cursor:pointer;padding:.4rem .75rem;border-radius:8px;transition:all .2s;border:none;background:none;font-family:'DM Sans',sans-serif;}
.nav-link:hover,.nav-link.active{color:var(--accent);background:var(--accent-glow);}
.nav-right{display:flex;align-items:center;gap:1rem;}
.theme-btn{width:36px;height:36px;border-radius:50%;border:1px solid var(--border-strong);background:var(--bg-card);color:var(--text-secondary);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:1rem;transition:all .25s;}
.theme-btn:hover{color:var(--accent);border-color:var(--accent);}
.btn{display:inline-flex;align-items:center;gap:.4rem;padding:.5rem 1.1rem;border-radius:10px;font-size:.85rem;font-weight:500;font-family:'DM Sans',sans-serif;cursor:pointer;transition:all .22s;border:none;}
.btn-primary{background:var(--accent);color:#fff;}
.btn-primary:hover{filter:brightness(1.1);transform:translateY(-1px);}
.btn-ghost{background:transparent;border:1px solid var(--border-strong);color:var(--text-secondary);}
.btn-ghost:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-glow);}
.btn-sm{padding:.35rem .8rem;font-size:.78rem;}
.btn-danger{background:var(--accent3);color:#fff;}
.btn-danger:hover{filter:brightness(1.1);}
.layout{display:flex;padding-top:64px;min-height:100vh;position:relative;z-index:1;}
.sidebar{width:240px;min-width:240px;padding:1.5rem 1rem;border-right:1px solid var(--border);position:fixed;top:64px;bottom:0;overflow-y:auto;background:var(--bg-surface);}
.sidebar-item{display:flex;align-items:center;gap:.65rem;padding:.55rem .75rem;border-radius:10px;cursor:pointer;color:var(--text-secondary);font-size:.875rem;font-weight:400;transition:all .18s;border:none;background:none;width:100%;text-align:left;font-family:'DM Sans',sans-serif;}
.sidebar-item:hover{background:var(--accent-glow);color:var(--accent);}
.sidebar-item.active{background:var(--accent-glow);color:var(--accent);font-weight:500;}
.icon{font-size:1rem;width:20px;text-align:center;}
.sidebar-badge{margin-left:auto;background:var(--accent);color:#fff;font-size:.65rem;font-weight:700;padding:.1rem .4rem;border-radius:99px;}
.main{margin-left:240px;flex:1;padding:2rem;}
.page{animation:fadeIn .3s ease;}
@keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
.page-header{margin-bottom:2rem;}
.page-title{font-size:1.8rem;font-weight:800;letter-spacing:-.03em;margin-bottom:.25rem;}
.page-subtitle{font-size:.9rem;color:var(--text-muted);}
.page-actions{display:flex;gap:.75rem;align-items:center;margin-top:1rem;flex-wrap:wrap;}
.stats-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1rem;margin-bottom:2rem;}
.stat-card{background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:1.25rem 1.5rem;box-shadow:var(--shadow-card);transition:border-color .2s,transform .2s;position:relative;overflow:hidden;}
.stat-card::before{content:'';position:absolute;top:0;right:0;width:100px;height:100px;border-radius:50%;background:var(--accent-glow);transform:translate(30%,-30%);pointer-events:none;}
.stat-card:hover{border-color:var(--border-strong);transform:translateY(-2px);}
.stat-label{font-size:.75rem;font-weight:500;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:.5rem;}
.stat-value{font-family:'Syne',sans-serif;font-size:1.8rem;font-weight:800;color:var(--text-primary);}
.stat-change{font-size:.75rem;margin-top:.3rem;color:var(--text-muted);}
.stat-icon{position:absolute;top:1.25rem;right:1.5rem;font-size:1.4rem;opacity:.5;}
.card{background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:1.5rem;box-shadow:var(--shadow-card);}
.card-title{font-family:'Syne',sans-serif;font-size:1rem;font-weight:700;margin-bottom:1rem;color:var(--text-primary);}
.grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:1.25rem;}
.grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:1.25rem;}
.table-wrap{overflow-x:auto;border-radius:12px;border:1px solid var(--border);}
table{width:100%;border-collapse:collapse;font-size:.85rem;}
thead th{background:var(--bg-card2);padding:.85rem 1rem;text-align:left;font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--text-muted);white-space:nowrap;border-bottom:1px solid var(--border);}
tbody td{padding:.85rem 1rem;border-bottom:1px solid var(--border);color:var(--text-secondary);vertical-align:middle;}
tbody tr:last-child td{border-bottom:none;}
tbody tr{transition:background .15s;}
tbody tr:hover{background:var(--accent-glow);}
.badge{display:inline-flex;align-items:center;gap:.3rem;padding:.22rem .6rem;border-radius:99px;font-size:.72rem;font-weight:600;letter-spacing:.02em;}
.badge-green{background:rgba(74,222,128,.12);color:#4ade80;}
.badge-pink{background:rgba(247,89,171,.15);color:var(--accent);}
.badge-blue{background:rgba(96,165,250,.13);color:#60a5fa;}
.badge-amber{background:rgba(251,191,36,.13);color:#fbbf24;}
.badge-red{background:rgba(248,113,113,.13);color:#f87171;}
.badge-purple{background:rgba(167,139,250,.13);color:#a78bfa;}
.badge-muted{background:var(--bg-input);color:var(--text-muted);}
[data-theme="light"] .badge-green{background:rgba(22,163,74,.1);color:#15803d;}
[data-theme="light"] .badge-red{background:rgba(185,28,28,.1);color:#b91c1c;}
.avatar{width:36px;height:36px;border-radius:50%;background:var(--accent-glow);border:1.5px solid var(--border-strong);display:inline-flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:700;color:var(--accent);flex-shrink:0;}
.avatar-lg{width:52px;height:52px;font-size:1rem;}
.form-group{margin-bottom:1.25rem;}
.form-label{display:block;font-size:.8rem;font-weight:500;color:var(--text-secondary);margin-bottom:.4rem;}
.form-input,.form-select,.form-textarea{width:100%;padding:.65rem .9rem;border-radius:10px;background:var(--bg-input);border:1px solid var(--border);color:var(--text-primary);font-family:'DM Sans',sans-serif;font-size:.875rem;transition:border-color .2s,box-shadow .2s;outline:none;}
.form-input:focus,.form-select:focus,.form-textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-glow);}
.form-textarea{resize:vertical;min-height:90px;}
.form-select{cursor:pointer;}
.modal-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.6);backdrop-filter:blur(4px);z-index:2000;display:flex;align-items:center;justify-content:center;}
.modal{background:var(--bg-card);border:1px solid var(--border-strong);border-radius:20px;padding:2rem;width:90%;max-width:540px;max-height:85vh;overflow-y:auto;}
.modal-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem;}
.modal-title{font-family:'Syne',sans-serif;font-size:1.15rem;font-weight:700;}
.modal-close{width:30px;height:30px;border-radius:50%;border:1px solid var(--border);background:var(--bg-input);color:var(--text-muted);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:.9rem;transition:all .2s;}
.modal-close:hover{color:var(--accent3);border-color:var(--accent3);}
.search-bar{display:flex;align-items:center;gap:.5rem;background:var(--bg-input);border:1px solid var(--border);border-radius:10px;padding:.5rem .9rem;width:280px;}
.search-bar input{background:none;border:none;outline:none;color:var(--text-primary);font-family:'DM Sans',sans-serif;font-size:.875rem;flex:1;min-width:0;}
.search-bar input::placeholder{color:var(--text-muted);}
.tabs{display:flex;gap:.25rem;background:var(--bg-card2);border-radius:12px;padding:.3rem;margin-bottom:1.5rem;border:1px solid var(--border);}
.tab{padding:.45rem 1rem;border-radius:8px;font-size:.825rem;font-weight:500;cursor:pointer;color:var(--text-muted);transition:all .2s;border:none;background:none;font-family:'DM Sans',sans-serif;}
.tab.active{background:var(--accent);color:#fff;}
.tab:hover:not(.active){color:var(--text-secondary);background:var(--accent-glow);}
.progress{height:6px;background:var(--bg-input);border-radius:99px;overflow:hidden;}
.progress-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,var(--accent),var(--accent2));transition:width .5s ease;}
.login-card{background:var(--bg-card);border:1px solid var(--border-strong);border-radius:24px;padding:2.5rem;width:420px;max-width:95vw;box-shadow:0 20px 80px rgba(0,0,0,.3);}
.login-logo{text-align:center;margin-bottom:2rem;}
.login-logo h1{font-family:'Syne',sans-serif;font-size:1.5rem;font-weight:800;letter-spacing:-.03em;}
.login-logo h1 span{color:var(--accent);}
.login-logo p{font-size:.8rem;color:var(--text-muted);margin-top:.3rem;}
.login-divider{text-align:center;color:var(--text-muted);font-size:.78rem;margin:1rem 0;position:relative;}
.login-divider::before,.login-divider::after{content:'';position:absolute;top:50%;width:40%;height:1px;background:var(--border);}
.login-divider::before{left:0;}.login-divider::after{right:0;}
.dashboard-hero{background:var(--bg-card);border:1px solid var(--border);border-radius:20px;padding:2rem 2rem 1.5rem;margin-bottom:2rem;position:relative;overflow:hidden;}
.dashboard-hero::before{content:'';position:absolute;top:-60px;right:-60px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,var(--accent-glow) 0%,transparent 70%);pointer-events:none;}
.hero-greeting{font-family:'Syne',sans-serif;font-size:1.6rem;font-weight:800;letter-spacing:-.03em;}
.hero-greeting em{color:var(--accent);font-style:normal;}
.hero-sub{font-size:.9rem;color:var(--text-muted);margin-top:.3rem;}
.hero-date{font-size:.8rem;color:var(--text-muted);margin-top:.5rem;}
@media(max-width:900px){.sidebar{transform:translateX(-100%);}.main{margin-left:0;}.grid-2{grid-template-columns:1fr;}}
`;
