import { useEffect, useState } from 'react';
import { getReceitas, getGastos, getFixos, getOrcamentos } from '../data.js';
import { fmt, fmtDate, CATS, REC_TYPES, shiftMonth, lastNMonths, monthShort } from '../utils.js';
import { Skeleton } from '../components/UI.jsx';

// ─── Gráfico de evolução (SVG puro) ──────────────────────────
function TrendChart({ months }) {
  const max = Math.max(...months.flatMap(m => [m.rec, m.gas]), 1);
  const W = 520, H = 180, pad = 28, gap = 14;
  const colW = (W - pad * 2) / months.length;
  const barW = Math.min(16, (colW - gap) / 2);
  const y = v => H - pad - (v / max) * (H - pad * 2);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="trend-svg" preserveAspectRatio="xMidYMid meet">
      <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke="var(--border2)" />
      {months.map((m, i) => {
        const cx = pad + colW * i + colW / 2;
        return (
          <g key={m.key}>
            <rect x={cx - barW - 1} y={y(m.rec)} width={barW} height={H - pad - y(m.rec)} rx="3" fill="var(--green)" />
            <rect x={cx + 1} y={y(m.gas)} width={barW} height={H - pad - y(m.gas)} rx="3" fill="var(--red)" />
            <text x={cx} y={H - pad + 14} textAnchor="middle" className="trend-label">{monthShort(m.key)}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Delta({ cur, prev }) {
  if (!prev) return null;
  const pct = ((cur - prev) / prev) * 100;
  if (!isFinite(pct) || Math.abs(pct) < 0.5) return <span className="delta neutral">≈ estável</span>;
  const up = pct > 0;
  return <span className={`delta ${up ? 'up' : 'down'}`}>{up ? '▲' : '▼'} {Math.abs(pct).toFixed(0)}% vs mês anterior</span>;
}

export default function Dashboard({ activeMonth }) {
  const [raw, setRaw] = useState(null);

  useEffect(() => {
    Promise.all([getReceitas(), getGastos(), getFixos(), getOrcamentos()])
      .then(([rec, gas, fix, orc]) => setRaw({ rec, gas, fix, orc }));
  }, [activeMonth]);

  if (!raw) return (
    <div className="page-content">
      <div className="cards-grid">
        {[0,1,2,3].map(i => <div key={i} className="card"><Skeleton h={12} w="60%" /><Skeleton h={26} w="80%" style={{ marginTop: 12 }} /><Skeleton h={10} w="40%" style={{ marginTop: 10 }} /></div>)}
      </div>
      <div className="section-row">
        <section className="panel"><Skeleton h={18} w="40%" /><Skeleton h={120} style={{ marginTop: 16 }} /></section>
        <section className="panel"><Skeleton h={18} w="40%" /><Skeleton h={120} style={{ marginTop: 16 }} /></section>
      </div>
    </div>
  );

  const prevMonth = shiftMonth(activeMonth, -1);
  const recMonth = k => raw.rec.filter(r => r.data.substring(0, 7) === k);
  const gasMonth = k => raw.gas.filter(g => (g.month_key || g.data.substring(0, 7)) === k);

  const curRec = recMonth(activeMonth), curGas = gasMonth(activeMonth);
  const totalRec = curRec.reduce((s, r) => s + r.valor, 0);
  const totalGas = curGas.reduce((s, g) => s + g.valor, 0);
  const saldo = totalRec - totalGas;
  const totalFixos = raw.fix.reduce((s, f) => s + f.valor, 0);

  const prevRecTotal = recMonth(prevMonth).reduce((s, r) => s + r.valor, 0);
  const prevGasTotal = gasMonth(prevMonth).reduce((s, g) => s + g.valor, 0);

  const catTotals = {};
  curGas.forEach(g => { catTotals[g.categoria] = (catTotals[g.categoria] || 0) + g.valor; });
  const maxCat = Math.max(...Object.values(catTotals), 1);
  const catSorted = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

  const recent = [...curRec.map(r => ({ ...r, _tipo: 'receita' })), ...curGas.map(g => ({ ...g, _tipo: 'gasto' }))]
    .sort((a, b) => (b.data > a.data ? 1 : -1)).slice(0, 6);

  const trend = lastNMonths(activeMonth, 6).map(key => ({
    key,
    rec: recMonth(key).reduce((s, r) => s + r.valor, 0),
    gas: gasMonth(key).reduce((s, g) => s + g.valor, 0),
  }));

  // Insights automáticos
  const insights = [];
  if (prevGasTotal > 0) {
    const d = ((totalGas - prevGasTotal) / prevGasTotal) * 100;
    if (Math.abs(d) >= 5) insights.push(`${d > 0 ? '📈' : '📉'} Você gastou ${Math.abs(d).toFixed(0)}% ${d > 0 ? 'a mais' : 'a menos'} que no mês passado.`);
  }
  if (catSorted.length) insights.push(`🏆 Maior gasto: ${(CATS[catSorted[0][0]] || CATS.outros).label} (${fmt(catSorted[0][1])}).`);
  const estouros = raw.orc.filter(o => (catTotals[o.categoria] || 0) > Number(o.limite));
  if (estouros.length) insights.push(`⚠️ ${estouros.length} categoria(s) estouraram o orçamento: ${estouros.map(o => (CATS[o.categoria] || CATS.outros).label).join(', ')}.`);
  if (totalRec > 0) insights.push(saldo >= 0 ? `✅ Saldo positivo de ${fmt(saldo)} neste mês.` : `🔴 Atenção: saldo negativo de ${fmt(Math.abs(saldo))}.`);

  return (
    <div className="page-content">
      {insights.length > 0 &&
        <div className="insights">
          {insights.slice(0, 3).map((t, i) => <div key={i} className="insight-chip">{t}</div>)}
        </div>
      }

      <div className="cards-grid">
        <div className="card card-income">
          <div className="card-label">Receita do Mês</div>
          <div className="card-value">{fmt(totalRec)}</div>
          <div className="card-sub"><Delta cur={totalRec} prev={prevRecTotal} /></div>
        </div>
        <div className="card card-expense">
          <div className="card-label">Total de Gastos</div>
          <div className="card-value">{fmt(totalGas)}</div>
          <div className="card-sub"><Delta cur={totalGas} prev={prevGasTotal} /></div>
        </div>
        <div className={`card card-balance ${saldo >= 0 ? 'positive' : 'negative'}`}>
          <div className="card-label">Saldo Final</div>
          <div className="card-value">{fmt(saldo)}</div>
          <div className="card-sub">{saldo >= 0 ? '🟢 Positivo' : '🔴 Negativo'}</div>
        </div>
        <div className="card card-fixed">
          <div className="card-label">Gastos Fixos</div>
          <div className="card-value">{fmt(totalFixos)}</div>
          <div className="card-sub">comprometido/mês</div>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header"><h2>Evolução (últimos 6 meses)</h2>
          <div className="legend"><span className="legend-dot" style={{ background: 'var(--green)' }} /> Receita <span className="legend-dot" style={{ background: 'var(--red)', marginLeft: 12 }} /> Gasto</div>
        </div>
        <TrendChart months={trend} />
      </section>

      <div className="section-row">
        <section className="panel">
          <div className="panel-header"><h2>Gastos por Categoria</h2></div>
          {catSorted.length === 0 ? <p className="empty-state">Nenhum gasto lançado ainda.</p> :
            <div className="chart-area">
              {catSorted.map(([cat, val]) => {
                const c = CATS[cat] || CATS.outros;
                return (
                  <div key={cat} className="cat-row">
                    <div className="cat-label">{c.emoji} {c.label}</div>
                    <div className="cat-bar-wrap"><div className="cat-bar" style={{ width: `${val/maxCat*100}%`, background: c.color }} /></div>
                    <div className="cat-val">{fmt(val)}</div>
                  </div>
                );
              })}
            </div>
          }
        </section>

        <section className="panel">
          <div className="panel-header"><h2>Últimos Lançamentos</h2></div>
          {recent.length === 0 ? <p className="empty-state">Nenhum lançamento ainda.</p> :
            <div className="tx-list">
              {recent.map(item => {
                const isInc = item._tipo === 'receita';
                const isPar = item.tipo === 'parcelado';
                const c = CATS[item.categoria] || CATS.outros;
                const emoji = isInc ? (REC_TYPES[item.tipo] || '💰') : c.emoji;
                return (
                  <div key={item.id} className="tx-item">
                    <div className={`tx-icon ${isInc ? 'income' : isPar ? 'parcela' : 'expense'}`}>{emoji}</div>
                    <div className="tx-info">
                      <div className="tx-desc">{item.descricao}</div>
                      <div className="tx-meta">{fmtDate(item.data)} · {isInc ? item.tipo : c.label}</div>
                    </div>
                    <div className={`tx-amount ${isInc ? 'income' : isPar ? 'parcela' : 'expense'}`}>{isInc ? '+' : '-'} {fmt(item.valor)}</div>
                  </div>
                );
              })}
            </div>
          }
        </section>
      </div>

      <section className="panel">
        <div className="panel-header"><h2>Comprometimento do Orçamento</h2></div>
        {raw.orc.length > 0 ? (
          <div className="budget-bars">
            {raw.orc.map(o => {
              const c = CATS[o.categoria] || CATS.outros;
              const spent = catTotals[o.categoria] || 0;
              const pct = Math.min(spent / Number(o.limite) * 100, 100);
              const over = spent > Number(o.limite);
              const clr = over ? 'var(--red)' : pct > 80 ? 'var(--amber)' : 'var(--green)';
              return (
                <div key={o.id}>
                  <div className="budget-header">
                    <span className="budget-name">{c.emoji} {c.label}</span>
                    <span className={`budget-pct ${over ? 'over' : ''}`}>{fmt(spent)} / {fmt(o.limite)}</span>
                  </div>
                  <div className="budget-track"><div className="budget-fill" style={{ width: `${pct}%`, background: clr }} /></div>
                </div>
              );
            })}
          </div>
        ) : totalRec === 0 ? <p className="empty-state" style={{ paddingTop: 12 }}>Registre sua receita para ver o comprometimento.</p> :
          catSorted.length === 0 ? <p className="empty-state" style={{ paddingTop: 12 }}>Nenhum gasto lançado.</p> :
          <>
            <p className="panel-hint" style={{ marginBottom: 12 }}>Dica: defina limites na aba <strong>Orçamento</strong> para acompanhar metas por categoria.</p>
            <div className="budget-bars">
              {catSorted.slice(0, 5).map(([cat, val]) => {
                const c = CATS[cat] || CATS.outros;
                const pct = Math.min(val / totalRec * 100, 100);
                const clr = pct > 80 ? 'var(--red)' : pct > 50 ? 'var(--amber)' : 'var(--green)';
                return (
                  <div key={cat}>
                    <div className="budget-header">
                      <span className="budget-name">{c.emoji} {c.label}</span>
                      <span className="budget-pct">{pct.toFixed(1)}% da receita</span>
                    </div>
                    <div className="budget-track"><div className="budget-fill" style={{ width: `${pct}%`, background: clr }} /></div>
                  </div>
                );
              })}
            </div>
          </>
        }
      </section>
    </div>
  );
}
