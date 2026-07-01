import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { useTransactions } from './hooks/useTransactions';
import { useCategories } from './hooks/useCategories';
import {
  AreaChart, Area, PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  XAxis, YAxis, CartesianGrid, Legend, BarChart, Bar
} from 'recharts';
import {
  LayoutDashboard, ArrowUpCircle, ArrowDownCircle, Wallet,
  LogOut, Plus, Trash2, Tag, FileText, User, Loader2,
  AlertTriangle, Sun, Moon, Search, TrendingUp, TrendingDown,
  ChevronRight, Filter, CheckCircle2, AlertCircle, BarChart3,
  PieChart as PieChartIcon, DollarSign, Target, Layers
} from 'lucide-react';

// ─── Helpers ───────────────────────────────────────────────────────────────
const fmt = (v) => Number(v).toLocaleString('id-ID');
const fmtShort = (v) => {
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}M`;
  if (v >= 1_000_000)     return `${(v / 1_000_000).toFixed(1)}Jt`;
  if (v >= 1_000)         return `${(v / 1_000).toFixed(0)}Rb`;
  return String(v);
};
const getInitial = (name) => (name ? name.charAt(0).toUpperCase() : '?');
const COLORS_CHART = ['#7c6df0', '#34d399', '#f06090', '#fbbf24', '#60a5fa', '#a78bfa', '#fb923c'];

// ─── Custom Chart Tooltip ──────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'hsl(220 14% 11%)', border: '1px solid hsl(220 15% 22%)',
        borderRadius: '10px', padding: '12px 16px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
        fontFamily: 'Inter, sans-serif', fontSize: '13px'
      }}>
        <p style={{ color: 'hsl(220 10% 60%)', marginBottom: '8px', fontWeight: 600, fontSize: '12px' }}>{label}</p>
        {payload.map((p, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: p.color, marginBottom: '4px' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
            <span style={{ color: 'hsl(220 15% 85%)' }}>{p.name}:</span>
            <span style={{ fontWeight: 700 }}>Rp {fmt(p.value)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

// ─── Pie Tooltip ──────────────────────────────────────────────────────────
const PieTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const d = payload[0];
    return (
      <div style={{
        background: 'hsl(220 14% 11%)', border: '1px solid hsl(220 15% 22%)',
        borderRadius: '10px', padding: '12px 16px', fontFamily: 'Inter, sans-serif', fontSize: '13px'
      }}>
        <p style={{ fontWeight: 700, color: d.payload.fill, marginBottom: '4px' }}>{d.name}</p>
        <p style={{ color: 'hsl(220 15% 85%)' }}>Rp {fmt(d.value)}</p>
      </div>
    );
  }
  return null;
};

export default function App() {
  const { user, profile, loading: authLoading, signIn, signUp, signOut } = useAuth();
  const { transactions, loading: txLoading, addTransaction, deleteTransaction } = useTransactions();
  const { categories, loading: catLoading, addCategory, deleteCategory } = useCategories();

  // Theme
  const [darkMode, setDarkMode] = useState(true);
  useEffect(() => {
    if (darkMode) {
      document.body.classList.remove('light-mode');
    } else {
      document.body.classList.add('light-mode');
    }
  }, [darkMode]);

  // Tab
  const [activeTab, setActiveTab] = useState('dashboard');

  // Auth form
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authError, setAuthError] = useState('');

  // Transaction form
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);
  const [txDescription, setTxDescription] = useState('');
  const [txFormError, setTxFormError] = useState('');
  const [isSubmittingTx, setIsSubmittingTx] = useState(false);

  // Category form
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState('expense');
  const [catLimit, setCatLimit] = useState('');
  const [catFormError, setCatFormError] = useState('');
  const [isSubmittingCat, setIsSubmittingCat] = useState(false);

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // ── Financial Metrics ───────────────────────────────────────────────────
  const metrics = useMemo(() => {
    let income = 0, expenses = 0;
    transactions.forEach(tx => {
      const amount = Number(tx.amount);
      if (tx.categories?.type === 'income') income += amount;
      else if (tx.categories?.type === 'expense') expenses += amount;
    });
    return { income, expenses, balance: income - expenses };
  }, [transactions]);

  // ── Monthly Cashflow Chart Data ─────────────────────────────────────────
  const cashflowData = useMemo(() => {
    const map = {};
    const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    transactions.forEach(tx => {
      const d = new Date(tx.transaction_date);
      const key = `${months[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`;
      if (!map[key]) map[key] = { month: key, income: 0, expense: 0 };
      if (tx.categories?.type === 'income') map[key].income += Number(tx.amount);
      else if (tx.categories?.type === 'expense') map[key].expense += Number(tx.amount);
    });
    // Sort chronologically
    return Object.values(map).slice(-6);
  }, [transactions]);

  // ── Expense Breakdown by Category ──────────────────────────────────────
  const pieData = useMemo(() => {
    const map = {};
    transactions.forEach(tx => {
      if (tx.categories?.type === 'expense') {
        const name = tx.categories?.name || 'Lainnya';
        map[name] = (map[name] || 0) + Number(tx.amount);
      }
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  }, [transactions]);

  // ── Budget Limits ───────────────────────────────────────────────────────
  const categoryBudgets = useMemo(() => {
    const expenditureMap = {};
    transactions.forEach(tx => {
      const amount = Number(tx.amount);
      if (tx.categories?.type === 'expense' && tx.category_id) {
        expenditureMap[tx.category_id] = (expenditureMap[tx.category_id] || 0) + amount;
      }
    });
    return categories
      .filter(c => c.type === 'expense')
      .map(cat => {
        const spent = expenditureMap[cat.id] || 0;
        const limit = cat.budget_limit ? Number(cat.budget_limit) : null;
        const pct = limit && limit > 0 ? (spent / limit) * 100 : 0;
        const barClass = pct >= 100 ? 'red' : pct >= 80 ? 'amber' : 'green';
        return { ...cat, spent, limit, pct: limit ? Math.min(pct, 100) : 0, rawPct: pct, barClass };
      });
  }, [categories, transactions]);

  // ── Filtered transactions ───────────────────────────────────────────────
  const filteredTx = useMemo(() => {
    if (!searchQuery) return transactions;
    const q = searchQuery.toLowerCase();
    return transactions.filter(tx =>
      (tx.description || '').toLowerCase().includes(q) ||
      (tx.categories?.name || '').toLowerCase().includes(q)
    );
  }, [transactions, searchQuery]);

  // ── Auth Handlers ───────────────────────────────────────────────────────
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!email || !password) { setAuthError('Email dan password wajib diisi'); return; }
    if (isRegister) {
      const { error } = await signUp(email, password, fullName);
      if (error) setAuthError(error.message);
    } else {
      const { error } = await signIn(email, password);
      if (error) setAuthError(error.message);
    }
  };

  // ── Transaction Handler ─────────────────────────────────────────────────
  const handleTxSubmit = async (e) => {
    e.preventDefault();
    setTxFormError('');
    if (!txAmount || !txCategory) { setTxFormError('Jumlah dan kategori wajib diisi.'); return; }
    setIsSubmittingTx(true);
    const { error } = await addTransaction({ categoryId: txCategory, amount: txAmount, transactionDate: txDate, description: txDescription });
    setIsSubmittingTx(false);
    if (error) setTxFormError(error);
    else { setTxAmount(''); setTxDescription(''); }
  };

  // ── Category Handler ────────────────────────────────────────────────────
  const handleCatSubmit = async (e) => {
    e.preventDefault();
    setCatFormError('');
    if (!catName) { setCatFormError('Nama kategori wajib diisi.'); return; }
    setIsSubmittingCat(true);
    const { error } = await addCategory(catName, catType, catLimit ? parseFloat(catLimit) : null);
    setIsSubmittingCat(false);
    if (error) setCatFormError(error);
    else { setCatName(''); setCatLimit(''); }
  };

  // ── Loading Screen ──────────────────────────────────────────────────────
  if (authLoading) {
    return (
      <div className="loading-screen">
        <div style={{
          width: 52, height: 52, borderRadius: 14,
          background: 'linear-gradient(135deg, hsl(245 80% 65%), hsl(245 70% 55%))',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26,
          boxShadow: '0 0 25px hsl(245 80% 65% / 0.35)'
        }}>💰</div>
        <p style={{ color: 'hsl(220 10% 60%)', fontSize: 14, fontWeight: 500 }}>Menghubungkan ke vault...</p>
        <Loader2 size={20} className="spin" style={{ color: 'hsl(245 80% 65%)' }} />
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // AUTH VIEW
  // ══════════════════════════════════════════════════════════════════════════
  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-box animate-in">
          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <div style={{
              width: 60, height: 60, borderRadius: 18,
              background: 'linear-gradient(135deg, hsl(245 80% 65%), hsl(245 70% 55%))',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 28, marginBottom: 16,
              boxShadow: '0 0 30px hsl(245 80% 65% / 0.4)'
            }}>💰</div>
            <h2 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.04em', marginBottom: 6 }}>
              <span className="text-gradient-primary">FinBud</span>
              <span style={{ color: 'hsl(220 15% 94%)' }}>SaaS</span>
            </h2>
            <p style={{ color: 'hsl(220 10% 55%)', fontSize: 14 }}>
              {isRegister ? 'Buat akun baru untuk memulai' : 'Masuk ke dashboard keuangan Anda'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {authError && (
              <div className="error-box">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{authError}</span>
              </div>
            )}

            {isRegister && (
              <div className="input-group animate-in">
                <label className="input-label">Nama Lengkap</label>
                <div style={{ position: 'relative' }}>
                  <User size={15} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'hsl(220 10% 40%)' }} />
                  <input type="text" className="input-field" placeholder="Nama Anda" value={fullName}
                    onChange={e => setFullName(e.target.value)} style={{ paddingLeft: 38 }} />
                </div>
              </div>
            )}

            <div className="input-group">
              <label className="input-label">Email</label>
              <input type="email" className="input-field" placeholder="email@example.com"
                value={email} onChange={e => setEmail(e.target.value)} required />
            </div>

            <div className="input-group">
              <label className="input-label">Kata Sandi</label>
              <input type="password" className="input-field" placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)} required />
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: 8, width: '100%', padding: '13px' }}>
              {isRegister ? 'Buat Akun' : 'Masuk Sekarang'}
            </button>
          </form>

          <div style={{ marginTop: 24, textAlign: 'center', fontSize: 14, color: 'hsl(220 10% 55%)' }}>
            {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
            <button onClick={() => { setIsRegister(!isRegister); setAuthError(''); }}
              style={{ background: 'none', border: 'none', color: 'hsl(245 80% 65%)', fontWeight: 600, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>
              {isRegister ? 'Login di sini' : 'Daftar gratis'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SIDEBAR NAV
  // ══════════════════════════════════════════════════════════════════════════
  const navItems = [
    { id: 'dashboard',   label: 'Dashboard',    icon: LayoutDashboard },
    { id: 'transaksi',   label: 'Transaksi',    icon: FileText },
    { id: 'anggaran',    label: 'Anggaran',     icon: Target },
    { id: 'kategori',    label: 'Kategori',     icon: Tag },
  ];

  const savingsRate = metrics.income > 0
    ? Math.round(((metrics.income - metrics.expenses) / metrics.income) * 100)
    : 0;

  // ══════════════════════════════════════════════════════════════════════════
  // MAIN APP SHELL
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <>
      <div className="app-shell">
        {/* ── SIDEBAR ─────────────────────────────────────────────────── */}
        <aside className="sidebar">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">💰</div>
            <div className="sidebar-logo-text">
              <h2>FinBudSaaS</h2>
              <span>● LIVE</span>
            </div>
          </div>

          <nav className="sidebar-nav">
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', color: 'hsl(220 10% 35%)', padding: '8px 16px 4px', textTransform: 'uppercase' }}>Menu</p>
            {navItems.map(item => {
              const Icon = item.icon;
              return (
                <button key={item.id} className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}>
                  <Icon size={18} className="nav-icon" />
                  {item.label}
                  {activeTab === item.id && <ChevronRight size={14} style={{ marginLeft: 'auto' }} />}
                </button>
              );
            })}

            <div className="divider" style={{ margin: '12px 4px' }} />
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', color: 'hsl(220 10% 35%)', padding: '4px 16px', textTransform: 'uppercase' }}>Akun</p>
            <button className="nav-item" onClick={signOut}>
              <LogOut size={18} className="nav-icon" />
              Keluar
            </button>
          </nav>

          <div className="sidebar-footer">
            <div className="user-card">
              <div className="user-avatar">{getInitial(profile?.full_name || user.email)}</div>
              <div className="user-info">
                <div className="user-name">{profile?.full_name || 'User'}</div>
                <div className="user-email">{user.email}</div>
              </div>
            </div>
          </div>
        </aside>

        {/* ── MAIN AREA ────────────────────────────────────────────────── */}
        <div className="main-content">
          {/* Topbar */}
          <header className="topbar">
            <div className="topbar-title">
              <h1>
                {activeTab === 'dashboard' && 'Dashboard Keuangan'}
                {activeTab === 'transaksi' && 'Riwayat Transaksi'}
                {activeTab === 'anggaran' && 'Indikator Anggaran'}
                {activeTab === 'kategori' && 'Kelola Kategori'}
              </h1>
              <p>
                {activeTab === 'dashboard' && 'Ringkasan dan analitik keuangan Anda'}
                {activeTab === 'transaksi' && `${transactions.length} transaksi tercatat`}
                {activeTab === 'anggaran' && 'Pantau penggunaan anggaran bulanan'}
                {activeTab === 'kategori' && `${categories.length} kategori aktif`}
              </p>
            </div>
            <div className="topbar-actions">
              <button
                onClick={() => setActiveTab('transaksi')}
                className="btn btn-primary"
                style={{ fontSize: 13, padding: '9px 16px' }}
              >
                <Plus size={16} />
                Catat Transaksi
              </button>
              <button
                className="theme-toggle"
                onClick={() => setDarkMode(!darkMode)}
                title="Toggle Tema"
                style={{ display: 'flex', alignItems: 'center', justifyContent: darkMode ? 'flex-start' : 'flex-end', padding: '3px' }}
              >
                {darkMode
                  ? <Moon size={14} style={{ color: 'hsl(245 80% 75%)', pointerEvents: 'none' }} />
                  : <Sun size={14} style={{ color: 'hsl(245 70% 55%)', pointerEvents: 'none' }} />
                }
              </button>
            </div>
          </header>

          {/* ════════════════════════════════════════════════════════════ */}
          {/* TAB: DASHBOARD                                              */}
          {/* ════════════════════════════════════════════════════════════ */}
          {activeTab === 'dashboard' && (
            <main className="page-content">
              {/* Stat Cards */}
              <div className="stat-grid">
                {/* Balance */}
                <div className="stat-card primary animate-in-1">
                  <div className="stat-label">Total Saldo</div>
                  <div className="stat-icon primary"><Wallet size={20} /></div>
                  <div className="stat-value primary">Rp {fmtShort(metrics.balance)}</div>
                  <div className="stat-sub">Rp {fmt(metrics.balance)}</div>
                  <div className={`stat-badge ${metrics.balance >= 0 ? 'up' : 'down'}`}>
                    {metrics.balance >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                    Simpanan {savingsRate}%
                  </div>
                </div>

                {/* Income */}
                <div className="stat-card success animate-in-2">
                  <div className="stat-label">Total Pemasukan</div>
                  <div className="stat-icon success"><ArrowUpCircle size={20} /></div>
                  <div className="stat-value success">Rp {fmtShort(metrics.income)}</div>
                  <div className="stat-sub">Rp {fmt(metrics.income)}</div>
                  <div className="stat-badge up"><CheckCircle2 size={11} /> Dana masuk</div>
                </div>

                {/* Expenses */}
                <div className="stat-card danger animate-in-3">
                  <div className="stat-label">Total Pengeluaran</div>
                  <div className="stat-icon danger"><ArrowDownCircle size={20} /></div>
                  <div className="stat-value danger">Rp {fmtShort(metrics.expenses)}</div>
                  <div className="stat-sub">Rp {fmt(metrics.expenses)}</div>
                  <div className="stat-badge down"><AlertCircle size={11} /> Dana keluar</div>
                </div>
              </div>

              {/* Charts Row */}
              <div className="chart-grid animate-in-2">
                {/* Area Chart: Cashflow */}
                <div className="card card-p-lg">
                  <div className="chart-header">
                    <div>
                      <div className="chart-title">Tren Arus Kas</div>
                      <div className="chart-subtitle">Pemasukan vs Pengeluaran per bulan</div>
                    </div>
                    <div className="chart-legend">
                      <div className="legend-dot">
                        <span style={{ background: '#7c6df0' }} />
                        Pemasukan
                      </div>
                      <div className="legend-dot">
                        <span style={{ background: '#f06090' }} />
                        Pengeluaran
                      </div>
                    </div>
                  </div>
                  {cashflowData.length === 0 ? (
                    <div className="empty-state" style={{ padding: '40px 20px' }}>
                      <div className="empty-state-icon"><BarChart3 size={28} /></div>
                      <p>Belum ada data transaksi untuk ditampilkan di grafik.</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={240}>
                      <AreaChart data={cashflowData} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="#7c6df0" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#7c6df0" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="#f06090" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#f06090" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 15% 18%)" />
                        <XAxis dataKey="month" tick={{ fill: 'hsl(220 10% 50%)', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis tickFormatter={fmtShort} tick={{ fill: 'hsl(220 10% 50%)', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} />
                        <Area type="monotone" dataKey="income" name="Pemasukan" stroke="#7c6df0" strokeWidth={2.5} fill="url(#colorIncome)" dot={{ fill: '#7c6df0', strokeWidth: 0, r: 4 }} activeDot={{ r: 6, strokeWidth: 0 }} />
                        <Area type="monotone" dataKey="expense" name="Pengeluaran" stroke="#f06090" strokeWidth={2.5} fill="url(#colorExpense)" dot={{ fill: '#f06090', strokeWidth: 0, r: 4 }} activeDot={{ r: 6, strokeWidth: 0 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Pie Chart: Expense Breakdown */}
                <div className="card card-p-lg">
                  <div className="chart-header">
                    <div>
                      <div className="chart-title">Distribusi Pengeluaran</div>
                      <div className="chart-subtitle">Berdasarkan kategori</div>
                    </div>
                  </div>
                  {pieData.length === 0 ? (
                    <div className="empty-state" style={{ padding: '40px 20px' }}>
                      <div className="empty-state-icon"><PieChartIcon size={28} /></div>
                      <p>Belum ada pengeluaran.</p>
                    </div>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height={180}>
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                            dataKey="value" paddingAngle={3} strokeWidth={0}>
                            {pieData.map((_, i) => (
                              <Cell key={i} fill={COLORS_CHART[i % COLORS_CHART.length]} />
                            ))}
                          </Pie>
                          <Tooltip content={<PieTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                        {pieData.slice(0, 4).map((d, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS_CHART[i], flexShrink: 0 }} />
                            <span style={{ flex: 1, color: 'hsl(220 10% 65%)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
                            <span style={{ fontWeight: 600, color: 'hsl(220 15% 85%)' }}>Rp {fmtShort(d.value)}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Recent Transactions */}
              <div className="card card-p-lg animate-in-3">
                <div className="section-header">
                  <div className="section-title">
                    <FileText size={17} style={{ color: 'hsl(245 80% 65%)' }} />
                    Transaksi Terbaru
                  </div>
                  <button className="btn btn-ghost" style={{ fontSize: 13, padding: '7px 14px' }} onClick={() => setActiveTab('transaksi')}>
                    Lihat Semua <ChevronRight size={14} />
                  </button>
                </div>
                {transactions.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon"><FileText size={24} /></div>
                    <p>Belum ada transaksi</p>
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Tanggal</th>
                          <th>Kategori</th>
                          <th>Deskripsi</th>
                          <th style={{ textAlign: 'right' }}>Jumlah</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.slice(0, 5).map(tx => {
                          const isIncome = tx.categories?.type === 'income';
                          return (
                            <tr key={tx.id}>
                              <td style={{ color: 'hsl(220 10% 55%)', fontSize: 13, whiteSpace: 'nowrap' }}>
                                {new Date(tx.transaction_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </td>
                              <td>
                                <span className={`badge ${isIncome ? 'badge-success' : 'badge-danger'}`}>
                                  {tx.categories?.name || 'Lainnya'}
                                </span>
                              </td>
                              <td style={{ color: 'hsl(220 10% 55%)', fontSize: 13 }}>{tx.description || '-'}</td>
                              <td style={{ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap', color: isIncome ? 'hsl(158 64% 52%)' : 'hsl(347 77% 62%)' }}>
                                {isIncome ? '+' : '-'}Rp {fmt(tx.amount)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </main>
          )}

          {/* ════════════════════════════════════════════════════════════ */}
          {/* TAB: TRANSAKSI                                              */}
          {/* ════════════════════════════════════════════════════════════ */}
          {activeTab === 'transaksi' && (
            <main className="page-content">
              <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: 24 }}>
                {/* Form Add Transaction */}
                <div className="card card-p-lg animate-in" style={{ alignSelf: 'start' }}>
                  <div className="section-title" style={{ marginBottom: 20, fontSize: 14 }}>
                    <Plus size={17} style={{ color: 'hsl(245 80% 65%)' }} />
                    Catat Transaksi Baru
                  </div>
                  <form onSubmit={handleTxSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {txFormError && <div className="error-box"><AlertTriangle size={14} /><span>{txFormError}</span></div>}
                    <div className="input-group">
                      <label className="input-label">Jumlah (Rupiah)</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'hsl(220 10% 50%)', fontWeight: 600, fontSize: 13 }}>Rp</span>
                        <input type="number" step="0.01" min="0" className="input-field" placeholder="0"
                          value={txAmount} onChange={e => setTxAmount(e.target.value)} style={{ paddingLeft: 38 }} required />
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div className="input-group">
                        <label className="input-label">Kategori</label>
                        <select className="input-field" value={txCategory} onChange={e => setTxCategory(e.target.value)} required>
                          <option value="">Pilih...</option>
                          {categories.map(c => (
                            <option key={c.id} value={c.id}>{c.name} ({c.type === 'income' ? '↑' : '↓'})</option>
                          ))}
                        </select>
                      </div>
                      <div className="input-group">
                        <label className="input-label">Tanggal</label>
                        <input type="date" className="input-field" value={txDate} onChange={e => setTxDate(e.target.value)} required />
                      </div>
                    </div>
                    <div className="input-group">
                      <label className="input-label">Deskripsi (Opsional)</label>
                      <input type="text" className="input-field" placeholder="Catatan transaksi..."
                        value={txDescription} onChange={e => setTxDescription(e.target.value)} />
                    </div>
                    <button type="submit" disabled={isSubmittingTx} className="btn btn-primary" style={{ marginTop: 6 }}>
                      {isSubmittingTx ? <Loader2 size={16} className="spin" /> : <><Plus size={16} /> Simpan Transaksi</>}
                    </button>
                  </form>
                </div>

                {/* Ledger Table */}
                <div className="card card-p-lg animate-in-1">
                  <div className="section-header">
                    <div className="section-title" style={{ fontSize: 14 }}>
                      <Layers size={17} style={{ color: 'hsl(245 80% 65%)' }} />
                      Ledger Transaksi
                    </div>
                    <div className="search-wrap" style={{ width: 220 }}>
                      <Search size={14} className="search-icon" />
                      <input type="text" className="input-field" placeholder="Cari transaksi..."
                        value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                        style={{ fontSize: 13, padding: '9px 12px 9px 36px' }} />
                    </div>
                  </div>
                  {filteredTx.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-state-icon"><Search size={24} /></div>
                      <p>{searchQuery ? 'Tidak ada hasil ditemukan.' : 'Belum ada transaksi.'}</p>
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto', maxHeight: 520, overflowY: 'auto' }}>
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Tanggal</th>
                            <th>Kategori</th>
                            <th>Deskripsi</th>
                            <th>Tipe</th>
                            <th style={{ textAlign: 'right' }}>Jumlah</th>
                            <th></th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredTx.map(tx => {
                            const isIncome = tx.categories?.type === 'income';
                            return (
                              <tr key={tx.id}>
                                <td style={{ fontSize: 13, whiteSpace: 'nowrap', color: 'hsl(220 10% 55%)' }}>
                                  {new Date(tx.transaction_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </td>
                                <td>
                                  <span className={`badge ${isIncome ? 'badge-success' : 'badge-primary'}`}>
                                    {tx.categories?.name || 'Lainnya'}
                                  </span>
                                </td>
                                <td style={{ color: 'hsl(220 10% 55%)', fontSize: 13, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {tx.description || <span style={{ fontStyle: 'italic', opacity: 0.5 }}>–</span>}
                                </td>
                                <td>
                                  <span className={`badge ${isIncome ? 'badge-success' : 'badge-danger'}`}>
                                    {isIncome ? '↑ Masuk' : '↓ Keluar'}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap', color: isIncome ? 'hsl(158 64% 52%)' : 'hsl(347 77% 62%)' }}>
                                  {isIncome ? '+' : '-'}Rp {fmt(tx.amount)}
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                  <button
                                    onClick={() => deleteTransaction(tx.id)}
                                    className="btn btn-danger btn-icon"
                                    style={{ width: 32, height: 32 }}
                                    title="Hapus"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </main>
          )}

          {/* ════════════════════════════════════════════════════════════ */}
          {/* TAB: ANGGARAN                                               */}
          {/* ════════════════════════════════════════════════════════════ */}
          {activeTab === 'anggaran' && (
            <main className="page-content">
              {/* Summary Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20 }} className="animate-in">
                {[
                  { label: 'Kategori Pengeluaran', value: categoryBudgets.length, sub: 'total kategori expense', icon: <Tag size={18} />, variant: 'primary' },
                  { label: 'Anggaran Terlampaui', value: categoryBudgets.filter(c => c.rawPct >= 100).length, sub: 'butuh perhatian segera', icon: <AlertTriangle size={18} />, variant: 'danger' },
                  { label: 'Dalam Batas Aman', value: categoryBudgets.filter(c => c.rawPct < 80).length, sub: 'pengeluaran terkontrol', icon: <CheckCircle2 size={18} />, variant: 'success' },
                ].map((s, i) => (
                  <div key={i} className={`stat-card ${s.variant}`} style={{ padding: 20 }}>
                    <div className="stat-label">{s.label}</div>
                    <div className={`stat-icon ${s.variant}`}>{s.icon}</div>
                    <div className={`stat-value ${s.variant}`} style={{ fontSize: 36 }}>{s.value}</div>
                    <div className="stat-sub">{s.sub}</div>
                  </div>
                ))}
              </div>

              {/* Budget List */}
              <div className="card card-p-lg animate-in-1">
                <div className="section-title" style={{ marginBottom: 24, fontSize: 15 }}>
                  <Target size={18} style={{ color: 'hsl(245 80% 65%)' }} />
                  Progres Anggaran per Kategori
                </div>
                {categoryBudgets.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon"><Target size={28} /></div>
                    <p>Belum ada kategori pengeluaran terdaftar.</p>
                    <span>Tambahkan kategori di menu <b>Kategori</b>.</span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    {categoryBudgets.map(cat => (
                      <div key={cat.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{
                              width: 36, height: 36, borderRadius: 10,
                              background: cat.rawPct >= 100 ? 'hsl(347 77% 62% / 0.12)' : cat.rawPct >= 80 ? 'hsl(38 92% 57% / 0.12)' : 'hsl(158 64% 52% / 0.12)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              color: cat.rawPct >= 100 ? 'hsl(347 77% 62%)' : cat.rawPct >= 80 ? 'hsl(38 92% 57%)' : 'hsl(158 64% 52%)',
                              flexShrink: 0
                            }}>
                              <Tag size={16} />
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 14 }}>{cat.name}</div>
                              <div style={{ fontSize: 12, color: 'hsl(220 10% 50%)' }}>
                                Rp {fmt(cat.spent)} dari {cat.limit ? `Rp ${fmt(cat.limit)}` : 'Limit Bebas'}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            {cat.limit && (
                              <span style={{ fontSize: 13, fontWeight: 700, color: cat.rawPct >= 100 ? 'hsl(347 77% 62%)' : cat.rawPct >= 80 ? 'hsl(38 92% 57%)' : 'hsl(158 64% 52%)' }}>
                                {Math.round(cat.rawPct)}%
                              </span>
                            )}
                            {cat.rawPct >= 100 && (
                              <span className="badge badge-danger"><AlertTriangle size={10} /> Terlampaui</span>
                            )}
                            {cat.rawPct >= 80 && cat.rawPct < 100 && (
                              <span className="badge badge-amber"><AlertTriangle size={10} /> Mendekati Batas</span>
                            )}
                          </div>
                        </div>
                        {cat.limit ? (
                          <div className="progress-track">
                            <div className={`progress-bar ${cat.barClass}`} style={{ width: `${cat.pct}%` }} />
                          </div>
                        ) : (
                          <div style={{ fontSize: 11, color: 'hsl(220 10% 40%)', fontStyle: 'italic' }}>
                            Tanpa batas anggaran
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </main>
          )}

          {/* ════════════════════════════════════════════════════════════ */}
          {/* TAB: KATEGORI                                               */}
          {/* ════════════════════════════════════════════════════════════ */}
          {activeTab === 'kategori' && (
            <main className="page-content">
              <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: 24 }}>
                {/* Form Add Category */}
                <div className="card card-p-lg animate-in" style={{ alignSelf: 'start' }}>
                  <div className="section-title" style={{ marginBottom: 20, fontSize: 14 }}>
                    <Plus size={17} style={{ color: 'hsl(245 80% 65%)' }} />
                    Tambah Kategori Baru
                  </div>
                  <form onSubmit={handleCatSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {catFormError && <div className="error-box"><AlertTriangle size={14} /><span>{catFormError}</span></div>}
                    <div className="input-group">
                      <label className="input-label">Nama Kategori</label>
                      <input type="text" className="input-field" placeholder="Contoh: Makan Siang"
                        value={catName} onChange={e => setCatName(e.target.value)} required />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Tipe Aliran Dana</label>
                      <select className="input-field" value={catType} onChange={e => setCatType(e.target.value)}>
                        <option value="expense">Pengeluaran (Expense)</option>
                        <option value="income">Pemasukan (Income)</option>
                      </select>
                    </div>
                    {catType === 'expense' && (
                      <div className="input-group animate-in">
                        <label className="input-label">Limit Anggaran Bulanan (Opsional)</label>
                        <div style={{ position: 'relative' }}>
                          <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'hsl(220 10% 50%)', fontWeight: 600, fontSize: 13 }}>Rp</span>
                          <input type="number" className="input-field" placeholder="500000"
                            value={catLimit} onChange={e => setCatLimit(e.target.value)} style={{ paddingLeft: 38 }} />
                        </div>
                      </div>
                    )}
                    <button type="submit" disabled={isSubmittingCat} className="btn btn-primary" style={{ marginTop: 6 }}>
                      {isSubmittingCat ? <Loader2 size={16} className="spin" /> : <><Tag size={16} /> Tambah Kategori</>}
                    </button>
                  </form>
                </div>

                {/* Category List */}
                <div className="card card-p-lg animate-in-1">
                  <div className="section-title" style={{ marginBottom: 20, fontSize: 14 }}>
                    <Tag size={17} style={{ color: 'hsl(245 80% 65%)' }} />
                    Daftar Kategori ({categories.length})
                  </div>
                  {categories.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-state-icon"><Tag size={28} /></div>
                      <p>Belum ada kategori. Tambahkan kategori pertama Anda!</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {/* Income */}
                      {categories.filter(c => c.type === 'income').length > 0 && (
                        <>
                          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'hsl(158 64% 45%)', textTransform: 'uppercase', padding: '4px 0 8px' }}>
                            Pemasukan (Income)
                          </p>
                          {categories.filter(c => c.type === 'income').map(cat => (
                            <div key={cat.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderRadius: 10, background: 'hsl(158 64% 52% / 0.05)', border: '1px solid hsl(158 64% 52% / 0.12)', marginBottom: 6 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'hsl(158 64% 52%)' }} />
                                <span style={{ fontWeight: 600, fontSize: 14 }}>{cat.name}</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <span className="badge badge-success">Pemasukan</span>
                                <button onClick={() => deleteCategory(cat.id)} className="btn btn-danger btn-icon" style={{ width: 30, height: 30 }} title="Hapus">
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </>
                      )}
                      {/* Expense */}
                      {categories.filter(c => c.type === 'expense').length > 0 && (
                        <>
                          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'hsl(347 77% 62%)', textTransform: 'uppercase', padding: '8px 0 8px' }}>
                            Pengeluaran (Expense)
                          </p>
                          {categories.filter(c => c.type === 'expense').map(cat => (
                            <div key={cat.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderRadius: 10, background: 'hsl(347 77% 62% / 0.05)', border: '1px solid hsl(347 77% 62% / 0.12)', marginBottom: 6 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'hsl(347 77% 62%)' }} />
                                <div>
                                  <div style={{ fontWeight: 600, fontSize: 14 }}>{cat.name}</div>
                                  {cat.budget_limit && (
                                    <div style={{ fontSize: 11, color: 'hsl(220 10% 50%)' }}>Limit: Rp {fmt(cat.budget_limit)}</div>
                                  )}
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <span className="badge badge-danger">Pengeluaran</span>
                                {cat.budget_limit && <span className="badge badge-amber">Rp {fmtShort(cat.budget_limit)}</span>}
                                <button onClick={() => deleteCategory(cat.id)} className="btn btn-danger btn-icon" style={{ width: 30, height: 30 }} title="Hapus">
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </main>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="app-footer">
        © 2026 FinBudSaaS · Diproteksi dengan Row Level Security (RLS) · Dibangun dengan Vite + React + Supabase
      </footer>
    </>
  );
}
