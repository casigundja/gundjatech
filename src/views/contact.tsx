import { renderContactLayoutShell, type PublicAuthUser } from './public-blade-templates';

const ANGOLA_WA_DIGITS = '244935229296';
const ANGOLA_WA_DISPLAY = '+244 935 229 296';
const ANGOLA_EMAIL = 'josegundja@hotmail.com';
const ANGOLA_BASE = 'Cacuaco / Vidrul — Luanda, Angola';

const BRASIL_WA_DIGITS = '5519953248420';
const BRASIL_WA_DISPLAY = '+55 (19) 95324-8420';
const GLOBAL_EMAIL = 'contato@gundjatech.com';

function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

const CONTACT_PALETA3_CSS = `<style>
body.pg-contato-gt{
  --azul:#F2C230;
  --eletrico:#E0B020;
  --marinho:#063B5C;
  --ciano:#16749A;
  --roxo-fundo:#042840;
  --cinza:#E7F0F5;
  --texto:#063B5C;
  --suave:#2E5168;
  --borda:#CFE0EA;
  background:#E7F0F5;
  color:#063B5C;
}
body.pg-contato-gt .topo-fixo.rolou{background:rgba(6,59,92,.96)!important;border-bottom:1px solid rgba(242,194,48,.22)!important;backdrop-filter:blur(14px)}
body.pg-contato-gt .dock{background:rgba(6,59,92,.94)!important;border:1px solid rgba(242,194,48,.24)!important}
body.pg-contato-gt .dock .destaque{background:#F2C230!important;color:#063B5C!important;font-weight:800!important}
body.pg-contato-gt .menu-mais{background:#063B5C!important;border:1px solid rgba(242,194,48,.28)!important}
body.pg-contato-gt .rodape{background:#042840!important}

body.pg-contato-gt .ct-topo{
  background:radial-gradient(65% 60% at 80% 18%,rgba(22,116,154,.42),transparent 65%),radial-gradient(45% 45% at 10% 90%,rgba(242,194,48,.14),transparent 65%),linear-gradient(160deg,#031E30 0%,#063B5C 58%,#042840 100%)!important;
  color:#FFFFFF!important;
  padding:132px 0 84px!important;
}
body.pg-contato-gt .ct-kicker{
  display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;
  background:rgba(242,194,48,.14);border:1px solid rgba(242,194,48,.42);
  color:#F2C230!important;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;margin-bottom:16px
}
body.pg-contato-gt .hm-contato-txt h1{color:#FFFFFF!important}
body.pg-contato-gt .hm-contato-txt h1 em{color:#F2C230!important}
body.pg-contato-gt .hm-contato-txt>p{color:#E7F0F5!important;font-size:15.5px;line-height:1.65}

.ct-sla-pills{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 22px}
.ct-sla-pills span{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:rgba(231,240,245,.08);border:1px solid rgba(231,240,245,.18);color:#E7F0F5;font-size:12px;font-weight:700}
.ct-sla-pills b{color:#F2C230}

body.pg-contato-gt .hm-contato-canais{display:grid;gap:12px;margin-top:18px}
body.pg-contato-gt .hm-contato-canais a{
  background:rgba(3,30,48,.58)!important;border:1px solid rgba(231,240,245,.16)!important;
  color:#FFFFFF!important;border-radius:16px!important;padding:14px 16px!important;transition:border-color .18s,background .18s,transform .18s
}
body.pg-contato-gt .hm-contato-canais a:hover{border-color:#F2C230!important;background:rgba(22,116,154,.28)!important;color:#FFFFFF!important;transform:translateY(-2px)}
body.pg-contato-gt .hm-contato-canais a small{color:#F2C230!important;font-weight:700}
body.pg-contato-gt .hm-contato-canais a svg{color:#F2C230!important}
body.pg-contato-gt .hm-contato-canais a.ct-whats-destaque{background:rgba(37,211,102,.14)!important;border-color:rgba(37,211,102,.46)!important}
body.pg-contato-gt .hm-contato-canais a.ct-whats-destaque svg{color:#25D366!important}
body.pg-contato-gt .hm-contato-canais a.ct-whats-destaque:hover{background:rgba(37,211,102,.24)!important;border-color:#25D366!important}

body.pg-contato-gt .hm-form{
  background:rgba(3,30,48,.62)!important;border:1px solid rgba(242,194,48,.28)!important;
  border-radius:22px!important;padding:28px!important;backdrop-filter:blur(10px);
  box-shadow:0 24px 56px rgba(2,18,30,.42)!important
}
body.pg-contato-gt .hm-form .campo{color:#E7F0F5!important;font-weight:700}
body.pg-contato-gt .hm-form input,body.pg-contato-gt .hm-form textarea,body.pg-contato-gt .hm-form select{
  background:rgba(6,59,92,.74)!important;border:1px solid rgba(231,240,245,.18)!important;
  color:#FFFFFF!important;border-radius:12px!important
}
body.pg-contato-gt .hm-form select{min-height:48px;padding:0 14px;width:100%;font-size:14px;cursor:pointer}
body.pg-contato-gt .hm-form select option{background:#063B5C;color:#FFFFFF}
body.pg-contato-gt .hm-form input::placeholder,body.pg-contato-gt .hm-form textarea::placeholder{color:#A9C7D9!important}
body.pg-contato-gt .hm-form input:focus,body.pg-contato-gt .hm-form textarea:focus,body.pg-contato-gt .hm-form select:focus{
  border-color:#F2C230!important;box-shadow:0 0 0 3px rgba(242,194,48,.16)!important;outline:none
}
body.pg-contato-gt .hm-form button[type="submit"].btn{
  background:#F2C230!important;color:#063B5C!important;font-weight:800!important;
  box-shadow:0 10px 26px rgba(242,194,48,.3)!important
}
body.pg-contato-gt .hm-form button[type="submit"].btn:hover{background:#E0B020!important}
body.pg-contato-gt .hm-lgpd{color:#B8D2E2!important}
body.pg-contato-gt .hm-anexo{color:#E7F0F5!important;border-color:rgba(231,240,245,.25)!important}
body.pg-contato-gt .hm-form .ok{background:rgba(6,59,92,.92)!important;border:1px solid #F2C230!important;border-radius:16px;padding:20px}
body.pg-contato-gt .hm-form .ok h3{color:#F2C230!important}
body.pg-contato-gt .hm-form .ok p{color:#E7F0F5!important}

.ct-protocol-box{margin-top:14px;padding:12px 16px;border-radius:12px;background:rgba(3,30,48,.75);border:1px solid rgba(242,194,48,.4);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.ct-protocol-box code{font-size:15px;font-weight:800;color:#F2C230;letter-spacing:.04em}
.ct-protocol-box a{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;background:#F2C230;color:#063B5C!important;font-size:12.5px;font-weight:800;text-decoration:none!important}
.ct-protocol-box a:hover{background:#E0B020}

/* Seção Canais & Atendimento em Gelo #E7F0F5 */
body.pg-contato-gt .ct-canais{background:#E7F0F5!important;padding:76px 0!important}
body.pg-contato-gt .ct-canais .garantias-topo h2{color:#063B5C!important}
body.pg-contato-gt .ct-canais .garantias-topo h2 em{color:#16749A!important}
body.pg-contato-gt .ct-canais .garantias-topo p{color:#2E5168!important;max-width:680px}

.ct-canais-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:32px}
.ct-canal-card{display:flex;flex-direction:column;gap:10px;padding:26px;border-radius:20px;background:#FFFFFF;border:1px solid #CFE0EA;box-shadow:0 12px 30px rgba(6,59,92,.07);transition:transform .2s,border-color .2s,box-shadow .2s}
.ct-canal-card:hover{transform:translateY(-3px);border-color:#16749A;box-shadow:0 18px 36px rgba(6,59,92,.12)}
.ct-canal-card--destaque{background:linear-gradient(155deg,#063B5C 0%,#0B4D75 100%);border-color:rgba(242,194,48,.42);color:#FFFFFF}
.ct-canal-badge{display:inline-flex;align-items:center;width:max-content;padding:4px 11px;border-radius:999px;background:#E7F0F5;color:#16749A;font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase}
.ct-canal-card--destaque .ct-canal-badge{background:rgba(242,194,48,.16);color:#F2C230;border:1px solid rgba(242,194,48,.38)}
.ct-canal-card h3{margin:2px 0 0;font-size:19px;font-weight:800;color:#063B5C}
.ct-canal-card--destaque h3{color:#FFFFFF}
.ct-canal-card p{margin:0;font-size:14px;line-height:1.58;color:#2E5168;flex:1}
.ct-canal-card--destaque p{color:#E7F0F5}
.ct-canal-links{display:flex;flex-wrap:wrap;gap:10px;padding-top:12px;border-top:1px solid #E2ECF2;margin-top:4px}
.ct-canal-card--destaque .ct-canal-links{border-top-color:rgba(231,240,245,.16)}
.ct-canal-link{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:10px;background:#E7F0F5;color:#063B5C!important;font-size:13px;font-weight:800;text-decoration:none!important;transition:background .18s,color .18s}
.ct-canal-link:hover{background:#063B5C;color:#F2C230!important}
.ct-canal-link--pri{background:#F2C230;color:#063B5C!important}
.ct-canal-link--pri:hover{background:#E0B020;color:#063B5C!important}

.ct-horario-bar{margin-top:24px;padding:18px 22px;border-radius:16px;background:#FFFFFF;border:1px solid #CFE0EA;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;font-size:13.5px;color:#2E5168}
.ct-horario-bar strong{color:#063B5C}
.ct-horario-bar a{color:#16749A;font-weight:800}

/* Mini-FAQ na Paleta 3 */
.ct-faq-sec{background:#FFFFFF;padding:72px 0}
.ct-faq-sec h2{color:#063B5C;text-align:center;margin-bottom:30px}
.ct-faq-sec h2 em{color:#16749A}
body.pg-contato-gt .ct-faq-sec .faq-lista details{background:#F6FAFC;border:1px solid #CFE0EA;border-radius:14px}
body.pg-contato-gt .ct-faq-sec .faq-lista summary{color:#063B5C}
body.pg-contato-gt .ct-faq-sec .faq-lista details p{color:#2E5168}

@media (max-width:860px){
  .ct-canais-grid{grid-template-columns:1fr}
  body.pg-contato-gt .ct-topo{padding:110px 0 60px!important}
  body.pg-contato-gt .hm-form{padding:20px!important}
}
</style>`;

