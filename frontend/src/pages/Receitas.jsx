import { useEffect, useState } from 'react';
import {
  getReceitas, addReceita, deleteReceita,
  getReceitasFixas, addReceitaFixa, deleteReceitaFixa,
} from '../data.js';
import { useAuth } from '../context/AuthContext.jsx';
import { fmt, fmtDate, todayStr, REC_TYPES } from '../utils.js';
import { ConfirmModal, useToast, MoneyInput } from '../components/UI.jsx';

const REC_OPTS = (
  <>
    <option value="salario">Salário</option><option value="freelance">Freelance</option>
    <option value="investimento">Investimento</option><option value="bonus">Bônus</option><option value="outro">Outro</option>
  </>
);

export default function Receitas({ activeMonth }) {
  const { user } = useAuth();
  const toast = useToast();
  const [list, setList] = useState([]);
  const [fixas, setFixas] = useState([]);
  const [form, setForm] = useState({ descricao: '', valor: '', data: todayStr(), tipo: 'salario', obs: '' });
  const [fixaForm, setFixaForm] = useState({ descricao: '', valor: '', tipo: 'salario', dia: '' });
  const [loading, setLoading] = useState(false);
  const [loadingFixa, setLoadingFixa] = useState(false);
  const [del, setDel] = useState(null);
  const [delFixa, setDelFixa] = useState(null);

  const load = () => {
    getReceitas(activeMonth).then(setList);
    getReceitasFixas().then(setFixas);
  };
  useEffect(() => { load(); }, [activeMonth]);

  const submit = async e => {
    e.preventDefault();
    if (!form.descricao || !form.valor) { toast('Preencha todos os campos.', 'error'); return; }
    setLoading(true);
    try {
      await addReceita(user.id, { ...form, valor: parseFloat(form.valor) });
      setForm({ descricao: '', valor: '', data: todayStr(), tipo: 'salario', obs: '' });
      await load();
      toast(`Receita de ${fmt(parseFloat(form.valor))} registrada!`);
    } catch { toast('Erro ao registrar receita.', 'error'); }
    finally { setLoading(false); }
  };

  const submitFixa = async e => {
    e.preventDefault();
    if (!fixaForm.descricao || !fixaForm.valor || !fixaForm.dia) { toast('Preencha todos os campos.', 'error'); return; }
    setLoadingFixa(true);
    try {
      await addReceitaFixa(user.id, { ...fixaForm, valor: parseFloat(fixaForm.valor), dia: parseInt(fixaForm.dia) });
      setFixaForm({ descricao: '', valor: '', tipo: 'salario', dia: '' });
      await load(); toast('Receita recorrente cadastrada!');
    } catch { toast('Erro ao cadastrar. Rodou o features_v2.sql no Supabase?', 'error'); }
    finally { setLoadingFixa(false); }
  };

  const doDelete = async () => { await deleteReceita(del); setDel(null); await load(); toast('Receita excluída.'); };
  const doDeleteFixa = async () => { await deleteReceitaFixa(delFixa); setDelFixa(null); await load(); toast('Receita recorrente excluída.'); };

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const ff = k => e => setFixaForm(p => ({ ...p, [k]: e.target.value }));
  const totalFixas = fixas.reduce((s, r) => s + r.valor, 0);

  return (
    <div className="page-content">
      <ConfirmModal open={!!del} title="Excluir Receita" message="Tem certeza que deseja excluir esta receita?" onConfirm={doDelete} onCancel={() => setDel(null)} />
      <ConfirmModal open={!!delFixa} title="Excluir Receita Recorrente" message="As receitas futuras serão removidas. As já lançadas permanecem. Confirmar?" onConfirm={doDeleteFixa} onCancel={() => setDelFixa(null)} />

      <section className="panel form-panel">
        <div className="panel-header"><h2>Registrar Receita</h2></div>
        <form className="form-grid" onSubmit={submit}>
          <div className="form-group"><label>Descrição</label><input value={form.descricao} onChange={f('descricao')} placeholder="Ex: Salário, Freelance..." required /></div>
          <div className="form-group"><label>Valor (R$)</label><MoneyInput value={form.valor} onChange={v => setForm(p => ({ ...p, valor: v }))} required /></div>
          <div className="form-group"><label>Data</label><input type="date" value={form.data} onChange={f('data')} required /></div>
          <div className="form-group"><label>Tipo</label><select value={form.tipo} onChange={f('tipo')}>{REC_OPTS}</select></div>
          <div className="form-group form-full"><label>Observação (opcional)</label><input value={form.obs} onChange={f('obs')} placeholder="Detalhes adicionais..." /></div>
          <div className="form-full form-actions"><button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Salvando...' : 'Registrar Receita'}</button></div>
        </form>
      </section>

      <section className="panel form-panel">
        <div className="panel-header"><h2>Receitas Recorrentes</h2><span className="panel-hint">Lançadas automaticamente todo mês no dia indicado</span></div>
        <form className="form-grid" onSubmit={submitFixa}>
          <div className="form-group"><label>Descrição</label><input value={fixaForm.descricao} onChange={ff('descricao')} placeholder="Ex: Salário mensal..." required /></div>
          <div className="form-group"><label>Valor (R$)</label><MoneyInput value={fixaForm.valor} onChange={v => setFixaForm(p => ({ ...p, valor: v }))} required /></div>
          <div className="form-group"><label>Dia do Mês</label><input type="number" value={fixaForm.dia} onChange={ff('dia')} min="1" max="31" placeholder="Ex: 5" required /></div>
          <div className="form-group"><label>Tipo</label><select value={fixaForm.tipo} onChange={ff('tipo')}>{REC_OPTS}</select></div>
          <div className="form-full form-actions"><button type="submit" className="btn btn-primary" disabled={loadingFixa}>{loadingFixa ? 'Salvando...' : 'Cadastrar Recorrente'}</button></div>
        </form>
        {fixas.length > 0 &&
          <div className="tx-list" style={{ marginTop: 16 }}>
            {fixas.map(r => (
              <div key={r.id} className="tx-item">
                <div className="tx-icon income">{REC_TYPES[r.tipo] || '💰'}</div>
                <div className="tx-info">
                  <div className="tx-desc">{r.descricao}</div>
                  <div className="tx-meta">Dia {r.dia} · {r.tipo}</div>
                </div>
                <div className="tx-amount income">+ {fmt(r.valor)}/mês</div>
                <div className="tx-actions"><button className="tx-delete" onClick={() => setDelFixa(r.id)} title="Excluir">✕</button></div>
              </div>
            ))}
          </div>
        }
        {fixas.length > 0 && <div className="total-badge" style={{ marginTop: 12, display: 'inline-block' }}>Total recorrente: {fmt(totalFixas)}/mês</div>}
      </section>

      <section className="panel">
        <div className="panel-header"><h2>Receitas do Mês</h2></div>
        {list.length === 0 ? <p className="empty-state">Nenhuma receita registrada neste mês.</p> :
          <div className="tx-list">
            {[...list].sort((a,b)=>b.data>a.data?1:-1).map(r => (
              <div key={r.id} className="tx-item">
                <div className="tx-icon income">{REC_TYPES[r.tipo] || '💰'}</div>
                <div className="tx-info">
                  <div className="tx-desc">{r.descricao}</div>
                  <div className="tx-meta">{fmtDate(r.data)} · {r.tipo}{r.obs ? ' · ' + r.obs : ''}</div>
                </div>
                <div className="tx-amount income">+ {fmt(r.valor)}</div>
                <div className="tx-actions"><button className="tx-delete" onClick={() => setDel(r.id)} title="Excluir">✕</button></div>
              </div>
            ))}
          </div>
        }
      </section>
    </div>
  );
}
