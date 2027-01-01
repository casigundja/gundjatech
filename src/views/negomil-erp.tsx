import { renderPublicLayoutShell, type PublicAuthUser } from './public-blade-templates';

export interface NegomilErpModule {
    slug: string;
    name: string;
    tagline: string;
    description: string;
    iconSvg: string;
}

export const NEGOMIL_ERP_MODULES: NegomilErpModule[] = [
    {
        slug: 'comercial',
        name: 'Comercial',
        tagline: 'Vendas, compras e operações',
        description: 'Registe vendas, controle compras, acompanhe transações e gira todas as operações comerciais numa única plataforma.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>'
    },
    {
        slug: 'hoteleiro',
        name: 'Hoteleiro',
        tagline: 'Gestão completa de hospedagem',
        description: 'Administre reservas, check-in/check-out de hóspedes, ocupação de quartos e operações diárias do hotel.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14"/><path d="M3 16h18"/><path d="M7 12h4v4H7z"/><path d="M13 12h4v4h-4z"/></svg>'
    },
    {
        slug: 'recursos-humanos',
        name: 'Recursos Humanos',
        tagline: 'Gestão de pessoal e salários',
        description: 'Registo completo de funcionários, gestão de equipas, assiduidade e processamento salarial organizado.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
    },
    {
        slug: 'contabilidade',
        name: 'Contabilidade',
        tagline: 'Controlo financeiro e relatórios',
        description: 'Acompanhe receitas, despesas, movimentações financeiras e emita relatórios contabilísticos com clareza.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="10" y2="11"/><line x1="14" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="10" y2="15"/><line x1="14" y1="15" x2="16" y2="15"/><line x1="8" y1="19" x2="16" y2="19"/></svg>'
    },
    {
        slug: 'restaurante-bar',
        name: 'Restaurante e Bar',
        tagline: 'Mesas, consumo e faturação',
        description: 'Registe pedidos por mesa, controle consumos em tempo real e emita faturas rápidas no balcão ou sala.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>'
    },
    {
        slug: 'hospital',
        name: 'Hospital',
        tagline: 'Pacientes e serviços de saúde',
        description: 'Organize fichas de pacientes, atendimentos, consultas e serviços clínicos ou hospitalares com rigor.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>'
    },
    {
        slug: 'escolar',
        name: 'Escolar',
        tagline: 'Gestão académica e administrativa',
        description: 'Gira alunos, matrículas, informações académicas, propinas e atividades administrativas escolares.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'
    },
    {
        slug: 'igreja',
        name: 'Igreja',
        tagline: 'Membros, contribuições e agenda',
        description: 'Mantenha registos de membros, controle contribuições e organize cultos, eventos e atividades da congregação.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v6"/><path d="M9 5h6"/><path d="M4 22V12l8-4 8 4v10"/><path d="M10 22v-5a2 2 0 0 1 4 0v5"/></svg>'
    },
    {
        slug: 'armazem',
        name: 'Armazém',
        tagline: 'Controlo de stock e inventário',
        description: 'Acompanhe entradas e saídas de mercadorias, quantidades disponíveis em tempo real e inventários periódicos.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/><rect x="6" y="10" width="12" height="12"/></svg>'
    }
];

const ANGOLA_WA_DIGITS = '244935229296';
const ANGOLA_WA_DISPLAY = '+244 935 229 296';
const ERP_CONTACT_EMAIL = 'josegundja@hotmail.com';
const ERP_LOCATION = 'Cacuaco / Vidrul — Luanda, Angola';

