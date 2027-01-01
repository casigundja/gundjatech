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

// Identidade limpa do site GundjaTech (#000/#05060F + #E4A318/#F5CA5C + #FFF/#F6F7FB)
const CONTACT_CLEAN_CSS = `<style>
body.pg-contato-gt{
  background:#FFFFFF;
  color:#0B1020;
}
body.pg-contato-gt .ct-topo{
  background:radial-gradient(60% 55% at 80% 15%,rgba(228,163,24,.22),transparent 65%),linear-gradient(165deg,#000000 0%,#05060F 72%,#140E02 100%)!important;
  color:#FFFFFF!important;
  padding:132px 0 84px!important;
}
body.pg-contato-gt .ct-kicker{
  color:#E4A318!important;
  font-size:12px;
  font-weight:800;
  letter-spacing:.08em;
  text-transform:uppercase;
  margin-bottom:14px;
}
body.pg-contato-gt .hm-contato-txt h1{color:#FFFFFF!important}
body.pg-contato-gt .hm-contato-txt h1 em{color:#E4A318!important}
body.pg-contato-gt .hm-contato-txt>p{color:#C9CCE0!important;font-size:15px;line-height:1.65;max-width:440px}

body.pg-contato-gt .hm-contato-canais{display:grid;gap:10px;margin-top:26px;max-width:420px}
body.pg-contato-gt .hm-contato-canais a{
  background:rgba(255,255,255,.04)!important;
  border:1px solid rgba(255,255,255,.12)!important;
  color:#FFFFFF!important;
  border-radius:14px!important;
  padding:13px 16px!important;
  transition:border-color .18s,background .18s
}
body.pg-contato-gt .hm-contato-canais a:hover{
  border-color:#E4A318!important;
  background:rgba(228,163,24,.10)!important;
  color:#FFFFFF!important;
}
body.pg-contato-gt .hm-contato-canais a small{color:#A9B1CC!important;font-weight:600}
body.pg-contato-gt .hm-contato-canais a svg{color:#E4A318!important}
body.pg-contato-gt .hm-contato-canais a.ct-whats-destaque{
  background:rgba(37,211,102,.10)!important;
  border-color:rgba(37,211,102,.36)!important;
}
body.pg-contato-gt .hm-contato-canais a.ct-whats-destaque svg{color:#25D366!important}

body.pg-contato-gt .hm-form{
  background:rgba(11,12,24,.84)!important;
  border:1px solid rgba(255,255,255,.12)!important;
  border-radius:20px!important;
  padding:28px!important;
  box-shadow:0 24px 56px rgba(0,0,0,.45)!important;
}
body.pg-contato-gt .hm-form .campo{color:#D4D8E8!important;font-weight:600;font-size:13px}
body.pg-contato-gt .hm-form input,body.pg-contato-gt .hm-form textarea,body.pg-contato-gt .hm-form select{
  background:rgba(255,255,255,.05)!important;
  border:1px solid rgba(255,255,255,.14)!important;
  color:#FFFFFF!important;
  border-radius:11px!important;
}
body.pg-contato-gt .hm-form select{min-height:46px;padding:0 14px;width:100%;font-size:14px;cursor:pointer}
body.pg-contato-gt .hm-form select option{background:#0B0D18;color:#FFFFFF}
body.pg-contato-gt .hm-form input::placeholder,body.pg-contato-gt .hm-form textarea::placeholder{color:#8E93B0!important}
body.pg-contato-gt .hm-form input:focus,body.pg-contato-gt .hm-form textarea:focus,body.pg-contato-gt .hm-form select:focus{
  border-color:#E4A318!important;
  box-shadow:0 0 0 3px rgba(228,163,24,.15)!important;
  outline:none;
}
body.pg-contato-gt .hm-form button[type="submit"].btn{
  background:#E4A318!important;
  color:#05060F!important;
  font-weight:800!important;
}
body.pg-contato-gt .hm-form button[type="submit"].btn:hover{background:#F5CA5C!important}
body.pg-contato-gt .hm-lgpd{color:#8E93B0!important}
body.pg-contato-gt .hm-form .ok{background:#0B0D18!important;border:1px solid #E4A318!important;border-radius:14px;padding:20px}
body.pg-contato-gt .hm-form .ok h3{color:#F5CA5C!important}
body.pg-contato-gt .hm-form .ok p{color:#E4E8F2!important}

.ct-protocol-box{margin-top:14px;padding:12px 14px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(228,163,24,.35);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.ct-protocol-box code{font-size:14px;font-weight:800;color:#F5CA5C;letter-spacing:.04em}
.ct-protocol-box a{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;background:#E4A318;color:#05060F!important;font-size:12px;font-weight:800;text-decoration:none!important}

/* Faixa inferior minimalista sem repetição */
.ct-info-strip{background:#F6F7FB;padding:56px 0;border-top:1px solid #E4E8F2}
.ct-info-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}
.ct-info-item{padding:22px 24px;border-radius:16px;background:#FFFFFF;border:1px solid #E4E8F2}
.ct-info-item small{display:block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#B87A0B;margin-bottom:6px}
.ct-info-item strong{display:block;font-size:15.5px;font-weight:800;color:#0B1020;margin-bottom:6px}
.ct-info-item p{margin:0;font-size:13.5px;line-height:1.55;color:#5A6175}
.ct-info-item a{color:#0B1020;font-weight:700;text-decoration:none;border-bottom:1px solid rgba(228,163,24,.6)}
.ct-info-item a:hover{color:#B87A0B}

@media (max-width:860px){
  .ct-info-grid{grid-template-columns:1fr;gap:14px}
  body.pg-contato-gt .ct-topo{padding:108px 0 56px!important}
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
      <p class="ct-kicker">Contato</p>
      <h1 id="contato-titulo">Como podemos <em>ajudar?</em></h1>
      <p>Fale connosco sobre sites, sistemas, cibersegurança ou <strong>Negomil ERP</strong>. Retornamos em até 4 horas úteis.</p>

      <ul class="hm-contato-canais">
        <li>
          <a class="ct-whats-destaque" href="${waAngolaHref}" target="_blank" rel="noopener noreferrer">
            <svg><use href="#i-whats"/></svg>
            <span><small>WhatsApp Angola · Negomil ERP &amp; TI</small>${ANGOLA_WA_DISPLAY}</span>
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
            <span><small>E-mail</small>${GLOBAL_EMAIL}</span>
          </a>
        </li>
      </ul>
    </div>

    <form id="gt-contact-form" action="/contato" method="POST" class="form hm-form js-form${hasSubmitted ? ' enviado' : ''}" novalidate>
      ${errorBanner}
      <label class="campo cheio">Assunto*
        <select name="assunto" required>
          <option value="Criação de Site / Plataforma Web">Criação de Site / Plataforma Web</option>
          <option value="Negomil ERP &amp; Faturação Eletrónica">Negomil ERP &amp; Faturação Eletrónica</option>
          <option value="Consultoria &amp; Suporte Técnico TI">Consultoria &amp; Suporte Técnico em Informática</option>
          <option value="Cibersegurança &amp; Operação de Sites">Cibersegurança &amp; Operação de Sites</option>
          <option value="Outro Assunto">Outro Assunto</option>
        </select>
      </label>
      <label class="campo">Nome*<input type="text" name="nome" autocomplete="name" required></label>
      <label class="campo">E-mail*<input type="email" name="email" autocomplete="email" required></label>
      <label class="campo">WhatsApp*<input type="tel" name="telefone" autocomplete="tel" placeholder="+244 / +55" required></label>
      <label class="campo">Empresa<input type="text" name="empresa" autocomplete="organization"></label>
      <label class="campo cheio">Mensagem*<textarea name="mensagem" rows="3" placeholder="Conte brevemente o que precisa" required></textarea></label>
      <input type="hidden" name="origem" value="pagina-contato">
      <div class="cheio hm-form-acoes">
        <button type="submit" class="btn">Enviar mensagem <svg><use href="#i-seta"/></svg></button>
      </div>
      <p class="cheio hm-lgpd">Seus dados são usados apenas para responder ao seu contacto.</p>
      <div class="ok" role="status"${hasSubmitted ? ' style="display:block"' : ''}>
        <h3>Mensagem recebida!</h3>
        <p>Retornamos em até 4 horas úteis.</p>
        <div id="gt-contact-proto-wrap" class="ct-protocol-box"${hasSubmitted ? '' : ' hidden'}>
          <div><small style="display:block;font-size:11px;color:#A9B1CC">Protocolo</small><code id="gt-contact-proto-code">${safeProto}</code></div>
          <a id="gt-contact-proto-link" href="/acompanhar-solicitacao${hasSubmitted ? `?protocol=${encodeURIComponent(opts.submittedProtocol || '')}` : ''}">Acompanhar →</a>
        </div>
      </div>
    </form>
  </div>
</section>

<section class="ct-info-strip" id="canais" aria-label="Informações de atendimento">
  <div class="container ct-info-grid">
    <div class="ct-info-item">
      <small>Angola · Base Operacional</small>
      <strong>${ANGOLA_BASE}</strong>
      <p>Consultoria Negomil ERP e suporte técnico: <a href="mailto:${ANGOLA_EMAIL}">${ANGOLA_EMAIL}</a></p>
    </div>
    <div class="ct-info-item">
      <small>Atendimento</small>
      <strong>Segunda a Sexta, 08h–18h</strong>
      <p>Presencial em Luanda e remoto para Angola, Brasil, Portugal e África do Sul.</p>
    </div>
    <div class="ct-info-item">
      <small>Acompanhamento</small>
      <strong>Já tem um protocolo?</strong>
      <p><a href="/acompanhar-solicitacao">Consultar status do pedido →</a> ou <a href="/solicitar-servico">abrir briefing detalhado</a>.</p>
    </div>
  </div>
</section>`;

    return renderContactLayoutShell({
        title: 'Contato | GundjaTech: Angola, Brasil, WhatsApp e E-mail',
        description:
            'Fale com a GundjaTech pelo WhatsApp Angola (+244 935 229 296), Brasil (+55 19 95324-8420), e-mail ou formulário. Retorno em até 4 horas úteis.',
        url: `${cleanBase}/contato`,
        user: opts.user,
        mainHtml,
        extraHeadHtml: CONTACT_CLEAN_CSS,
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
