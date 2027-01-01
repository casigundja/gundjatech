import { renderCiberStyleLayoutShell, type PublicAuthUser } from './public-blade-templates';

export interface NegomilErpModule {
    slug: string;
    name: string;
    title: string;
    tagline: string;
    description: string;
    iconSvg: string;
}

export const NEGOMIL_ERP_MODULES: NegomilErpModule[] = [
    {
        slug: 'comercial',
        name: 'Comercial',
        title: 'Comercial',
        tagline: 'Vendas, compras e operações',
        description: 'Registe vendas, controle compras, acompanhe transações e gira todas as operações comerciais numa única plataforma.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>'
    },
    {
        slug: 'hoteleiro',
        name: 'Hoteleiro',
        title: 'Hoteleiro',
        tagline: 'Gestão completa de hospedagem',
        description: 'Administre reservas, check-in/check-out de hóspedes, ocupação de quartos e operações diárias do hotel.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14"/><path d="M3 16h18"/><path d="M7 12h4v4H7z"/><path d="M13 12h4v4h-4z"/></svg>'
    },
    {
        slug: 'recursos-humanos',
        name: 'Recursos Humanos',
        title: 'Recursos Humanos',
        tagline: 'Gestão de pessoal e salários',
        description: 'Registo completo de funcionários, gestão de colaboradores, assiduidade e processamento salarial organizado.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
    },
    {
        slug: 'contabilidade',
        name: 'Contabilidade',
        title: 'Contabilidade',
        tagline: 'Controlo financeiro e relatórios',
        description: 'Acompanhe receitas, despesas, movimentações financeiras e emita relatórios contabilísticos com clareza.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="10" y2="11"/><line x1="14" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="10" y2="15"/><line x1="14" y1="15" x2="16" y2="15"/><line x1="8" y1="19" x2="16" y2="19"/></svg>'
    },
    {
        slug: 'restaurante-bar',
        name: 'Restaurante e Bar',
        title: 'Restaurante e Bar',
        tagline: 'Mesas, consumo e faturação',
        description: 'Registe pedidos por mesa, controle consumos em tempo real e emita faturas rápidas no balcão ou sala.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>'
    },
    {
        slug: 'hospital',
        name: 'Hospital',
        title: 'Hospital',
        tagline: 'Pacientes e serviços de saúde',
        description: 'Organize informações de pacientes, atendimentos, consultas e serviços clínicos ou hospitalares com rigor.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>'
    },
    {
        slug: 'escolar',
        name: 'Escolar',
        title: 'Escolar',
        tagline: 'Gestão académica e administrativa',
        description: 'Gira alunos, matrículas, informações académicas, propinas e atividades administrativas escolares.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'
    },
    {
        slug: 'igreja',
        name: 'Igreja',
        title: 'Igreja',
        tagline: 'Membros, contribuições e agenda',
        description: 'Mantenha registos de membros, controle contribuições e organize cultos, eventos e atividades da congregação.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v6"/><path d="M9 5h6"/><path d="M4 22V12l8-4 8 4v10"/><path d="M10 22v-5a2 2 0 0 1 4 0v5"/></svg>'
    },
    {
        slug: 'armazem',
        name: 'Armazém',
        title: 'Armazém',
        tagline: 'Controlo de stock e inventário',
        description: 'Acompanhe entradas e saídas de mercadorias, quantidades disponíveis em tempo real e inventários periódicos.',
        iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/><rect x="6" y="10" width="12" height="12"/></svg>'
    }
];

const ANGOLA_WA_DIGITS = '244935229296';
const ANGOLA_WA_DISPLAY = '+244 935 229 296';
const ERP_CONTACT_EMAIL = 'josegundja@hotmail.com';
const ERP_LOCATION = 'Cacuaco / Vidrul — Luanda, Angola';