const NEGOMIL_PAGE_STYLES = `<style>
.gt-erp-hero{position:relative;padding:128px 0 72px;background:radial-gradient(circle at 80% 18%,rgba(22,116,154,.38),transparent 46%),radial-gradient(circle at 12% 85%,rgba(242,194,48,.14),transparent 42%),linear-gradient(160deg,#032033 0%,#063B5C 58%,#042840 100%);color:#FFFFFF;overflow:hidden}
.gt-erp-grid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.85fr);gap:40px;align-items:center}
.gt-erp-kicker{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:rgba(242,194,48,.14);border:1px solid rgba(242,194,48,.42);color:#F2C230;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;margin-bottom:18px}
.gt-erp-hero h1{margin:0;font-size:clamp(2rem,3.8vw,3.15rem);line-height:1.12;font-weight:900;color:#FFFFFF;letter-spacing:-.02em}
.gt-erp-hero h1 em{font-style:normal;color:#F2C230}
.gt-erp-lead{margin:18px 0 0;font-size:1.05rem;line-height:1.65;color:#E7F0F5;max-width:620px}
.gt-erp-pills{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 28px}
.gt-erp-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(231,240,245,.18);font-size:12.5px;font-weight:700;color:#E7F0F5}
.gt-erp-pill b{color:#F2C230}
.gt-erp-actions{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.gt-erp-cta-primary{display:inline-flex;align-items:center;gap:10px;padding:14px 24px;border-radius:12px;background:#F2C230;color:#063B5C!important;font-size:14.5px;font-weight:800;text-decoration:none!important;box-shadow:0 12px 28px rgba(242,194,48,.28);transition:background .18s,transform .18s}
.gt-erp-cta-primary:hover{background:#E0B020;transform:translateY(-2px)}
.gt-erp-cta-wa{display:inline-flex;align-items:center;gap:9px;padding:14px 22px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.22);color:#FFFFFF!important;font-size:14px;font-weight:700;text-decoration:none!important;transition:border-color .18s,background .18s}
.gt-erp-cta-wa:hover{border-color:#F2C230;background:rgba(242,194,48,.12)}
.gt-erp-seal-card{position:relative;background:linear-gradient(155deg,rgba(255,255,255,.09),rgba(3,32,51,.62));border:1px solid rgba(242,194,48,.35);border-radius:24px;padding:28px;text-align:center;box-shadow:0 24px 50px rgba(0,0,0,.32)}
.gt-erp-seal-img{width:210px;height:210px;object-fit:contain;border-radius:50%;margin:0 auto 18px;display:block;background:#FFFFFF;padding:6px;box-shadow:0 14px 32px rgba(0,0,0,.35)}
.gt-erp-seal-title{margin:0;font-size:17px;font-weight:800;color:#FFFFFF}
.gt-erp-seal-ref{display:inline-block;margin-top:8px;padding:5px 12px;border-radius:999px;background:#F2C230;color:#063B5C;font-size:12px;font-weight:800;letter-spacing:.04em}
.gt-erp-seal-note{margin:14px 0 0;font-size:12px;line-height:1.55;color:#E7F0F5;opacity:.85}

.gt-erp-sec{padding:76px 0}
.gt-erp-sec--light{background:#E7F0F5;color:#063B5C}
.gt-erp-sec--dark{background:#063B5C;color:#FFFFFF}
.gt-erp-sec--white{background:#FFFFFF;color:#063B5C}
.gt-erp-head{max-width:740px;margin-bottom:36px}
.gt-erp-head .kicker{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#16749A;margin-bottom:8px}
.gt-erp-sec--dark .gt-erp-head .kicker{color:#F2C230}
.gt-erp-head h2{margin:0;font-size:clamp(1.65rem,2.8vw,2.35rem);line-height:1.18;font-weight:900}
.gt-erp-head h2 em{font-style:normal;color:#16749A}
.gt-erp-sec--dark .gt-erp-head h2 em{color:#F2C230}
.gt-erp-head p{margin:12px 0 0;font-size:15.5px;line-height:1.6;opacity:.88}

.gt-erp-mod-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.gt-erp-mod-card{position:relative;display:flex;flex-direction:column;gap:10px;padding:22px;border-radius:18px;background:#FFFFFF;border:2px solid #D4E3ED;color:#063B5C;cursor:pointer;text-align:left;transition:transform .18s,border-color .18s,box-shadow .18s;user-select:none}
.gt-erp-mod-card:hover{transform:translateY(-3px);border-color:#16749A;box-shadow:0 14px 28px rgba(6,59,92,.1)}
.gt-erp-mod-card.is-selected{border-color:#F2C230;background:#FFFDF5;box-shadow:0 16px 32px rgba(6,59,92,.14)}
.gt-erp-mod-card input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.gt-erp-mod-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
.gt-erp-mod-ic{width:42px;height:42px;border-radius:12px;background:#E7F0F5;color:#063B5C;display:inline-flex;align-items:center;justify-content:center;transition:background .18s,color .18s}
.gt-erp-mod-ic svg{width:21px;height:21px}
.gt-erp-mod-card.is-selected .gt-erp-mod-ic{background:#F2C230;color:#063B5C}
.gt-erp-mod-check{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:800;color:#16749A;padding:4px 10px;border-radius:999px;background:#E7F0F5}
.gt-erp-mod-card.is-selected .gt-erp-mod-check{background:#063B5C;color:#F2C230}
.gt-erp-mod-card h3{margin:4px 0 0;font-size:18px;font-weight:800;color:#063B5C}
.gt-erp-mod-tag{font-size:12.5px;font-weight:700;color:#16749A;margin:0}
.gt-erp-mod-desc{font-size:13.5px;line-height:1.55;color:#2D4C63;margin:0}

.gt-erp-mod-bar{margin-top:26px;padding:20px 24px;border-radius:18px;background:#063B5C;color:#FFFFFF;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;border:1px solid rgba(242,194,48,.35)}
.gt-erp-mod-bar-txt{font-size:14px;line-height:1.5;color:#E7F0F5}
.gt-erp-mod-bar-txt strong{color:#F2C230}

.gt-erp-srv-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
.gt-erp-srv-card{display:flex;flex-direction:column;gap:12px;padding:24px;border-radius:18px;background:linear-gradient(155deg,#0B4C73 0%,#042A42 100%);border:1px solid rgba(22,116,154,.5);color:#FFFFFF}
.gt-erp-srv-num{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#F2C230}
.gt-erp-srv-card h3{margin:0;font-size:17.5px;font-weight:800;color:#FFFFFF;line-height:1.25}
.gt-erp-srv-card p{margin:0;font-size:13.5px;line-height:1.55;color:#E7F0F5;opacity:.9;flex:1}
.gt-erp-srv-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:14px;border-top:1px solid rgba(231,240,245,.14)}
.gt-erp-srv-price{font-size:12px;font-weight:800;color:#F2C230;background:rgba(242,194,48,.12);border:1px solid rgba(242,194,48,.32);padding:4px 10px;border-radius:999px}
.gt-erp-srv-link{font-size:13px;font-weight:800;color:#FFFFFF!important;text-decoration:none!important}
.gt-erp-srv-link:hover{color:#F2C230!important}

.gt-erp-ben-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px}
.gt-erp-ben-card{padding:20px;border-radius:16px;background:#F7FAFC;border:1px solid #D4E3ED}
.gt-erp-ben-card strong{display:block;font-size:15px;font-weight:800;color:#063B5C;margin-bottom:6px}
.gt-erp-ben-card p{margin:0;font-size:13px;line-height:1.5;color:#2D4C63}

.gt-erp-contact-box{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:28px;padding:34px;border-radius:24px;background:linear-gradient(145deg,#063B5C 0%,#0E5378 100%);color:#FFFFFF;border:1px solid rgba(242,194,48,.35)}
.gt-erp-contact-list{list-style:none;padding:0;margin:0;display:grid;gap:12px}
.gt-erp-contact-list li{display:flex;flex-direction:column;gap:2px;padding:12px 16px;border-radius:14px;background:rgba(3,32,51,.45);border:1px solid rgba(255,255,255,.12)}
.gt-erp-contact-list small{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#F2C230}
.gt-erp-contact-list a,.gt-erp-contact-list span{font-size:15px;font-weight:800;color:#FFFFFF!important;text-decoration:none!important}
.gt-erp-contact-list a:hover{color:#F2C230!important}

@media (max-width:1024px){
  .gt-erp-grid,.gt-erp-contact-box{grid-template-columns:1fr}
  .gt-erp-mod-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .gt-erp-srv-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .gt-erp-ben-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:640px){
  .gt-erp-hero{padding:106px 0 54px}
  .gt-erp-sec{padding:54px 0}
  .gt-erp-mod-grid,.gt-erp-srv-grid,.gt-erp-ben-grid{grid-template-columns:1fr}
  .gt-erp-contact-box{padding:22px 18px}
}
</style>`;

