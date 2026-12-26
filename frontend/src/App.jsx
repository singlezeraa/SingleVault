import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider, ThemeProvider } from './components/UI.jsx';
import { Spinner } from './components/UI.jsx';
import Sidebar from './components/Sidebar.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Receitas from './pages/Receitas.jsx';
import Gastos from './pages/Gastos.jsx';
import { Fixos, Parcelados, Historico, Balanco, Usuarios, Orcamento } from './pages/OtherPages.jsx';
import { autoApply, getReceitas, getGastos } from './data.js';
import { curMonthKey, monthLabel, monthKey } from './utils.js';

const PAGE_NAMES = {
  dashboard: 'Dashboard', receitas: 'Receitas', gastos: 'Lançar Gastos',
  parcelados: 'Parcelados', fixos: 'Gastos Fixos', orcamento: 'Orçamento',
  historico: 'Histórico', balanco: 'Balanço Mensal', usuarios: 'Gestão de Usuários',
};

function AppInner() {
  const { user, isAdmin, loading } = useAuth();
  const [authView, setAuthView] = useState('login');
  const [page, setPage] = useState('dashboard');
  const [activeMonth, setActiveMonth] = useState(curMonthKey());
  const [months, setMonths] = useState([curMonthKey()]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    // Aplica fixos e parcelados no mês atual ao logar
    autoApply(user.id, curMonthKey()).catch(() => {});

    // Monta lista de meses com dados
    Promise.all([getReceitas(), getGastos()]).then(([rec, gas]) => {
      const keys = new Set([curMonthKey()]);
      rec.forEach(x => keys.add(x.data.substring(0, 7)));
      gas.forEach(x => keys.add(x.data.substring(0, 7)));
      const sorted = [...keys];
      const d = new Date();
      for (let i = 1; i <= 2; i++) {
        d.setMonth(d.getMonth() + 1);
        keys.add(monthKey(d.getFullYear(), d.getMonth() + 1));
      }
      setMonths([...keys].sort().reverse());
    });
  }, [user, page]);

  // Trava o scroll do body enquanto o menu mobile está aberto
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  // Fecha o menu com ESC
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = e => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  // Ao voltar para desktop (ou girar a tela) o drawer deixa de existir:
  // fecha o estado para nao deixar o scroll do body travado.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 769px)');
    const onChange = e => { if (e.matches) setMenuOpen(false); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleMonthChange = async (mk) => {
    setActiveMonth(mk);
    setMenuOpen(false);
    if (user) await autoApply(user.id, mk).catch(() => {});
  };

  const navigate = (p) => {
    if (p === 'usuarios' && !isAdmin()) return;
    setPage(p);
    setMenuOpen(false);
  };

  if (loading) return <div className="auth-screen"><Spinner /></div>;

  if (!user) {
    return authView === 'login'
      ? <Login onNavigateToRegister={() => setAuthView('register')} />
      : <Register onNavigateToLogin={() => setAuthView('login')} />;
  }

  const renderPage = () => {
    switch (page) {
      case 'dashboard':  return <Dashboard activeMonth={activeMonth} />;
      case 'receitas':   return <Receitas activeMonth={activeMonth} />;
      case 'gastos':     return <Gastos activeMonth={activeMonth} />;
      case 'parcelados': return <Parcelados activeMonth={activeMonth} />;
      case 'fixos':      return <Fixos activeMonth={activeMonth} />;
      case 'orcamento':  return <Orcamento activeMonth={activeMonth} />;
      case 'historico':  return <Historico />;
      case 'balanco':    return <Balanco activeMonth={activeMonth} />;
      case 'usuarios':   return isAdmin() ? <Usuarios currentUserId={user.id} /> : null;
      default:           return <Dashboard activeMonth={activeMonth} />;
    }
  };

  return (
    <div className="app-layout">
      <Sidebar
        currentPage={page}
        onNavigate={navigate}
        activeMonth={activeMonth}
        months={months}
        onMonthChange={handleMonthChange}
        open={menuOpen}
      />
      <div
        className={`sidebar-backdrop ${menuOpen ? 'show' : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              onClick={() => setMenuOpen(o => !o)}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
            <h1>{PAGE_NAMES[page] || page}</h1>
            {page === 'dashboard' && <span className="page-sub">{monthLabel(activeMonth)}</span>}
          </div>
          <div className="topbar-right">
            <div className="month-badge">{monthLabel(activeMonth)}</div>
          </div>
        </header>
        {renderPage()}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <AppInner />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}