// Adaptação 100% alinhada à Identidade Visual Oficial da GundjaTech (Paleta 3: #063B5C, #16749A, #F2C230, #E7F0F5, #FFFFFF)
const NEGOMIL_CIBER_ADDON_CSS = `<style>
body[data-tema="erp"]{
  --azul:#F2C230;
  --eletrico:#E0B020;
  --marinho:#063B5C;
  --ciano:#16749A;
  --roxo-fundo:#042840;
  --preto:#031E30;
  --cinza:#E7F0F5;
  --texto:#063B5C;
  --suave:#2E5168;
  --borda:#CFE0EA;
  --lilas:#E7F0F5;
  --vm:#16749A;
  --rx:#F2C230;
  --ok:#25D366;
  background:#E7F0F5;
  color:#063B5C;
}

/* Cabeçalho rolado & Dock na Paleta 3 */
body[data-tema="erp"] .topo-fixo.rolou{background:rgba(6,59,92,.96)!important;border-bottom:1px solid rgba(242,194,48,.22)!important;backdrop-filter:blur(14px)}
body[data-tema="erp"] .dock{background:rgba(6,59,92,.94)!important;border:1px solid rgba(242,194,48,.24)!important;box-shadow:0 18px 40px rgba(3,30,48,.38)!important}
body[data-tema="erp"] .dock .destaque{background:#F2C230!important;color:#063B5C!important;font-weight:800!important}
body[data-tema="erp"] .dock .destaque:hover{background:#E0B020!important}
body[data-tema="erp"] .menu-mais{background:#063B5C!important;border:1px solid rgba(242,194,48,.28)!important}
body[data-tema="erp"] .rodape{background:#042840!important}

/* Hero corporativo em Azul Petróleo Escuro #063B5C + acentos #16749A e #F2C230 */
body[data-tema="erp"] .cs-hero{background:radial-gradient(68% 60% at 78% 24%,rgba(22,116,154,.44) 0%,rgba(22,116,154,0) 70%),radial-gradient(50% 50% at 15% 85%,rgba(242,194,48,.14) 0%,transparent 70%),linear-gradient(160deg,#031E30 0%,#063B5C 58%,#042840 100%)!important;color:#FFFFFF!important}
body[data-tema="erp"] .cs-hero .mancha.m1{background:radial-gradient(circle,rgba(22,116,154,.55),transparent 65%)!important}
body[data-tema="erp"] .cs-hero .mancha.m2{background:radial-gradient(circle,rgba(242,194,48,.26),transparent 65%)!important}
body[data-tema="erp"] .cs-hero .mancha.m3{background:radial-gradient(circle,rgba(22,116,154,.35),transparent 65%)!important}
body[data-tema="erp"] .cs-hero h1{color:#F2C230!important}
body[data-tema="erp"] .cs-hero h2 em{color:#F2C230!important}
body[data-tema="erp"] .cs-hero-sub{color:#E7F0F5!important}
body[data-tema="erp"] .cs-hero .curva{background:#E7F0F5!important}
body[data-tema="erp"] .cs-scan{background:rgba(3,30,48,.58)!important;border:1px solid rgba(242,194,48,.32)!important}
body[data-tema="erp"] .cs-scan-campo{background:rgba(6,59,92,.72)!important;border:1px solid rgba(231,240,245,.14)}
body[data-tema="erp"] .cs-scan-campo svg{color:#F2C230!important}
body[data-tema="erp"] .cs-scan input::placeholder{color:#B8D2E2!important}
body[data-tema="erp"] .cs-scan .btn{background:#F2C230!important;color:#063B5C!important;font-weight:800!important;box-shadow:0 10px 26px rgba(242,194,48,.32)!important}
body[data-tema="erp"] .cs-scan .btn:hover{background:#E0B020!important}
body[data-tema="erp"] .cs-anel{stroke:rgba(242,194,48,.24)!important}
body[data-tema="erp"] .cs-anel.a1{stroke:rgba(242,194,48,.58)!important}

.erp-seal-wrap{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}
.erp-seal-nucleo{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:166px;height:166px;border-radius:50%;background:#FFFFFF;padding:12px;box-shadow:0 0 0 4px rgba(242,194,48,.55),0 22px 54px rgba(3,30,48,.65);display:flex;align-items:center;justify-content:center;overflow:hidden;z-index:2}
.erp-seal-nucleo img{width:100%;height:100%;object-fit:contain;border-radius:50%}
.erp-seal-caption{margin-top:8px;display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:transparent;border:1px solid rgba(242,194,48,.52);color:#F2C230;font-size:12px;font-weight:800;letter-spacing:.04em}
.erp-seal-caption small{color:#E7F0F5;font-weight:600}
.erp-hero-meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.erp-hero-meta span,.erp-hero-meta a{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:999px;background:rgba(231,240,245,.08);border:1px solid rgba(231,240,245,.2);color:#E7F0F5;font-size:12px;font-weight:700;text-decoration:none;transition:border-color .18s,background .18s}
.erp-hero-meta b{color:#F2C230}
.erp-hero-meta a:hover{border-color:#F2C230;background:rgba(242,194,48,.16)}
.erp-hero-meta a svg{width:14px;height:14px;color:#25D366}

/* Seção 9 Módulos em Gelo #E7F0F5 + cards #FFFFFF + destaques #063B5C / #16749A / #F2C230 */
body[data-tema="erp"] .cs-riscos{background:#E7F0F5!important}
body[data-tema="erp"] .cs-cab h2{color:#063B5C!important}
body[data-tema="erp"] .cs-cab h2 em{color:#16749A!important}
body[data-tema="erp"] .cs-cab p{color:#2E5168!important}
body[data-tema="erp"] .cs-riscos-grade{background:#CFE0EA!important;border-color:#CFE0EA!important;box-shadow:0 16px 40px rgba(6,59,92,.08)}
body[data-tema="erp"] .cs-risco{background:#FFFFFF!important}
body[data-tema="erp"] .cs-risco::before{background:linear-gradient(90deg,#16749A,#F2C230)!important}
body[data-tema="erp"] .cs-risco:hover{background:#F8FBFD!important}
body[data-tema="erp"] .cs-risco-n{color:#16749A!important;margin-bottom:0!important}
body[data-tema="erp"] .cs-risco h3{color:#063B5C!important}
body[data-tema="erp"] .cs-risco p{color:#2E5168!important}

.erp-combos{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 22px}
.erp-combos-lbl{font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#16749A;margin-right:4px}
.erp-combo-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;background:#FFFFFF;border:1px solid #C6DAE6;color:#063B5C;font-size:12.5px;font-weight:700;cursor:pointer;transition:all .18s ease}
.erp-combo-btn:hover{border-color:#16749A;color:#063B5C;background:#F4F9FC}
.erp-combo-btn.ativo{background:#063B5C;border-color:#063B5C;color:#F2C230}

.erp-mod-card{cursor:pointer;position:relative;user-select:none;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}
.erp-mod-card input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.erp-mod-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.erp-mod-head-l{display:inline-flex;align-items:center;gap:10px}
.erp-mod-ic{width:36px;height:36px;border-radius:10px;background:#E7F0F5;color:#063B5C;display:inline-flex;align-items:center;justify-content:center;transition:background .18s,color .18s}
.erp-mod-ic svg{width:19px;height:19px}
.erp-mod-card.is-selected .erp-mod-ic{background:#F2C230;color:#063B5C}
.erp-mod-badge{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;background:#E7F0F5;color:#063B5C;font-size:11px;font-weight:800;letter-spacing:.03em;transition:background .18s,color .18s}
.erp-mod-card.is-selected{background:#FFFDF6!important;box-shadow:inset 0 0 0 2px #F2C230,0 16px 34px rgba(6,59,92,.12)!important}
.erp-mod-card.is-selected .erp-mod-badge{background:#063B5C;color:#F2C230}
.erp-mod-tag{display:block;font-size:12px;font-weight:700;color:#16749A;margin:4px 0 8px}

.erp-mod-bar{margin-top:28px;padding:22px 26px;border-radius:20px;background:linear-gradient(135deg,#063B5C 0%,#0A4D75 100%);color:#FFFFFF;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px;border:1px solid rgba(242,194,48,.42);box-shadow:0 20px 44px rgba(6,59,92,.22)}
.erp-mod-bar-txt{font-size:14px;line-height:1.55;color:#E7F0F5;max-width:560px}
.erp-mod-bar-txt strong{color:#F2C230}
.erp-mod-bar-acoes{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.erp-mod-bar .btn-erp-pri{background:#F2C230!important;color:#063B5C!important;font-weight:800!important}
.erp-mod-bar .btn-erp-pri:hover{background:#E0B020!important}
.erp-mod-bar .btn-erp-wa{background:rgba(37,211,102,.16);border:1px solid rgba(37,211,102,.52);color:#FFFFFF!important;box-shadow:none}
.erp-mod-bar .btn-erp-wa:hover{background:rgba(37,211,102,.28);border-color:#25D366}

/* Radar 5 Pilares em Azul Petróleo Escuro #063B5C */
body[data-tema="erp"] .cs-camadas.escuro{background:radial-gradient(60% 60% at 25% 50%,rgba(22,116,154,.35),transparent 68%),linear-gradient(160deg,#031E30 0%,#063B5C 60%,#042840 100%)!important;color:#FFFFFF!important}
body[data-tema="erp"] .cs-cab-escuro h2{color:#FFFFFF!important}
body[data-tema="erp"] .cs-cab-escuro h2 em{color:#F2C230!important}
body[data-tema="erp"] .cs-cab-escuro p{color:#E7F0F5!important}
body[data-tema="erp"] .cs-cam-alvo .cam{border-color:rgba(22,116,154,.45)!important}
body[data-tema="erp"] .cs-cam-alvo .cam.on{border-color:#F2C230!important;box-shadow:0 0 28px rgba(242,194,48,.35)!important}
body[data-tema="erp"] .cs-cam-alvo .cam.c1{background:#16749A!important;border-color:#F2C230!important}
body[data-tema="erp"] .cs-cam-item{background:rgba(3,30,48,.52)!important;border-color:rgba(231,240,245,.14)!important}
body[data-tema="erp"] .cs-cam-item.ativo,body[data-tema="erp"] .cs-cam-item:hover{background:rgba(22,116,154,.28)!important;border-color:#F2C230!important}
body[data-tema="erp"] .cs-cam-ic{background:rgba(242,194,48,.14)!important;color:#F2C230!important}
body[data-tema="erp"] .cs-cam-det em{color:#F2C230!important}

/* Seção Consultoria & Órbita, Linha do Tempo e Abas na Paleta 3 */
body[data-tema="erp"] .cs-livre,body[data-tema="erp"] .cs-passos,body[data-tema="erp"] .cs-quem,body[data-tema="erp"] .duvida{background:#E7F0F5!important}
body[data-tema="erp"] .cs-livre-caixa{background:#FFFFFF!important;border:1px solid #CFE0EA!important;box-shadow:0 18px 42px rgba(6,59,92,.09)!important}
body[data-tema="erp"] .cs-livre-txt h2{color:#063B5C!important}
body[data-tema="erp"] .cs-livre-txt h2 em{color:#16749A!important}
body[data-tema="erp"] .cs-livre-txt p{color:#2E5168!important}
body[data-tema="erp"] .cs-orb-centro{background:#063B5C!important;color:#FFFFFF!important;border:2px solid #F2C230!important}
body[data-tema="erp"] .cs-orb-centro svg{color:#F2C230!important}
body[data-tema="erp"] .cs-orb-anel{border-color:rgba(22,116,154,.35)!important}
body[data-tema="erp"] .cs-orb-anel span{background:#FFFFFF!important;border:1px solid #CFE0EA!important;color:#063B5C!important}
body[data-tema="erp"] .cs-orb-anel span svg{color:#16749A!important}
body[data-tema="erp"] .cs-orb-escudo{background:#063B5C!important;color:#F2C230!important;border:1px solid rgba(242,194,48,.45)!important}

body[data-tema="erp"] .cs-linha::after{background:linear-gradient(90deg,#16749A,#F2C230)!important}
body[data-tema="erp"] .cs-linha li span{background:#FFFFFF!important;border:2px solid #16749A!important;color:#063B5C!important}
body[data-tema="erp"] .cs-linha li.on span{background:#063B5C!important;border-color:#F2C230!important;color:#F2C230!important;box-shadow:0 0 0 6px rgba(242,194,48,.22)!important}
body[data-tema="erp"] .cs-linha li h3{color:#063B5C!important}
body[data-tema="erp"] .cs-linha li p{color:#2E5168!important}

body[data-tema="erp"] .cs-quem-abas button{background:#FFFFFF!important;border:1px solid #CFE0EA!important;color:#063B5C!important}
body[data-tema="erp"] .cs-quem-abas button.ativo,body[data-tema="erp"] .cs-quem-abas button:hover{background:#063B5C!important;border-color:#063B5C!important;color:#F2C230!important}
body[data-tema="erp"] .cs-quem-painel{background:#FFFFFF!important;border:1px solid #CFE0EA!important;color:#063B5C!important}
body[data-tema="erp"] .cs-quem-painel h3{color:#063B5C!important}
body[data-tema="erp"] .cs-quem-painel .bullets li::before{background:#F2C230!important}

/* Caixa de Diagnóstico / Proposta em Azul Petróleo Escuro #063B5C + CTA #F2C230 */
body[data-tema="erp"] .diag.cs-diag{background:#E7F0F5!important}
body[data-tema="erp"] .diag-caixa{background:linear-gradient(145deg,#063B5C 0%,#0E547A 100%)!important;border:1px solid rgba(242,194,48,.38)!important;box-shadow:0 24px 56px rgba(6,59,92,.24)!important}
body[data-tema="erp"] .diag-txt h2{color:#FFFFFF!important}
body[data-tema="erp"] .diag-txt h2 em{color:#F2C230!important}
body[data-tema="erp"] .diag-txt p,body[data-tema="erp"] .diag-itens li{color:#E7F0F5!important}
body[data-tema="erp"] .diag-itens li::before{background:#F2C230!important;color:#063B5C!important}
body[data-tema="erp"] .diag-form .btn{background:#F2C230!important;color:#063B5C!important;font-weight:800!important}
body[data-tema="erp"] .diag-form .btn:hover{background:#E0B020!important}

/* Caixa Contacto Angola & FAQ na Paleta 3 */
body[data-tema="erp"] .duvida-caixa{background:#FFFFFF!important;border:1px solid #CFE0EA!important;box-shadow:0 18px 42px rgba(6,59,92,.09)!important}
body[data-tema="erp"] .duvida-caixa h2{color:#063B5C!important}
body[data-tema="erp"] .duvida-caixa h2 em{color:#16749A!important}
body[data-tema="erp"] .duvida-caixa p{color:#2E5168!important}
body[data-tema="erp"] .duvida-caixa .btn-vermelho{background:#F2C230!important;color:#063B5C!important;font-weight:800!important;box-shadow:0 10px 24px rgba(242,194,48,.32)!important}
body[data-tema="erp"] .duvida-caixa .btn-vermelho:hover{background:#E0B020!important}

body[data-tema="erp"] .secao.centro{background:#FFFFFF!important}
body[data-tema="erp"] .secao.centro h2{color:#063B5C!important}
body[data-tema="erp"] .secao.centro h2 em{color:#16749A!important}
body[data-tema="erp"] .faq-lista details{background:#F6FAFC!important;border:1px solid #CFE0EA!important}
body[data-tema="erp"] .faq-lista summary{color:#063B5C!important}
body[data-tema="erp"] .faq-lista details p{color:#2E5168!important}

/* Modais #cadastro e #janela na Paleta 3 */
body[data-tema="erp"] dialog.janela{background:#063B5C!important;border:1px solid rgba(242,194,48,.35)!important}
body[data-tema="erp"] dialog.janela .cad-lado{background:linear-gradient(160deg,#031E30 0%,#063B5C 100%)!important}
body[data-tema="erp"] dialog.janela .cad-selo,body[data-tema="erp"] dialog.janela .btn{background:#F2C230!important;color:#063B5C!important;font-weight:800!important}
body[data-tema="erp"] dialog.janela .cad-tag,body[data-tema="erp"] dialog.janela h2 em{color:#F2C230!important}

.erp-angola-contacts{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:20px}
.erp-angola-pill{display:inline-flex;align-items:center;gap:8px;padding:9px 18px;border-radius:999px;background:#E7F0F5;border:1px solid #C6DAE6;color:#063B5C!important;font-size:13px;font-weight:700;text-decoration:none!important;transition:border-color .18s,background .18s,transform .18s}
.erp-angola-pill b{color:#16749A}
.erp-angola-pill:hover{border-color:#F2C230;background:#FFFFFF;transform:translateY(-1px)}

.erp-srv-pills{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:18px}
.erp-srv-pill{padding:12px 14px;border-radius:12px;background:#E7F0F5;border:1px solid #CFE0EA}
.erp-srv-pill strong{display:block;font-size:13.5px;color:#063B5C;margin-bottom:3px}
.erp-srv-pill small{display:block;font-size:12px;color:#16749A;font-weight:700}

@media (max-width:640px){
  .erp-seal-nucleo{width:136px;height:136px;padding:10px}
  .erp-srv-pills{grid-template-columns:1fr}
  .erp-mod-bar{padding:18px}
  .erp-mod-bar-acoes{width:100%}
  .erp-mod-bar-acoes .btn{width:100%;justify-content:center}
}
</style>`;