const NEGOMIL_PAGE_SCRIPT = `<script>
(function(){
  var cards=document.querySelectorAll('.gt-erp-mod-card');
  var countEl=document.getElementById('gt-erp-mod-count');
  var listEl=document.getElementById('gt-erp-mod-list');
  var ctaEl=document.getElementById('gt-erp-mod-cta');
  if(!cards.length||!ctaEl)return;

  function syncModules(){
    var slugs=[];
    var names=[];
    cards.forEach(function(card){
      var input=card.querySelector('input[type="checkbox"]');
      var badge=card.querySelector('.gt-erp-mod-check');
      var checked=Boolean(input&&input.checked);
      card.classList.toggle('is-selected',checked);
      if(badge)badge.textContent=checked?'Selecionado ✓':'Selecionar';
      if(checked&&input){
        slugs.push(input.value);
        names.push(input.getAttribute('data-name')||input.value);
      }
    });
    if(countEl)countEl.textContent=String(slugs.length);
    if(listEl){
      listEl.textContent=names.length?names.join(', '):'Nenhum módulo marcado ainda (você pode escolher no formulário)';
    }
    var baseUrl='/solicitar-servico?servico=negomil-erp&origem=Negomil+ERP';
    ctaEl.setAttribute('href',slugs.length?(baseUrl+'&modulos='+encodeURIComponent(slugs.join(','))):baseUrl);
  }

  cards.forEach(function(card){
    var input=card.querySelector('input[type="checkbox"]');
    if(input)input.addEventListener('change',syncModules);
  });
  syncModules();
})();
</script>`;

