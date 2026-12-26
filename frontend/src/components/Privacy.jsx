import { useState } from 'react';

// ⚠️ TROQUE pelo seu e-mail de contato como controlador dos dados (LGPD).
const CONTATO = 'seu-email@exemplo.com';
const ATUALIZADO = '26/12/2026';

export function PrivacyContent() {
  return (
    <div className="legal">
      <p className="legal-updated">Última atualização: {ATUALIZADO}</p>

      <h4>1. Quem somos (Controlador)</h4>
      <p>O SingleVault é um aplicativo pessoal de gestão financeira. O responsável pelo tratamento dos seus dados (controlador, nos termos da LGPD — Lei 13.709/2018) pode ser contatado em <strong>{CONTATO}</strong>.</p>

      <h4>2. Quais dados coletamos</h4>
      <p>Coletamos apenas o necessário para o funcionamento do app:</p>
      <ul>
        <li><strong>Cadastro:</strong> nome e nome de usuário.</li>
        <li><strong>Financeiros:</strong> os lançamentos que você registra — receitas, gastos, fixos, parcelados e orçamentos (descrição, valor, data, categoria, forma de pagamento e observações).</li>
      </ul>
      <p>Não coletamos CPF, e-mail real, telefone, localização nem dados de cartão. Não usamos cookies de rastreamento nem ferramentas de publicidade.</p>

      <h4>3. Para que usamos</h4>
      <p>Seus dados são usados exclusivamente para exibir e organizar seu controle financeiro dentro do app. Não vendemos, alugamos nem compartilhamos seus dados com terceiros para fins de marketing.</p>

      <h4>4. Base legal</h4>
      <p>O tratamento se baseia no seu <strong>consentimento</strong> (dado no cadastro) e na <strong>execução do serviço</strong> que você solicitou ao criar a conta.</p>

      <h4>5. Onde os dados ficam armazenados</h4>
      <p>Os dados são armazenados na infraestrutura do <strong>Supabase</strong> (banco de dados PostgreSQL) e o app é hospedado na <strong>Vercel</strong>. O acesso é protegido por autenticação individual e por políticas de isolamento (RLS), de modo que cada usuário só acessa os próprios dados. A conexão é criptografada (HTTPS).</p>

      <h4>6. Compartilhamento</h4>
      <p>Não há compartilhamento com terceiros, exceto os provedores de infraestrutura citados (operadores), estritamente para armazenar e servir o aplicativo.</p>

      <h4>7. Seus direitos (LGPD)</h4>
      <p>Você pode, a qualquer momento:</p>
      <ul>
        <li>Acessar e corrigir seus dados dentro do próprio app.</li>
        <li>Excluir lançamentos individualmente.</li>
        <li><strong>Excluir sua conta e todos os dados</strong> pela opção "Minha conta" na barra lateral — a remoção é permanente e imediata.</li>
        <li>Solicitar informações pelo e-mail de contato acima.</li>
      </ul>

      <h4>8. Retenção</h4>
      <p>Seus dados são mantidos enquanto a conta existir. Ao excluir a conta, os dados são apagados de forma permanente.</p>

      <h4>9. Segurança</h4>
      <p>Adotamos medidas como autenticação por senha, isolamento por usuário (RLS) e tráfego criptografado (HTTPS). Nenhum sistema é 100% infalível, mas trabalhamos para proteger suas informações.</p>

      <h4>10. Alterações</h4>
      <p>Esta política pode ser atualizada. Mudanças relevantes serão informadas no app.</p>
    </div>
  );
}

export function PrivacyLink({ label = 'Política de Privacidade' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <a href="#" onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}>{label}</a>
      {open && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setOpen(false)}>
          <div className="modal modal-wide legal-modal">
            <div className="legal-head">
              <h3>Política de Privacidade — SingleVault</h3>
              <button className="btn-icon" onClick={() => setOpen(false)}>✕</button>
            </div>
            <div className="legal-body"><PrivacyContent /></div>
            <div className="modal-actions"><button className="btn btn-primary" onClick={() => setOpen(false)}>Fechar</button></div>
          </div>
        </div>
      )}
    </>
  );
}