const NEGOMIL_INTERACTIVE_SCRIPT = `<script>
(function(){
  var cards=document.querySelectorAll('.erp-mod-card');
  var comboBtns=document.querySelectorAll('.erp-combo-btn');
  var countEl=document.getElementById('gt-erp-mod-count');
  var listEl=document.getElementById('gt-erp-mod-list');
  var ctaEl=document.getElementById('gt-erp-mod-cta');
  var waEl=document.getElementById('gt-erp-mod-wa');
  if(!cards.length||!ctaEl)return;

  function syncModules(){
    var slugs=[];
    var names=[];
    cards.forEach(function(card){
      var input=card.querySelector('input[type="checkbox"]');
      var badge=card.querySelector('.erp-mod-badge');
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
    if(waEl){
      var waMsg=names.length
        ? ('Olá equipe GundjaTech! Tenho interesse no Negomil ERP (Sob consulta) para os módulos: '+names.join(', ')+'.')
        : 'Olá equipe GundjaTech! Gostaria de solicitar uma proposta (Sob consulta) para o Negomil ERP.';
      waEl.setAttribute('href','https://wa.me/${ANGOLA_WA_DIGITS}?text='+encodeURIComponent(waMsg));
    }
  }

  cards.forEach(function(card){
    var input=card.querySelector('input[type="checkbox"]');
    if(input){
      input.addEventListener('change',function(){
        comboBtns.forEach(function(b){b.classList.remove('ativo');});
        syncModules();
      });
    }
  });

  comboBtns.forEach(function(btn){
    btn.addEventListener('click',function(){
      var raw=(btn.getAttribute('data-combo')||'').trim();
      var targets=raw==='all'
        ? Array.prototype.map.call(cards,function(c){var i=c.querySelector('input');return i?i.value:'';})
        : raw.split(',').map(function(s){return s.trim();}).filter(Boolean);
      cards.forEach(function(card){
        var input=card.querySelector('input[type="checkbox"]');
        if(input)input.checked=targets.indexOf(input.value)!==-1;
      });
      comboBtns.forEach(function(b){b.classList.toggle('ativo',b===btn);});
      syncModules();
    });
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
        'Olá equipe GundjaTech! Gostaria de solicitar informações e proposta (Sob consulta) para o Negomil ERP.'
    )}`;
    const waDefaultModHref = `https://wa.me/${ANGOLA_WA_DIGITS}?text=${encodeURIComponent(
        'Olá equipe GundjaTech! Tenho interesse no Negomil ERP (Sob consulta) para os módulos: Comercial.'
    )}`;

    const modulesHtml = NEGOMIL_ERP_MODULES.map((m, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const isFirst = idx === 0;
        return `<label class="cs-risco erp-mod-card ${isFirst ? 'is-selected' : ''}">
        <input type="checkbox" value="${m.slug}" data-name="${m.name}" ${isFirst ? 'checked' : ''}>
        <div class="erp-mod-card-head">
          <span class="erp-mod-head-l">
            <span class="erp-mod-ic">${m.iconSvg}</span>
            <span class="cs-risco-n">${num}</span>
          </span>
          <span class="erp-mod-badge">${isFirst ? 'Selecionado ✓' : 'Selecionar'}</span>
        </div>
        <h3>${m.name}</h3>
        <span class="erp-mod-tag">${m.tagline}</span>
        <p>${m.description}</p>
      </label>`;
    }).join('\n      ');

    const mainHtml = `
<section class="hero cs-hero js-hero" aria-labelledby="hero-titulo">
  <div class="hero-fx" aria-hidden="true">
    <i class="mancha m1"></i><i class="mancha m2"></i><i class="mancha m3"></i>
    <div class="cs-grade-fx"></div>
    <div class="foco"></div>
    <div class="grao"></div>
  </div>
  <div class="container cs-hero-grid">
    <div class="hero-centro cs-hero-txt js-hero-centro">
      <h1 id="hero-titulo" class="hp">Negomil ERP &amp; Faturação Eletrónica</h1>
      <h2 class="js-hero-titulo">Sua empresa <em>integrada</em><br><em class="giro-palavra"><span class="js-giro" data-palavras="em 9 módulos|com faturação AGT|com apoio contínuo">em 9 módulos</span></em></h2>
      <p class="hp cs-hero-sub">Consultoria, instalação, ativação, formação de equipas e suporte técnico do <strong>Negomil ERP (V7.1)</strong> pela <strong>GundjaTech</strong>. Planos <strong>Sob consulta</strong> com atendimento em Angola e remoto.</p>
      <form class="hp cs-scan js-form" novalidate>
        <label class="sr-only" for="erp-hero-empresa">Nome da sua empresa</label>
        <div class="cs-scan-campo"><svg><use href="#c-lupa"/></svg><input id="erp-hero-empresa" type="text" name="site" placeholder="Nome da sua empresa" required></div>
        <label class="sr-only" for="erp-hero-whats">Seu WhatsApp</label>
        <div class="cs-scan-campo"><input id="erp-hero-whats" type="tel" name="telefone" placeholder="WhatsApp (+244 9xx xxx xxx)" autocomplete="tel" required></div>
        <input type="hidden" name="origem" value="negomil-erp-hero">
        <button type="submit" class="btn btn-brilho btn-ima">Solicitar proposta sob consulta <svg><use href="#i-seta"/></svg></button>
        <div class="ok" role="status"><h3>Pedido recebido!</h3><p>Um especialista da GundjaTech analisa os módulos ideais para a sua empresa e entra em contacto pelo WhatsApp.</p></div>
      </form>
      <div class="hp erp-hero-meta">
        <span><b>V7.1</b> · Ref. FE/9/AGT/2025</span>
        <span><b>9 Módulos</b> Setoriais</span>
        <a href="${waHref}" target="_blank" rel="noopener noreferrer"><svg><use href="#i-whats"/></svg> WhatsApp Angola: <b>${ANGOLA_WA_DISPLAY}</b></a>
      </div>
    </div>

    <div class="erp-seal-wrap">
      <div class="cs-escudo" aria-label="Selo Negomil ERP Certificado a Emitir Faturas Eletrónicas FE/9/AGT/2025">
        <svg viewBox="0 0 400 400" class="cs-aneis" aria-hidden="true">
          <defs>
            <radialGradient id="csNucleo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F2C230"/><stop offset=".6" stop-color="#16749A"/><stop offset="1" stop-color="#063B5C" stop-opacity="0"/></radialGradient>
            <linearGradient id="csArco" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2C230"/><stop offset="1" stop-color="#16749A"/></linearGradient>
          </defs>
          <circle cx="200" cy="200" r="186" class="cs-anel a5"/>
          <circle cx="200" cy="200" r="152" class="cs-anel a4"/>
          <circle cx="200" cy="200" r="118" class="cs-anel a3"/>
          <circle cx="200" cy="200" r="84" class="cs-anel a2"/>
          <circle cx="200" cy="200" r="50" class="cs-anel a1"/>
          <circle cx="200" cy="200" r="186" class="cs-giro g1"/>
          <circle cx="200" cy="200" r="118" class="cs-giro g2"/>
          <circle cx="200" cy="200" r="50" fill="url(#csNucleo)"/>
        </svg>
        <div class="erp-seal-nucleo">
          <img width="166" height="166" src="/img/erp/selo-negomil-agt.jpg" alt="Selo Negomil ERP Certificado a Emitir Faturas Eletrónicas — FE/9/AGT/2025">
        </div>
      </div>
      <div class="erp-seal-caption">FE/9/AGT/2025 <small>· Negomil ERP V7.1</small></div>
    </div>
  </div>
  <div class="hero-respiro cs-respiro"></div>
  <div class="curva"></div>
</section>

<section class="cs-riscos" id="modulos" aria-labelledby="modulos-titulo">
  <div class="container">
    <div class="cs-cab">
      <h2 id="modulos-titulo" class="js-palavras">Uma plataforma completa. <em>9 módulos integrados.</em></h2>
      <p>Em vez de usar um programa para vendas, outro para armazém e outro para contabilidade, o Negomil ERP centraliza toda a empresa. Escolha um combo rápido ou marque os módulos desejados para receber proposta <strong>Sob consulta</strong>.</p>
    </div>

    <div class="erp-combos" role="group" aria-label="Combos rápidos por ramo de negócio">
      <span class="erp-combos-lbl">Combos rápidos:</span>
      <button type="button" class="erp-combo-btn" data-combo="comercial,armazem,contabilidade">Comércio &amp; Loja</button>
      <button type="button" class="erp-combo-btn" data-combo="restaurante-bar,armazem,contabilidade">Restaurante &amp; Bar</button>
      <button type="button" class="erp-combo-btn" data-combo="hoteleiro,restaurante-bar,recursos-humanos,contabilidade">Hotelaria</button>
      <button type="button" class="erp-combo-btn" data-combo="hospital,recursos-humanos,contabilidade">Clínica / Hospital</button>
      <button type="button" class="erp-combo-btn" data-combo="escolar,recursos-humanos,contabilidade">Escola / Colégio</button>
      <button type="button" class="erp-combo-btn" data-combo="igreja,contabilidade">Igreja</button>
      <button type="button" class="erp-combo-btn" data-combo="all">Todos (9)</button>
    </div>

    <div class="cs-riscos-grade" role="group" aria-label="9 Módulos do Negomil ERP">
      ${modulesHtml}
    </div>
    <div class="erp-mod-bar">
      <div class="erp-mod-bar-txt">
        <div><strong id="gt-erp-mod-count">1</strong> módulo(s) selecionado(s): <span id="gt-erp-mod-list">Comercial</span></div>
        <small style="opacity:.85">Instalação, ativação, formação de equipas e suporte técnico — investimento <strong>Sob consulta</strong> conforme módulos e utilizadores.</small>
      </div>
      <div class="erp-mod-bar-acoes">
        <a id="gt-erp-mod-cta" class="btn btn-erp-pri" href="/solicitar-servico?servico=negomil-erp&amp;origem=Negomil+ERP&amp;modulos=comercial">Montar proposta sob consulta <svg><use href="#i-seta"/></svg></a>
        <a id="gt-erp-mod-wa" class="btn btn-erp-wa" href="${waDefaultModHref}" target="_blank" rel="noopener noreferrer"><svg><use href="#i-whats"/></svg> Enviar no WhatsApp</a>
      </div>
    </div>
  </div>
</section>

<section class="cs-camadas escuro" id="camadas" aria-labelledby="camadas-titulo">
  <div class="container">
    <div class="cs-cab cs-cab-escuro">
      <h2 id="camadas-titulo">Gestão empresarial em <em>5 pilares</em></h2>
      <p>Cada área do seu negócio conectada em tempo real, com conformidade fiscal e acompanhamento técnico especializado. Toque em cada pilar para explorar.</p>
    </div>
    <div class="cs-cam-grid js-camadas">
      <div class="cs-cam-alvo" aria-hidden="true">
        <i class="cam c5"></i><i class="cam c4"></i><i class="cam c3"></i><i class="cam c2"></i><i class="cam c1"><img width="198" height="188" src="/img/simbolo-branco.svg?v=4" alt=""></i>
        <b class="cs-cam-varre"></b>
      </div>
      <div class="cs-cam-lista" role="tablist" aria-label="Pilares do Negomil ERP">
        <button type="button" role="tab" class="cs-cam-item ativo" data-c="5" aria-selected="true">
          <span class="cs-cam-ic"><svg><use href="#c-dados"/></svg></span>
          <span class="cs-cam-txt"><b>Sistema Confiável</b><small>Todas as operações centralizadas numa única plataforma.</small>
            <span class="cs-cam-det">Vendas, compras, stock, RH e contabilidade integrados sem retrabalho nem folhas soltas. <em>Negomil ERP V7.1</em></span></span>
        </button>
        <button type="button" role="tab" class="cs-cam-item" data-c="4" aria-selected="false">
          <span class="cs-cam-ic"><svg><use href="#c-contrato"/></svg></span>
          <span class="cs-cam-txt"><b>Conformidade Legal &amp; AGT</b><small>Faturação eletrónica estruturada no sistema.</small>
            <span class="cs-cam-det">Referência informada no material oficial do software: certificação para emissão de faturas eletrónicas. <em>Ref. FE/9/AGT/2025</em></span></span>
        </button>
        <button type="button" role="tab" class="cs-cam-item" data-c="3" aria-selected="false">
          <span class="cs-cam-ic"><svg><use href="#c-raio"/></svg></span>
          <span class="cs-cam-txt"><b>Mais Produtividade</b><small>Menos tarefas manuais e decisões com relatórios reais.</small>
            <span class="cs-cam-det">Emissão rápida no balcão, controlo de stock imediato e fecho financeiro organizado por turno ou mês. <em>Automação operacional</em></span></span>
        </button>
        <button type="button" role="tab" class="cs-cam-item" data-c="2" aria-selected="false">
          <span class="cs-cam-ic"><svg><use href="#c-app"/></svg></span>
          <span class="cs-cam-txt"><b>Vários Setores</b><small>Adaptável à realidade de cada ramo de negócio.</small>
            <span class="cs-cam-det">9 módulos especializados: Comercial, Hoteleiro, RH, Contabilidade, Restaurante e Bar, Hospital, Escolar, Igreja e Armazém.</span></span>
        </button>
        <button type="button" role="tab" class="cs-cam-item" data-c="1" aria-selected="false">
          <span class="cs-cam-ic"><svg><use href="#i-time"/></svg></span>
          <span class="cs-cam-txt"><b>Suporte Especializado</b><small>Consultoria, implementação rápida e apoio contínuo.</small>
            <span class="cs-cam-det">Equipa técnica em Cacuaco / Vidrul (Luanda) e atendimento remoto para acompanhar a sua equipa no dia a dia. <em>GundjaTech TI</em></span></span>
        </button>
      </div>
    </div>
  </div>
</section>

<section class="cs-livre" id="servicos-erp" aria-labelledby="livre-titulo">
  <div class="container">
    <div class="cs-livre-caixa">
      <div class="cs-livre-txt">
        <h2 id="livre-titulo">Muito além do software: <em>consultoria</em>, <em>formação</em> e <em>apoio contínuo</em></h2>
        <p>A <strong>GundjaTech</strong> cuida de toda a implementação do Negomil ERP e do suporte técnico em informática da sua empresa — desde o diagnóstico inicial até o acompanhamento pós-ativação.</p>
        <div class="erp-srv-pills">
          <div class="erp-srv-pill"><strong>01 · Instalação &amp; Ativação</strong><small>Sob consulta · Negomil ERP V7.1</small></div>
          <div class="erp-srv-pill"><strong>02 · Formação de Equipas</strong><small>Sob consulta · Presencial ou remoto</small></div>
          <div class="erp-srv-pill"><strong>03 · Suporte &amp; Manutenção</strong><small>Sob consulta · Mensal ou avulso</small></div>
          <div class="erp-srv-pill"><strong>04 · Consultoria em Informática</strong><small>Sob consulta · Redes e postos TI</small></div>
        </div>
        <p style="margin-top:14px;font-size:12.5px;opacity:.78">Nota de transparência: o selo <strong>FE/9/AGT/2025</strong> refere-se à certificação apresentada pelo software Negomil ERP (V7.1). Na etapa de consultoria e ativação validamos o enquadramento fiscal e técnico aplicável à sua empresa.</p>
      </div>
      <div class="cs-orbita" aria-hidden="true">
        <div class="cs-orb-centro"><svg><use href="#c-dados"/></svg><b>Negomil ERP</b><small>V7.1 · 9 módulos</small></div>
        <div class="cs-orb-anel"><span class="o1"><svg><use href="#c-contrato"/></svg>Faturação AGT</span><span class="o2"><svg><use href="#i-time"/></svg>Formação</span><span class="o3"><svg><use href="#c-servidor"/></svg>Suporte TI</span></div>
        <div class="cs-orb-escudo"><img width="198" height="188" src="/img/simbolo-branco.svg?v=4" alt=""><span>GundjaTech ERP &amp; Suporte</span></div>
      </div>
    </div>
  </div>
</section>

<section class="cs-passos" id="etapas" aria-labelledby="passos-titulo">
  <div class="container">
    <div class="cs-cab">
      <h2 id="passos-titulo">Da consultoria ao <em>sistema em produção</em></h2>
    </div>
    <ol class="cs-linha js-linha">
      <li><span>1</span><h3>Consultoria</h3><p>Diagnóstico do negócio, escolha dos módulos certos e proposta sob consulta.</p></li>
      <li><span>2</span><h3>Instalação</h3><p>Preparação dos equipamentos, rede local e instalação segura do Negomil ERP.</p></li>
      <li><span>3</span><h3>Ativação</h3><p>Configuração fiscal, faturação eletrónica, perfis de acesso e testes reais.</p></li>
      <li><span>4</span><h3>Formação</h3><p>Treinamento prático dos utilizadores por área (vendas, stock, RH e finanças).</p></li>
      <li><span>5</span><h3>Apoio Contínuo</h3><p>Assistência técnica especializada, manutenção preventiva e acompanhamento.</p></li>
    </ol>
  </div>
</section>

<section class="cs-quem" id="setores" aria-labelledby="quem-titulo">
  <div class="container">
    <div class="cs-cab">
      <h2 id="quem-titulo">Cada setor recebe <em>o que precisa</em></h2>
    </div>
    <div class="cs-quem-abas js-quem" role="tablist" aria-label="Setores atendidos pelo Negomil ERP">
      <button type="button" role="tab" class="ativo" aria-selected="true" data-q="comercio">Comércio &amp; Armazém</button>
      <button type="button" role="tab" aria-selected="false" data-q="hosp">Restauração &amp; Hotelaria</button>
      <button type="button" role="tab" class="aba-inst" aria-selected="false" data-q="inst">Saúde, Ensino &amp; Igrejas</button>
      <button type="button" role="tab" aria-selected="false" data-q="gestao">Finanças &amp; RH</button>
    </div>
    <div class="cs-quem-paineis">
      <div class="cs-quem-painel ativo" data-q="comercio" role="tabpanel"><h3>Vendas rápidas no balcão e stock controlado ao detalhe</h3><ul class="bullets"><li>Módulo Comercial integrado ao controlo de entradas e saídas do Armazém</li><li>Emissão de faturas eletrónicas sem depender de talões manuais</li><li>Relatórios claros de vendas diárias, compras e inventário disponível</li></ul></div>
      <div class="cs-quem-painel" data-q="hosp" role="tabpanel" hidden><h3>Mesas, reservas, hóspedes e faturação sem filas</h3><ul class="bullets"><li>Módulo Restaurante e Bar para controlo de mesas, pedidos e consumos</li><li>Módulo Hoteleiro para reservas, quartos, check-in e check-out</li><li>Integração direta com o caixa e relatórios financeiros do dia</li></ul></div>
      <div class="cs-quem-painel" data-q="inst" role="tabpanel" hidden><h3>Organização administrativa para instituições de serviço</h3><ul class="bullets"><li>Módulo Hospital para registo de pacientes e gestão de serviços clínicos</li><li>Módulo Escolar para gestão académica, alunos e rotinas administrativas</li><li>Módulo Igreja para registo de membros, contribuições e agenda de atividades</li></ul></div>
      <div class="cs-quem-painel" data-q="gestao" role="tabpanel" hidden><h3>Controlo financeiro rigoroso e salários organizados</h3><ul class="bullets"><li>Módulo Contabilidade para receitas, despesas e relatórios contabilísticos</li><li>Módulo Recursos Humanos para registo de colaboradores e processamento salarial</li><li>Visão executiva consolidada para a direção tomar decisões seguras</li></ul></div>
    </div>
  </div>
</section>

<section class="diag cs-diag" id="diag-titulo-sec" aria-labelledby="diag-titulo">
  <div class="container">
    <div class="diag-caixa">
      <div class="diag-txt">
        <h2 id="diag-titulo">Peça o seu plano Negomil ERP, <em>sob consulta</em></h2>
        <p>Informe o nome da sua empresa e os contactos para receber orientação sobre os módulos adequados, prazo de implementação e condições de suporte.</p>
        <ul class="diag-itens"><li>Instalação &amp; ativação rápida</li><li>Seleção dos módulos ideais</li><li>Formação prática da equipa</li><li>Suporte técnico contínuo em Angola</li></ul>
      </div>
      <form class="diag-form js-form" novalidate>
        <label class="campo">Nome da empresa / setor*<input type="text" name="site" placeholder="Ex.: Loja Comercial em Luanda" required></label>
        <label class="campo">E-mail corporativo*<input type="email" name="email" placeholder="voce@empresa.co.ao" autocomplete="email" required></label>
        <label class="campo">WhatsApp*<input type="tel" name="telefone" placeholder="+244 900 000 000" autocomplete="tel" required></label>
        <input type="hidden" name="origem" value="negomil-erp-diagnostico">
        <button type="submit" class="btn btn-brilho">Solicitar proposta Negomil ERP <svg><use href="#i-seta"/></svg></button>
        <div class="ok" role="status"><h3>Pedido recebido!</h3><p>A nossa coordenação técnica do Negomil ERP entra em contacto consigo muito em breve.</p></div>
      </form>
    </div>
  </div>
</section>

<section class="duvida" id="contactos-angola" aria-labelledby="duvida-titulo">
  <div class="container">
    <div class="duvida-caixa">
      <h2 id="duvida-titulo">Quer ativar o Negomil ERP ou precisa de <em>suporte agora?</em></h2>
      <p>Fale diretamente com a nossa equipa técnica em <strong>${ERP_LOCATION}</strong> ou abra uma solicitação oficial com protocolo.</p>
      <div class="duvida-botoes">
        <a class="btn btn-whats" href="${waHref}" target="_blank" rel="noopener noreferrer"><svg><use href="#i-whats"/></svg> WhatsApp ${ANGOLA_WA_DISPLAY}</a>
        <a class="btn btn-vermelho" href="/solicitar-servico?servico=negomil-erp&amp;origem=Negomil+ERP">Abrir solicitação com protocolo</a>
      </div>
      <div class="erp-angola-contacts">
        <a class="erp-angola-pill" href="mailto:${ERP_CONTACT_EMAIL}"><b>E-mail:</b> ${ERP_CONTACT_EMAIL}</a>
        <span class="erp-angola-pill"><b>Base:</b> ${ERP_LOCATION}</span>
      </div>
    </div>
  </div>
</section>

<section class="secao centro" style="padding-top:20px" aria-labelledby="faq-titulo">
  <div class="container">
    <h2 id="faq-titulo">Perguntas sobre o<br><em>Negomil ERP</em></h2>
    <div class="faq-lista" style="text-align:left">
      <details open><summary>Preciso contratar todos os 9 módulos de uma só vez?</summary><p>Não. Na consultoria inicial selecionamos apenas os módulos que fazem sentido para a sua atividade (por exemplo, Comercial + Armazém, ou Restaurante e Bar + Contabilidade) e pode adicionar novos módulos conforme a empresa cresce.</p></details>
      <details><summary>O Negomil ERP emite faturas eletrónicas?</summary><p>Sim. O sistema Negomil ERP (V7.1) apresenta a referência de certificação FE/9/AGT/2025 para emissão de faturas eletrónicas, substituindo documentos manuais e agilizando a gestão fiscal do negócio.</p></details>
      <details><summary>Como funciona o preço da implementação e do suporte?</summary><p>Todos os planos são <strong>Sob consulta</strong>, calculados de acordo com os módulos escolhidos, número de postos/utilizadores, formação da equipa e modalidade de suporte (contrato mensal ou assistência avulsa).</p></details>
      <details><summary>A GundjaTech também dá formação aos utilizadores?</summary><p>Sim. Além da instalação, ativação e configuração técnica, formamos operadores de caixa, gestores de stock, equipa de RH e contabilidade para utilizarem o sistema com segurança.</p></details>
      <details><summary>Onde fica o suporte presencial e atendem outras províncias?</summary><p>A nossa base operacional de consultoria e suporte técnico fica em <strong>Cacuaco / Vidrul — Luanda, Angola</strong> (WhatsApp ${ANGOLA_WA_DISPLAY} | ${ERP_CONTACT_EMAIL}), com atendimento presencial em Luanda e suporte remoto para outras regiões.</p></details>
    </div>
  </div>
</section>`;

    const dockHtml = `<nav class="dock" aria-label="Navegação">
  <a href="#modulos" class="esconde">9 Módulos</a>
  <a href="#camadas" class="esconde">Pilares</a>
  <button type="button" class="destaque js-abrir">Pedir proposta <svg><use href="#i-seta"/></svg></button>
  <a href="#faq-titulo" class="esconde">Perguntas</a>
  <button type="button" class="js-mais" aria-expanded="false" aria-controls="menu-mais">Mais</button>
</nav>
<div class="menu-mais" id="menu-mais"><a href="#modulos">9 Módulos</a><a href="#camadas">5 Pilares</a><a href="#etapas">Implementação</a><a href="#contactos-angola">Contacto Angola</a><a href="/servicos">Todos os serviços</a></div>`;

    const cadastroModalHtml = `<dialog class="janela cadastro" id="cadastro" aria-labelledby="cadastro-titulo">
  <button type="button" class="fechar js-fechar-cadastro" aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  <div class="cad-grid">
    <aside class="cad-lado">
      <div class="cadastro-topo cs-cad-topo" aria-hidden="true">
        <div class="cs-cad-score"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="cs-score-fundo"/><circle cx="60" cy="60" r="50" class="cs-cad-anel"/></svg><b><svg style="width:36px;height:36px"><use href="#c-dados"/></svg></b></div>
        <span class="cad-selo">Sob consulta</span>
      </div>
      <div class="cad-texto">
        <span class="cad-tag">Negomil ERP V7.1</span>
        <h2 id="cadastro-titulo">Solicite sua proposta <em>Negomil ERP</em></h2>
        <p class="cad-sub">Indique o ramo da sua empresa e os módulos desejados. A equipa GundjaTech em Angola responde com orientação técnica e proposta sob consulta.</p>
        <div class="cad-nota"><span class="est">★★★★★</span><b>FE/9/AGT/2025</b></div>
      </div>
    </aside>
    <div class="cad-direita js-cad-direita">
      <form class="form js-form cad-form" novalidate>
        <label class="campo cheio">Nome*<input type="text" name="nome" autocomplete="name" required></label>
        <label class="campo cheio">Empresa / Setor*<input type="text" name="site" placeholder="Ex.: Comercial, Restaurante, Hotel, Escola..." required></label>
        <label class="campo cheio">WhatsApp*<input type="tel" name="telefone" autocomplete="tel" placeholder="+244 900 000 000" required></label>
        <label class="campo cheio">E-mail*<input type="email" name="email" autocomplete="email" placeholder="voce@empresa.co.ao" required></label>
        <label class="campo cheio">Módulos ou necessidade (opcional)<textarea name="mensagem" rows="3" placeholder="Ex.: Comercial + Armazém, formação de utilizadores, suporte mensal..."></textarea></label>
        <input type="hidden" name="campanha" value="negomil-erp">
        <div class="cheio"><button type="submit" class="btn btn-brilho cad-enviar">Quero proposta Negomil ERP <svg><use href="#i-seta"/></svg></button></div>
        <div class="ok" role="status"><h3>Pedido feito!</h3><p>A nossa coordenação técnica de Negomil ERP vai falar consigo em breve.</p></div>
      </form>
    </div>
  </div>
</dialog>`;

    const janelaModalHtml = `<dialog class="janela" id="janela" aria-labelledby="janela-titulo">
  <button type="button" class="fechar js-fechar" aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  <form class="form js-form" novalidate>
    <div class="cheio"><h2 id="janela-titulo">Proposta <em>Negomil ERP</em></h2><p style="color:#A9B1CC;font-size:13px;margin-top:8px">Instalação, ativação, formação e suporte técnico sob consulta.</p></div>
    <label class="campo cheio">Nome*<input type="text" name="nome" autocomplete="name" required></label>
    <label class="campo">WhatsApp*<input type="tel" name="telefone" autocomplete="tel" placeholder="+244 900 000 000" required></label>
    <label class="campo">E-mail*<input type="email" name="email" autocomplete="email" required></label>
    <label class="campo cheio">Empresa / Setor<input type="text" name="site" placeholder="Ex.: Loja, Restaurante, Clínica..."></label>
    <label class="campo cheio">Módulos desejados (opcional)<textarea name="mensagem" rows="3" placeholder="Ex.: Comercial, Armazém, Contabilidade..."></textarea></label>
    <input type="hidden" name="campanha" value="negomil-erp">
    <div class="cheio"><button type="submit" class="btn">Solicitar proposta sob consulta <svg><use href="#i-seta"/></svg></button></div>
    <div class="ok" role="status"><h3>Recebido!</h3><p>A equipa GundjaTech ERP entrará em contacto em breve.</p></div>
  </form>
</dialog>`;

    return renderCiberStyleLayoutShell({
        title: 'Negomil ERP & Faturação Eletrónica | GundjaTech',
        description:
            'Consultoria, instalação, ativação, formação e suporte técnico do Negomil ERP (V7.1 • Ref. FE/9/AGT/2025) com 9 módulos integrados pela GundjaTech em Angola.',
        url: `${cleanBase}/negomil-erp`,
        canonicalPath: '/negomil-erp',
        bodyTema: 'erp',
        user: opts.user,
        mainHtml,
        dockHtml,
        chatInviteText: 'Quer ativar o Negomil ERP ou tirar dúvidas sobre os 9 módulos?',
        mobileWaHref: waHref,
        mobileWaLabel: `WhatsApp Angola ${ANGOLA_WA_DISPLAY}`,
        cadastroModalHtml,
        janelaModalHtml,
        extraHeadHtml: NEGOMIL_CIBER_ADDON_CSS,
        extraBodyEndHtml: NEGOMIL_INTERACTIVE_SCRIPT,
        jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'WebPage',
                    '@id': `${cleanBase}/negomil-erp#pagina`,
                    url: `${cleanBase}/negomil-erp`,
                    name: 'Negomil ERP & Faturação Eletrónica | GundjaTech',
                    description:
                        'Instalação, ativação, formação e suporte técnico do sistema de gestão e faturação eletrónica Negomil ERP (V7.1) com 9 módulos integrados.',
                    inLanguage: 'pt-BR',
                    isPartOf: { '@type': 'WebSite', '@id': '/#site', name: 'GundjaTech', url: '/' }
                },
                {
                    '@type': 'Service',
                    '@id': `${cleanBase}/negomil-erp#servico`,
                    name: 'Implementação & Suporte Negomil ERP',
                    serviceType: 'Implementação de ERP, Faturação Eletrónica e Suporte Técnico em Informática',
                    provider: { '@id': '/#organizacao' },
                    areaServed: { '@type': 'Country', name: 'Angola' }
                }
            ]
        }
    });
}
