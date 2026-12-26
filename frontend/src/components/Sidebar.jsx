import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme, ConfirmModal, useToast } from './UI.jsx';
import { PrivacyLink } from './Privacy.jsx';
import { deleteMinhaConta } from '../data.js';
import { monthLabel, curMonthKey } from '../utils.js';

const NAV = [
  { page: 'dashboard',  label: 'Dashboard',     icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> },
  { page: 'receitas',   label: 'Receitas',       icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg> },
  { page: 'gastos',     label: 'Lançar Gasto',   icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 12V22H4V12"/><path d="M22 7H2v5h20V7z"/><path d="M12 22V7"/></svg> },
  { page: 'parcelados', label: 'Parcelados',      icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg> },
  { page: 'fixos',      label: 'Gastos Fixos',   icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
  { page: 'orcamento',  label: 'Orçamento',      icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 3v9l6 3"/></svg> },
  { page: 'historico',  label: 'Histórico',      icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg> },
  { page: 'balanco',    label: 'Balanço Mensal', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> },
  { page: 'usuarios',   label: 'Usuários',       adminOnly: true, icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg> },
];

export default function Sidebar({ currentPage, onNavigate, activeMonth, months, onMonthChange, open }) {
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const [acct, setAcct] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  const excluirConta = async () => {
    setConfirmDel(false);
    try { await deleteMinhaConta(); toast('Conta e dados excluídos.'); }
    catch { toast('Erro ao excluir. Rodou o security_v3.sql no Supabase?', 'error'); }
  };

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-header">
        <div className="logo">
          <span className="logo-icon">🔐</span>
          <div>
            <span className="logo-title">SingleVault</span>
            <span className="logo-sub">Gestão Financeira</span>
          </div>
        </div>
      </div>

      <nav className="nav">
        {NAV.filter(n => !n.adminOnly || isAdmin()).map(n => (
          <button
            key={n.page}
            className={`nav-item ${currentPage === n.page ? 'active' : ''}`}
            onClick={() => onNavigate(n.page)}
          >
            {n.icon}{n.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="theme-toggle" onClick={toggle} title="Alternar tema">
          {theme === 'light'
            ? <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg> Modo escuro</>
            : <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.2" y1="4.2" x2="5.6" y2="5.6"/><line x1="18.4" y1="18.4" x2="19.8" y2="19.8"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.2" y1="19.8" x2="5.6" y2="18.4"/><line x1="18.4" y1="5.6" x2="19.8" y2="4.2"/></svg> Modo claro</>
          }
        </button>
        <div className="month-selector">
          <label>Mês ativo</label>
          <select value={activeMonth} onChange={e => onMonthChange(e.target.value)}>
            {months.map(m => (
              <option key={m} value={m}>{m === activeMonth && !months.includes(m) ? `+ ${monthLabel(m)}` : monthLabel(m)}</option>
            ))}
          </select>
        </div>
        <div className="user-bar">
          <div className="user-avatar">{(user?.name || user?.username || 'U').charAt(0).toUpperCase()}</div>
          <div className="user-info">
            <span>{user?.name || user?.username}</span>
            <span className={`role-badge ${user?.role === 'admin' ? 'role-admin' : 'role-usuario'}`}>
              {user?.role === 'admin' ? 'admin' : 'usuário'}
            </span>
          </div>
          <button className="logout-btn" onClick={() => setAcct(true)} title="Minha conta">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16">
              <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
            </svg>
          </button>
          <button className="logout-btn" onClick={logout} title="Sair">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </div>

      {acct && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setAcct(false)}>
          <div className="modal">
            <h3>Minha conta</h3>
            <p style={{ marginBottom: 8 }}>{user?.name || user?.username} · @{user?.username}</p>
            <p style={{ marginBottom: 20 }}><PrivacyLink /></p>
            <div className="danger-zone">
              <div className="danger-title">Zona de risco</div>
              <p className="danger-text">Excluir a conta remove permanentemente todos os seus lançamentos, orçamentos e dados. Esta ação não pode ser desfeita.</p>
              <button className="btn btn-danger" onClick={() => { setAcct(false); setConfirmDel(true); }}>Excluir minha conta e dados</button>
            </div>
            <div className="modal-actions"><button className="btn btn-outline" onClick={() => setAcct(false)}>Fechar</button></div>
          </div>
        </div>
      )}

      <ConfirmModal open={confirmDel} title="Excluir conta" confirmLabel="Excluir tudo"
        message="Tem certeza? Sua conta e TODOS os dados serão apagados permanentemente. Não há como recuperar."
        onConfirm={excluirConta} onCancel={() => setConfirmDel(false)} />
    </aside>
  );
}