export function renderNegomilErpPageHtml(opts: {
    appUrl: string;
    user?: PublicAuthUser | null;
}): string {
    const cleanBase = opts.appUrl.replace(/\/+$/, '');
    const waHref = `https://wa.me/${ANGOLA_WA_DIGITS}?text=${encodeURIComponent(
        'Olá equipe GundjaTech! Gostaria de solicitar informações e orçamento (sob consulta) para implementação do Negomil ERP.'
    )}`;

    const modulesHtml = NEGOMIL_ERP_MODULES.map(
        (m, idx) => `
        <label class="gt-erp-mod-card ${idx === 0 ? 'is-selected' : ''}">
          <input type="checkbox" value="${m.slug}" data-name="${m.name}" ${idx === 0 ? 'checked' : ''}>
          <div class="gt-erp-mod-top">
            <span class="gt-erp-mod-ic">${m.iconSvg}</span>
            <span class="gt-erp-mod-check">${idx === 0 ? 'Selecionado ✓' : 'Selecionar'}</span>
          </div>
          <h3>${m.name}</h3>
          <p class="gt-erp-mod-tag">${m.tagline}</p>
          <p class="gt-erp-mod-desc">${m.description}</p>
        </label>`
    ).join('\n');

    const contentHtml = `${NEGOMIL_PAGE_STYLES}
<section class="gt-erp-hero" aria-labelledby="erp-hero-titulo">
  <div class="container gt-erp-grid">
    <div>
      <span class="gt-erp-kicker">GundjaTech • Sistemas ERP &amp; Faturação Eletrónica</span>
      <h1 id="erp-hero-titulo">Centralize a gestão do seu negócio com o <em>Negomil ERP</em></h1>
      <p class="gt-erp-lead">
        Consultoria, instalação, ativação, formação de equipas e suporte técnico especializado do sistema de gestão e faturação eletrónica <strong>Negomil ERP (V7.1)</strong> — agora centralizado no ecossistema oficial da <strong>GundjaTech</strong>.
      </p>
      <div class="gt-erp-pills">
        <span class="gt-erp-pill"><b>9 Módulos</b> Integrados</span>
        <span class="gt-erp-pill">Faturação Eletrónica <b>AGT</b></span>
        <span class="gt-erp-pill">Atendimento <b>Presencial &amp; Remoto</b></span>
        <span class="gt-erp-pill">Planos <b>Sob consulta</b></span>
      </div>
      <div class="gt-erp-actions">
        <a href="#modulos-erp" class="gt-erp-cta-primary">
          <span>Escolher Módulos e Solicitar Proposta</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </a>
        <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="gt-erp-cta-wa">
          <svg width="18" height="18"><use href="#i-whats"/></svg>
          <span>WhatsApp Angola: ${ANGOLA_WA_DISPLAY}</span>
        </a>
      </div>
    </div>

    <aside class="gt-erp-seal-card" aria-label="Certificação Negomil ERP">
      <img
        src="/img/erp/selo-negomil-agt.jpg"
        alt="Selo Negomil ERP Certificado a Emitir Faturas Eletrónicas — FE/9/AGT/2025"
        width="210"
        height="210"
        class="gt-erp-seal-img"
      >
      <h2 class="gt-erp-seal-title">Negomil ERP V7.1 • Faturação Eletrónica</h2>
      <span class="gt-erp-seal-ref">Ref. FE/9/AGT/2025</span>
      <p class="gt-erp-seal-note">
        Selo informativo referente ao software Negomil ERP (V7.1). A <strong>GundjaTech</strong> atua na consultoria, instalação, configuração, ativação de módulos, formação de utilizadores e suporte técnico contínuo.
      </p>
    </aside>
  </div>
</section>

<section class="gt-erp-sec gt-erp-sec--light" id="modulos-erp" aria-labelledby="erp-modulos-titulo">
  <div class="container">
    <div class="gt-erp-head">
      <span class="kicker">9 Módulos Especializados</span>
      <h2 id="erp-modulos-titulo">Selecione os módulos ideais para a <em>sua empresa</em></h2>
      <p>Em vez de usar programas separados para vendas, stock, RH e contabilidade, o Negomil ERP unifica toda a operação. Marque os módulos abaixo para montar a sua solicitação personalizada.</p>
    </div>

    <div class="gt-erp-mod-grid" role="group" aria-label="Módulos disponíveis do Negomil ERP">
      ${modulesHtml}
    </div>

    <div class="gt-erp-mod-bar">
      <div class="gt-erp-mod-bar-txt">
        <div><strong id="gt-erp-mod-count">1</strong> módulo(s) selecionado(s): <span id="gt-erp-mod-list">Comercial</span></div>
        <small style="opacity:.8">Todos os módulos e pacotes de implantação possuem investimento <strong>Sob consulta</strong> conforme o porte e nº de utilizadores.</small>
      </div>
      <a id="gt-erp-mod-cta" href="/solicitar-servico?servico=negomil-erp&amp;origem=Negomil+ERP&amp;modulos=comercial" class="gt-erp-cta-primary">
        <span>Montar Proposta Sob Consulta</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
      </a>
    </div>
  </div>
</section>

<section class="gt-erp-sec gt-erp-sec--dark" id="servicos-erp" aria-labelledby="erp-servicos-titulo">
  <div class="container">
    <div class="gt-erp-head">
      <span class="kicker">Jornada de Implementação GundjaTech</span>
      <h2 id="erp-servicos-titulo">Muito além do software: <em>consultoria, ativação e apoio contínuo</em></h2>
      <p>Acompanhamos o seu negócio desde o diagnóstico técnico inicial até o suporte recorrente da equipa em produção.</p>
    </div>

    <div class="gt-erp-srv-grid">
      <article class="gt-erp-srv-card">
        <span class="gt-erp-srv-num">01 · Implementação</span>
        <h3>Instalação &amp; Ativação Negomil ERP</h3>
        <p>Instalação completa, ativação, preparação dos módulos necessários e parametrização de faturação eletrónica.</p>
        <div class="gt-erp-srv-foot">
          <span class="gt-erp-srv-price">Sob consulta</span>
          <a class="gt-erp-srv-link" href="/solicitar-servico?servico=negomil-erp&amp;origem=Negomil+ERP">Solicitar →</a>
        </div>
      </article>

      <article class="gt-erp-srv-card">
        <span class="gt-erp-srv-num">02 · Capacitação</span>
        <h3>Formação de Equipas &amp; Utilizadores</h3>
        <p>Treinamento prático por setor (caixa, armazém, RH, gestão e contabilidade) para reduzir erros operacionais.</p>
        <div class="gt-erp-srv-foot">
          <span class="gt-erp-srv-price">Sob consulta</span>
          <a class="gt-erp-srv-link" href="/solicitar-servico?servico=formacao-negomil-erp&amp;origem=Negomil+ERP">Solicitar →</a>
        </div>
      </article>

      <article class="gt-erp-srv-card">
        <span class="gt-erp-srv-num">03 · Recorrência</span>
        <h3>Apoio Contínuo &amp; Suporte Técnico</h3>
        <p>Assistência técnica especializada após a implementação, via contrato mensal ou atendimento avulso.</p>
        <div class="gt-erp-srv-foot">
          <span class="gt-erp-srv-price">Sob consulta</span>
          <a class="gt-erp-srv-link" href="/solicitar-servico?servico=suporte-negomil-erp&amp;origem=Negomil+ERP">Solicitar →</a>
        </div>
      </article>

      <article class="gt-erp-srv-card">
        <span class="gt-erp-srv-num">04 · Infraestrutura TI</span>
        <h3>Consultoria &amp; Suporte em Informática</h3>
        <p>Orientação técnica para escolha de equipamentos, postos de trabalho, redes locais e estabilidade operacional.</p>
        <div class="gt-erp-srv-foot">
          <span class="gt-erp-srv-price">Sob consulta</span>
          <a class="gt-erp-srv-link" href="/solicitar-servico?servico=consultoria-suporte-informatica&amp;origem=Negomil+ERP">Solicitar →</a>
        </div>
      </article>
    </div>
  </div>
</section>

<section class="gt-erp-sec gt-erp-sec--white" id="beneficios-erp" aria-labelledby="erp-ben-titulo">
  <div class="container">
    <div class="gt-erp-head">
      <span class="kicker">Porquê implementar com a GundjaTech</span>
      <h2 id="erp-ben-titulo">5 vantagens práticas para o <em>seu negócio</em></h2>
      <p>Organização real dos processos, redução de trabalho manual e acompanhamento técnico próximo em Angola.</p>
    </div>

    <div class="gt-erp-ben-grid">
      <div class="gt-erp-ben-card">
        <strong>Sistema Confiável</strong>
        <p>Plataforma empresarial consolidada que centraliza vendas, stock, equipa e finanças num só lugar.</p>
      </div>
      <div class="gt-erp-ben-card">
        <strong>Mais Produtividade</strong>
        <p>Elimina folhas soltas e tarefas manuais repetitivas com emissão rápida de documentos e relatórios.</p>
      </div>
      <div class="gt-erp-ben-card">
        <strong>Suporte Especializado</strong>
        <p>Equipa técnica dedicada para instalação, esclarecimento de dúvidas e suporte contínuo pós-ativação.</p>
      </div>
      <div class="gt-erp-ben-card">
        <strong>Vários Setores</strong>
        <p>Adaptável a comércio, restaurantes, hotéis, clínicas, escolas, igrejas, armazéns e serviços.</p>
      </div>
      <div class="gt-erp-ben-card">
        <strong>Conformidade Legal</strong>
        <p>Faturação eletrónica estruturada no sistema para apoiar a conformidade fiscal da sua empresa.</p>
      </div>
    </div>

    <div class="gt-erp-contact-box" style="margin-top:46px">
      <div>
        <span class="gt-erp-kicker" style="margin-bottom:12px">Atendimento Especializado • Angola</span>
        <h2 style="margin:0;font-size:clamp(1.5rem,2.5vw,2.1rem);line-height:1.2;font-weight:900;color:#FFFFFF">
          Fale direto com a nossa coordenação técnica de <span style="color:#F2C230">Negomil ERP</span>
        </h2>
        <p style="margin:12px 0 22px;font-size:15px;line-height:1.6;color:#E7F0F5">
          Solicite uma proposta personalizada sob consulta pelo portal oficial GundjaTech com emissão imediata de protocolo, ou converse diretamente pelo WhatsApp de Angola.
        </p>
        <div class="gt-erp-actions">
          <a href="/solicitar-servico?servico=negomil-erp&amp;origem=Negomil+ERP" class="gt-erp-cta-primary">
            <span>Abrir Solicitação com Protocolo</span>
          </a>
          <a href="/acompanhar-solicitacao" class="gt-erp-cta-wa">
            <span>Acompanhar Protocolo</span>
          </a>
        </div>
      </div>

      <ul class="gt-erp-contact-list" aria-label="Contactos diretos Negomil ERP Angola">
        <li>
          <small>Telefone / WhatsApp (Angola)</small>
          <a href="${waHref}" target="_blank" rel="noopener noreferrer">${ANGOLA_WA_DISPLAY}</a>
        </li>
        <li>
          <small>E-mail de Consultoria ERP</small>
          <a href="mailto:${ERP_CONTACT_EMAIL}">${ERP_CONTACT_EMAIL}</a>
        </li>
        <li>
          <small>Localização / Base Operacional</small>
          <span>${ERP_LOCATION}</span>
        </li>
      </ul>
    </div>
  </div>
</section>

<section class="secao centro hm-faq" id="faq-erp" aria-labelledby="faq-erp-titulo">
  <div class="container">
    <h2 id="faq-erp-titulo">Perguntas <em>frequentes</em> sobre o Negomil ERP</h2>
    <div class="faq-lista" style="text-align:left">
      <details open>
        <summary><h3 class="faq-q">Preciso contratar todos os 9 módulos de uma vez?</h3></summary>
        <p>Não. Na consultoria inicial identificamos apenas os módulos que fazem sentido para o seu ramo (por exemplo, Comercial + Armazém, ou Restaurante e Bar + Contabilidade) e pode expandir novos módulos à medida que o negócio cresce.</p>
      </details>
      <details>
        <summary><h3 class="faq-q">A GundjaTech também dá formação aos funcionários?</h3></summary>
        <p>Sim. Além da instalação, ativação e configuração do Negomil ERP, realizamos formação prática para os utilizadores de cada departamento e oferecemos apoio técnico contínuo.</p>
      </details>
      <details>
        <summary><h3 class="faq-q">Como funciona a cotação e o licenciamento?</h3></summary>
        <p>Todos os projetos são orçados <strong>sob consulta</strong>, considerando os módulos escolhidos, número de utilizadores/postos, necessidade de formação e modalidade de suporte (mensal ou avulso).</p>
      </details>
      <details>
        <summary><h3 class="faq-q">O atendimento é presencial em Luanda ou remoto?</h3></summary>
        <p>Atendemos presencialmente em Cacuaco / Vidrul e toda a região de Luanda, e também remotamente para empresas em outras províncias e países.</p>
      </details>
    </div>
  </div>
</section>
${NEGOMIL_PAGE_SCRIPT}`;

    return renderPublicLayoutShell({
        title: 'Negomil ERP & Faturação Eletrónica | GundjaTech',
        description:
            'Consultoria, instalação, ativação, formação e suporte técnico do Negomil ERP (V7.1) com 9 módulos integrados e faturação eletrónica pela GundjaTech em Angola.',
        url: `${cleanBase}/negomil-erp`,
        user: opts.user,
        contentHtml
    });
}