const CONTACT_PROTOCOL_SCRIPT = `<script>
(function(){
  var form=document.getElementById('gt-contact-form');
  if(!form)return;
  var protoWrap=document.getElementById('gt-contact-proto-wrap');
  var protoCode=document.getElementById('gt-contact-proto-code');
  var protoLink=document.getElementById('gt-contact-proto-link');
  var origSend=window.SNP_enviaLead;
  if(typeof origSend==='function'){
    window.SNP_enviaLead=function(payload){
      return Promise.resolve(origSend(payload)).then(function(res){
        if(res&&res.protocol&&protoWrap&&protoCode&&protoLink){
          protoCode.textContent=res.protocol;
          protoLink.setAttribute('href','/acompanhar-solicitacao?protocol='+encodeURIComponent(res.protocol));
          protoWrap.hidden=false;
        }
        return res;
      });
    };
  }
})();
</script>`;

export function renderContactPageHtml(opts: {
    appUrl: string;
    user?: PublicAuthUser | null;
    submittedProtocol?: string | null;
    errorMessage?: string | null;
}): string {
    const cleanBase = opts.appUrl.replace(/\/+$/, '');
    const waAngolaHref = `https://wa.me/${ANGOLA_WA_DIGITS}?text=${encodeURIComponent(
        'Olá equipe GundjaTech Angola! Gostaria de falar sobre Negomil ERP ou serviços de tecnologia.'
    )}`;
    const waBrasilHref = `https://wa.me/${BRASIL_WA_DIGITS}?text=${encodeURIComponent(
        'Olá equipe GundjaTech! Gostaria de falar sobre um projeto digital.'
    )}`;

    const hasSubmitted = Boolean(opts.submittedProtocol);
    const safeProto = opts.submittedProtocol ? escapeHtml(opts.submittedProtocol) : '';
    const errorBanner = opts.errorMessage
        ? `<div class="cheio" role="alert" style="background:rgba(242,46,62,.16);border:1px solid rgba(242,46,62,.45);color:#FFFFFF;padding:12px 14px;border-radius:12px;font-size:13px">${escapeHtml(opts.errorMessage)}</div>`
        : '';

    const mainHtml = `
<section class="hm-contato ct-topo" id="contato" aria-labelledby="contato-titulo">
  <div class="container hm-contato-grid">
    <div class="hm-contato-txt">
      <p class="ct-kicker">Atendimento GundjaTech • Angola, Brasil &amp; Internacional</p>
      <h1 id="contato-titulo">Como podemos <em>ajudar?</em></h1>
      <p>Conte o que a sua empresa precisa — seja um site de alta performance, sistema sob medida, cibersegurança ou implementação do <strong>Negomil ERP</strong>. Respondemos em até <strong>4 horas úteis</strong>.</p>

      <div class="ct-sla-pills">
        <span><b>Até 4h úteis</b> de resposta</span>
        <span><b>Protocolo</b> imediato</span>
        <span>Presencial em <b>Luanda</b> &amp; remoto</span>
      </div>

      <ul class="hm-contato-canais">
        <li>
          <a class="ct-whats-destaque" href="${waAngolaHref}" target="_blank" rel="noopener noreferrer">
            <svg><use href="#i-whats"/></svg>
            <span><small>WhatsApp Angola · Negomil ERP &amp; Suporte TI</small>${ANGOLA_WA_DISPLAY}</span>
          </a>
        </li>
        <li>
          <a href="${waBrasilHref}" target="_blank" rel="noopener noreferrer">
            <svg><use href="#i-whats"/></svg>
            <span><small>WhatsApp Brasil &amp; Projetos Web</small>${BRASIL_WA_DISPLAY}</span>
          </a>
        </li>
        <li>
          <a href="mailto:${GLOBAL_EMAIL}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
            <span><small>E-mail Comercial</small>${GLOBAL_EMAIL}</span>
          </a>
        </li>
      </ul>
    </div>

    <form id="gt-contact-form" action="/contato" method="POST" class="form hm-form js-form${hasSubmitted ? ' enviado' : ''}" novalidate>
      ${errorBanner}
      <label class="campo cheio">Assunto / Serviço*
        <select name="assunto" required>
          <option value="Criação de Site / Plataforma Web">Criação de Site / Plataforma Web</option>
          <option value="Negomil ERP &amp; Faturação Eletrónica">Negomil ERP &amp; Faturação Eletrónica (Sob consulta)</option>
          <option value="Consultoria &amp; Suporte Técnico TI">Consultoria &amp; Suporte Técnico em Informática</option>
          <option value="Cibersegurança &amp; Operação de Sites">Cibersegurança &amp; Operação de Sites</option>
          <option value="Parceria / Outro Assunto">Parceria / Outro Assunto</option>
        </select>
      </label>
      <label class="campo">Nome*<input type="text" name="nome" autocomplete="name" placeholder="Seu nome completo" required></label>
      <label class="campo">E-mail*<input type="email" name="email" autocomplete="email" placeholder="voce@empresa.com" required></label>
      <label class="campo">WhatsApp / Telefone*<input type="tel" name="telefone" autocomplete="tel" placeholder="+244 9xx xxx xxx ou +55..." required></label>
      <label class="campo">Empresa<input type="text" name="empresa" autocomplete="organization" placeholder="Nome da sua empresa"></label>
      <label class="campo cheio">Site atual (opcional)<input type="text" name="site" inputmode="url" placeholder="www.suaempresa.com"></label>
      <label class="campo cheio">Mensagem*<textarea name="mensagem" rows="4" placeholder="Conte brevemente o que precisa (ex.: módulos Negomil ERP, novo site, suporte...)" required></textarea></label>
      <input type="hidden" name="origem" value="pagina-contato">
      <div class="cheio hm-form-acoes">
        <label class="hm-anexo"><input type="file" name="arquivo" class="js-anexo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/></svg><span class="js-anexo-nome">Anexar arquivo</span></label>
        <button type="submit" class="btn">Enviar mensagem <svg><use href="#i-seta"/></svg></button>
      </div>
      <p class="cheio hm-lgpd">Seus dados são usados exclusivamente para responder ao seu contacto com segurança e sigilo.</p>
      <div class="ok" role="status"${hasSubmitted ? ' style="display:block"' : ''}>
        <h3>Mensagem recebida com sucesso!</h3>
        <p>Um especialista da GundjaTech analisa o seu pedido e responde em até 4 horas úteis.</p>
        <div id="gt-contact-proto-wrap" class="ct-protocol-box"${hasSubmitted ? '' : ' hidden'}>
          <div><small style="display:block;font-size:11px;color:#B8D2E2">Protocolo de atendimento</small><code id="gt-contact-proto-code">${safeProto}</code></div>
          <a id="gt-contact-proto-link" href="/acompanhar-solicitacao${hasSubmitted ? `?protocol=${encodeURIComponent(opts.submittedProtocol || '')}` : ''}">Acompanhar solicitação →</a>
        </div>
      </div>
    </form>
  </div>
</section>

<section class="garantias ct-canais" id="canais" aria-labelledby="canais-titulo">
  <div class="container">
    <div class="garantias-topo">
      <h2 id="canais-titulo">Canais diretos da <em>GundjaTech</em></h2>
      <p>Atendemos empresas em <strong>Angola, Brasil, Portugal, África do Sul</strong> e outros países, com suporte presencial em Luanda e operação remota especializada.</p>
    </div>

    <div class="ct-canais-grid">
      <article class="ct-canal-card ct-canal-card--destaque">
        <span class="ct-canal-badge">Angola · Negomil ERP &amp; TI</span>
        <h3>Consultoria ERP &amp; Suporte em Luanda</h3>
        <p>Instalação, ativação de módulos, formação de equipas e suporte técnico do Negomil ERP (V7.1) e consultoria em informática.<br><strong>Base:</strong> ${ANGOLA_BASE}</p>
        <div class="ct-canal-links">
          <a class="ct-canal-link ct-canal-link--pri" href="${waAngolaHref}" target="_blank" rel="noopener noreferrer">WhatsApp ${ANGOLA_WA_DISPLAY}</a>
          <a class="ct-canal-link" href="mailto:${ANGOLA_EMAIL}">${ANGOLA_EMAIL}</a>
        </div>
      </article>

      <article class="ct-canal-card">
        <span class="ct-canal-badge">Brasil &amp; Internacional · Web</span>
        <h3>Sites, Plataformas &amp; Cibersegurança</h3>
        <p>Projetos sob medida de alta conversão, portais corporativos, e-commerce, operação em nuvem e blindagem GundjaTech Web Security.</p>
        <div class="ct-canal-links">
          <a class="ct-canal-link ct-canal-link--pri" href="${waBrasilHref}" target="_blank" rel="noopener noreferrer">WhatsApp ${BRASIL_WA_DISPLAY}</a>
          <a class="ct-canal-link" href="mailto:${GLOBAL_EMAIL}">${GLOBAL_EMAIL}</a>
        </div>
      </article>

      <article class="ct-canal-card">
        <span class="ct-canal-badge">Orçamento Estruturado</span>
        <h3>Solicitar Serviço com Briefing</h3>
        <p>Quer escolher o serviço ou marcar os módulos do Negomil ERP e já sair com protocolo oficial para acompanhamento?</p>
        <div class="ct-canal-links">
          <a class="ct-canal-link ct-canal-link--pri" href="/solicitar-servico">Abrir solicitação →</a>
          <a class="ct-canal-link" href="/negomil-erp">Ver página Negomil ERP</a>
        </div>
      </article>

      <article class="ct-canal-card">
        <span class="ct-canal-badge">Clientes &amp; Protocolos</span>
        <h3>Acompanhar Pedido ou Portal</h3>
        <p>Já tem um código de protocolo (<code>GNDJ-...</code>) ou conta ativa no Portal do Cliente? Acompanhe o andamento em tempo real.</p>
        <div class="ct-canal-links">
          <a class="ct-canal-link ct-canal-link--pri" href="/acompanhar-solicitacao">Acompanhar protocolo</a>
          <a class="ct-canal-link" href="/login">Entrar no Portal</a>
        </div>
      </article>
    </div>

    <div class="ct-horario-bar">
      <div><strong>Horário comercial:</strong> Segunda a Sexta, 08h–18h (WAT Luanda / BRT Brasília) · <strong>SLA de retorno:</strong> até 4 horas úteis.</div>
      <div>Quer conhecer a nossa equipa? Veja <a href="/sobre">Sobre a GundjaTech →</a></div>
    </div>
  </div>
</section>

<section class="ct-faq-sec" id="faq-contato" aria-labelledby="faq-contato-titulo">
  <div class="container">
    <h2 id="faq-contato-titulo">Dúvidas rápidas sobre <em>atendimento</em></h2>
    <div class="faq-lista" style="text-align:left">
      <details open>
        <summary>Qual é o prazo de resposta após enviar o formulário?</summary>
        <p>Um especialista ou diretor da GundjaTech analisa o seu pedido e responde em até 4 horas úteis. Se precisar de retorno imediato, pode chamar diretamente pelo WhatsApp de Angola (${ANGOLA_WA_DISPLAY}) ou Brasil (${BRASIL_WA_DISPLAY}).</p>
      </details>
      <details>
        <summary>Vocês atendem presencialmente em Angola e também à distância?</summary>
        <p>Sim. Temos base operacional em Cacuaco / Vidrul (Luanda, Angola) para atendimento presencial em consultoria de informática e Negomil ERP, e atendemos remotamente empresas em Angola, Brasil, Portugal, África do Sul e outros países.</p>
      </details>
      <details>
        <summary>Como acompanho o protocolo do meu pedido?</summary>
        <p>Assim que envia uma solicitação pelo site, recebe um código de protocolo. Basta inseri-lo em <a href="/acompanhar-solicitacao">/acompanhar-solicitacao</a> para ver o status atualizado em tempo real.</p>
      </details>
      <details>
        <summary>Como solicitar proposta para o Negomil ERP?</summary>
        <p>Pode escolher os módulos desejados diretamente em <a href="/negomil-erp">/negomil-erp</a> ou enviar o formulário acima selecionando o assunto <strong>Negomil ERP &amp; Faturação Eletrónica</strong>. Todos os planos são sob consulta.</p>
      </details>
    </div>
  </div>
</section>`;

    return renderContactLayoutShell({
        title: 'Contato | GundjaTech: Angola, Brasil, WhatsApp e E-mail',
        description:
            'Fale com a GundjaTech em Angola (+244 935 229 296), Brasil (+55 19 95324-8420), por e-mail ou pelo formulário oficial com protocolo. Retorno em até 4 horas úteis.',
        url: `${cleanBase}/contato`,
        user: opts.user,
        mainHtml,
        extraHeadHtml: CONTACT_PALETA3_CSS,
        extraBodyEndHtml: CONTACT_PROTOCOL_SCRIPT,
        jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'ContactPage',
            url: `${cleanBase}/contato`,
            name: 'Contato da GundjaTech',
            inLanguage: 'pt-BR',
            about: { '@id': '/#organizacao' }
        }
    });
}
