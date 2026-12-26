import { useState, useEffect, useCallback, createContext, useContext } from 'react';

// ─── TOAST ───────────────────────────────────────────────────

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((msg, type = 'success') => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 2800);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {toasts.map(t => (
          <div key={t.id} className={`toast show ${t.type}`}>{t.msg}</div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

// ─── MODAL ───────────────────────────────────────────────────

export function ConfirmModal({ open, title, message, onConfirm, onCancel, confirmLabel = 'Confirmar', danger = true }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="modal">
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={onCancel}>Cancelar</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

// ─── SPINNER ─────────────────────────────────────────────────

export function Spinner() {
  return <div className="loading-center"><div className="spinner" /></div>;
}

// ─── SKELETON (loading) ──────────────────────────────────────

export function Skeleton({ h = 16, w = '100%', r = 8, style }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r, ...style }} />;
}

// ─── TEMA (claro / escuro) ───────────────────────────────────

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('sv-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#6c8fff' : '#0d0f14');
  }, [theme]);
  const toggle = () => setTheme(t => (t === 'light' ? 'dark' : 'light'));
  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

// ─── MONEYINPUT (mascara de moeda BRL) ───────────────────────
// Exibe "R$ 1.234,56" enquanto digita, mas entrega ao onChange uma string
// numerica simples ("1234.56") — compativel com parseFloat nos formularios.

const fmtDecimal = n => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const showMoney = v => {
  const n = v === '' || v == null ? NaN : parseFloat(v);
  return isNaN(n) ? '' : 'R$ ' + fmtDecimal(n);
};

export function MoneyInput({ value, onChange, ...props }) {
  const [display, setDisplay] = useState(() => showMoney(value));

  useEffect(() => {
    const curDigits = display.replace(/\D/g, '');
    const cur = curDigits ? parseInt(curDigits, 10) / 100 : NaN;
    const ext = value === '' || value == null ? NaN : parseFloat(value);
    if (isNaN(ext) ? display !== '' : Math.abs((cur || 0) - ext) > 0.005) {
      setDisplay(showMoney(value));
    }
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const handle = e => {
    const digits = e.target.value.replace(/\D/g, '');
    if (!digits) { setDisplay(''); onChange(''); return; }
    const num = parseInt(digits, 10) / 100;
    setDisplay('R$ ' + fmtDecimal(num));
    onChange(String(num));
  };

  return <input inputMode="decimal" value={display} onChange={handle} placeholder="R$ 0,00" {...props} />;
}
