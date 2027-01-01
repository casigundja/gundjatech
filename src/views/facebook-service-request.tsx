import { renderPublicLayoutShell, type PublicAuthUser } from './public-blade-templates';
import { NEGOMIL_ERP_MODULES } from './negomil-erp';

export interface ServiceOption {
    id: number | null;
    name: string;
    slug: string;
    category?: string | null;
    summary?: string | null;
}

export interface AttributionParams {
    origem: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmContent?: string;
    utmTerm?: string;
    fbclid?: string;
}

export interface FacebookServiceRequestProps {
    appUrl: string;
    services: ServiceOption[];
    selectedSlug?: string | null;
    selectedServiceId?: number | null;
    selectedErpModules?: string[];
    whatsappDigits: string;
    whatsappDisplay: string;
    companyEmail: string;
    user?: PublicAuthUser | null;
    attribution: AttributionParams;
    errorMessage?: string | null;
    submitted?: {
        protocol: string;
        serviceTitle?: string | null;
    } | null;
}

function escapeHtml(str: unknown): string {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getCategoryIconSvg(category?: string | null, slug?: string): string {
    const raw = `${category || ''} ${slug || ''}`.toLowerCase();
    if (raw.includes('erp') || raw.includes('negomil') || raw.includes('fatur') || raw.includes('suporte')) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
    }
    if (raw.includes('loja') || raw.includes('ecommerce') || raw.includes('commerce')) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>';
    }
    if (raw.includes('landing')) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>';
    }
    if (raw.includes('sistema') || raw.includes('software') || raw.includes('portal') || raw.includes('desenvolvimento')) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
    }
    if (raw.includes('trafego') || raw.includes('ads') || raw.includes('marketing') || raw.includes('meta') || raw.includes('google')) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>';
    }
    if (raw.includes('ciber') || raw.includes('segur') || raw.includes('dns') || raw.includes('dominio') || raw.includes('infra')) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>';
    }
    if (raw.includes('outro') || raw.includes('custom')) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" x2="22" y1="12" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
}

const SCOPED_LP_STYLES = `<style>
.gt-fb-hp{position:absolute!important;left:-9999px!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important}
.gt-fb-hidden{display:none!important}
.gt-fb-label-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.gt-fb-label-row span{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#F6CD63}
.gt-fb-label-row small{font-size:11.5px;color:#A9B1CC;font-weight:500}
.gt-fb-srv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.gt-fb-srv-opt{position:relative;display:flex;align-items:flex-start;gap:10px;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#fff;cursor:pointer;transition:border-color .18s,background .18s,box-shadow .18s;user-select:none}
.gt-fb-srv-opt:hover{border-color:rgba(242,194,48,.55);background:rgba(255,255,255,.08)}
.gt-fb-srv-opt input[type=radio]{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.gt-fb-srv-opt:has(input:checked),.gt-fb-srv-opt.is-selected{border-color:#F2C230;background:rgba(242,194,48,.14);box-shadow:0 0 0 1px rgba(242,194,48,.45)}
.gt-fb-srv-ic{width:32px;height:32px;border-radius:9px;background:rgba(255,255,255,.08);color:#F6CD63;display:inline-flex;align-items:center;justify-content:center;flex:none;transition:background .18s,color .18s}
.gt-fb-srv-ic svg{width:17px;height:17px}
.gt-fb-srv-opt:has(input:checked) .gt-fb-srv-ic,.gt-fb-srv-opt.is-selected .gt-fb-srv-ic{background:#F2C230;color:#063B5C}
.gt-fb-srv-txt{min-width:0;flex:1}
.gt-fb-srv-title{display:block;font-size:12.5px;font-weight:700;line-height:1.25;color:#fff}
.gt-fb-srv-sub{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:11px;line-height:1.35;color:#A9B1CC;margin-top:2px}
.gt-fb-urg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
.gt-fb-urg-pill{position:relative;display:flex;align-items:center;justify-content:center;text-align:center;min-height:40px;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#E7F0F5;font-size:12px;font-weight:600;cursor:pointer;transition:border-color .18s,background .18s,color .18s}
.gt-fb-urg-pill input{position:absolute;opacity:0;width:1px;height:1px}
.gt-fb-urg-pill:hover{border-color:rgba(242,194,48,.55)}
.gt-fb-urg-pill:has(input:checked),.gt-fb-urg-pill.is-selected{background:#F2C230;border-color:#F2C230;color:#063B5C;font-weight:800}
.gt-fb-erp-box{padding:14px;border-radius:14px;background:rgba(22,116,154,.14);border:1px solid rgba(242,194,48,.38);display:grid;gap:12px}
.gt-fb-erp-mods{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.gt-fb-erp-chip{position:relative;display:flex;align-items:center;gap:6px;padding:7px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:rgba(6,59,92,.55);color:#E7F0F5;font-size:11.5px;font-weight:600;cursor:pointer;user-select:none}
.gt-fb-erp-chip input{accent-color:#F2C230;width:14px;height:14px;margin:0}
.gt-fb-erp-chip:has(input:checked){border-color:#F2C230;background:rgba(242,194,48,.18);color:#FFFFFF;font-weight:700}
.gt-fb-erp-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media (max-width:600px){.gt-fb-erp-mods,.gt-fb-erp-row{grid-template-columns:1fr 1fr}}
.gt-fb-copy-btn{border:1px solid rgba(242,194,48,.5);background:rgba(242,194,48,.12);color:#F2C230;font-size:11.5px;font-weight:700;padding:5px 11px;border-radius:999px;cursor:pointer;transition:background .16s,color .16s}
.gt-fb-copy-btn:hover{background:#F2C230;color:#063B5C}
.gt-fb-receipt-actions{margin-top:18px;display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.gt-fb-receipt-wa{display:inline-flex;align-items:center;gap:8px;padding:11px 18px;border-radius:999px;background:#25D366;color:#fff!important;font-size:.86rem;font-weight:800;text-decoration:none!important;transition:background .16s,transform .16s}
.gt-fb-receipt-wa:hover{background:#1EBE5A;transform:translateY(-1px)}
.gt-fb-receipt-wa svg{width:17px;height:17px}
.gt-fb-receipt-new{font-size:12.5px;color:#B8D4E6;text-decoration:underline;margin-top:14px;display:inline-block}
.gt-fb-receipt-new:hover{color:#F2C230}
.garantias.ct-canais .g-card.ct-card.gt-fb-step-card h3{white-space:normal;line-height:1.3;margin-top:14px}
.gt-fb-cases-strip{margin-top:24px;display:flex;flex-wrap:wrap;gap:8px;max-width:440px}
.gt-fb-case-pill{font-size:11.5px;font-weight:600;color:#E7F0F5;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);padding:5px 11px;border-radius:999px}
@media (max-width:600px){
  .gt-fb-srv-grid,.gt-fb-urg-grid{grid-template-columns:1fr}
  .hm-form{padding:22px 18px}
}
</style>`;

const CLIENT_ENHANCEMENT_SCRIPT = `<script>
(function(){
  var form=document.getElementById('gt-fb-service-form');
  if(form){
    var srvRadios=form.querySelectorAll('input[name="service_choice"]');
    var srvId=document.getElementById('gt-service-id');
    var srvName=document.getElementById('gt-service-name');
    var customWrap=document.getElementById('gt-custom-service-wrap');
    var customInput=document.getElementById('gt-custom-service-input');
    var erpWrap=document.getElementById('gt-erp-options-wrap');
    function syncService(){
      var checked=form.querySelector('input[name="service_choice"]:checked');
      form.querySelectorAll('.gt-fb-srv-opt').forEach(function(el){
        el.classList.toggle('is-selected',Boolean(checked&&el.contains(checked)));
      });
      if(!checked)return;
      if(srvId)srvId.value=checked.getAttribute('data-id')||'';
      if(srvName)srvName.value=checked.getAttribute('data-name')||'';
      var isOther=checked.value==='outro-servico';
      if(customWrap)customWrap.classList.toggle('gt-fb-hidden',!isOther);
      if(customInput)customInput.required=isOther;
      var valLow=(checked.value||'').toLowerCase();
      var catLow=(checked.getAttribute('data-category')||'').toLowerCase();
      var isErp=catLow==='erp'||valLow.indexOf('negomil')!==-1||valLow.indexOf('erp')!==-1;
      if(erpWrap)erpWrap.classList.toggle('gt-fb-hidden',!isErp);
    }
    srvRadios.forEach(function(r){r.addEventListener('change',syncService);});
    syncService();

    var urgRadios=form.querySelectorAll('input[name="urgency"]');
    function syncUrgency(){
      var checked=form.querySelector('input[name="urgency"]:checked');
      form.querySelectorAll('.gt-fb-urg-pill').forEach(function(el){
        el.classList.toggle('is-selected',Boolean(checked&&el.contains(checked)));
      });
    }
    urgRadios.forEach(function(r){r.addEventListener('change',syncUrgency);});
    syncUrgency();

    var fileInput=form.querySelector('.js-anexo');
    var fileLabel=form.querySelector('.js-anexo-nome');
    if(fileInput&&fileLabel){
      fileInput.addEventListener('change',function(){
        fileLabel.textContent=(fileInput.files&&fileInput.files.length>0)?fileInput.files[0].name:'Anexar briefing (opcional)';
      });
    }

    form.addEventListener('submit',function(){
      var btn=document.getElementById('gt-submit-btn');
      if(btn){btn.disabled=true;btn.textContent='Enviando solicitação...';}
    });
  }

  var copyBtn=document.getElementById('gt-copy-protocol-btn');
  if(copyBtn){
    copyBtn.addEventListener('click',function(){
      var code=copyBtn.getAttribute('data-protocol')||'';
      if(!code||!navigator.clipboard||!navigator.clipboard.writeText)return;
      navigator.clipboard.writeText(code).then(function(){
        copyBtn.textContent='Copiado ✓';
        setTimeout(function(){copyBtn.textContent='Copiar';},2200);
      }).catch(function(){});
    });
  }

  var meta=document.getElementById('gt-fb-lead-meta');
  if(meta&&typeof window.fbq==='function'){
    try{
      window.fbq('track','Lead',{
        content_name:meta.getAttribute('data-service')||'Solicitação de Serviço GundjaTech',
        content_category:'Facebook Landing Page'
      });
    }catch(e){}
  }
})();
</script>`;

export function renderFacebookServiceRequestHtml(props: FacebookServiceRequestProps): string {
    const {
        appUrl,
        services,
        selectedSlug,
        selectedServiceId,
        selectedErpModules = [],
        whatsappDigits,
        whatsappDisplay,
        companyEmail,
        user,
        attribution,
        errorMessage,
        submitted
    } = props;

    const cleanBase = appUrl.replace(/\/+$/, '');
    const canonicalUrl = `${cleanBase}/solicitar-servico`;
    const pageTitle = submitted
        ? `Protocolo ${submitted.protocol} • Solicitação Recebida | GundjaTech`
        : 'Solicitar Serviço | GundjaTech';
    const pageDescription =
        'Solicite sites profissionais, lojas virtuais, sistemas sob medida, tráfego pago ou cibersegurança com a GundjaTech. Protocolo imediato e resposta em até 4h úteis.';

    const allOptions: ServiceOption[] = [
        ...services,
        {
            id: null,
            name: 'Outro Serviço / Consultoria',
            slug: 'outro-servico',
            category: 'custom',
            summary: 'Projetos sob medida, automação ou consultoria digital'
        }
    ];

    const matchedIndex = allOptions.findIndex((s) => {
        if (selectedServiceId && s.id && s.id === selectedServiceId) return true;
        if (selectedSlug && s.slug.toLowerCase() === selectedSlug.toLowerCase()) return true;
        return false;
    });
    const defaultIndex = matchedIndex >= 0 ? matchedIndex : 0;
    const defaultOption = allOptions[defaultIndex];

    const directWaHref = `https://wa.me/${encodeURIComponent(whatsappDigits)}?text=${encodeURIComponent(
        'Olá equipe GundjaTech! Vim pelo Facebook e gostaria de solicitar um serviço.'
    )}`;

    const submittedWaHref = submitted
        ? `https://wa.me/${encodeURIComponent(whatsappDigits)}?text=${encodeURIComponent(
              `Olá GundjaTech! Acabei de enviar minha solicitação pelo Facebook.\nProtocolo: ${submitted.protocol}${
                  submitted.serviceTitle ? `\nServiço: ${submitted.serviceTitle}` : ''
              }`
          )}`
        : directWaHref;

    const serviceCardsHtml = allOptions
        .map((srv, idx) => {
            const isChecked = idx === defaultIndex;
            const iconSvg = getCategoryIconSvg(srv.category, srv.slug);
            return `
            <label class="gt-fb-srv-opt ${isChecked ? 'is-selected' : ''}">
              <input type="radio" name="service_choice" value="${escapeHtml(srv.slug)}" data-id="${srv.id ?? ''}" data-name="${escapeHtml(srv.name)}" data-category="${escapeHtml(srv.category || '')}" ${isChecked ? 'checked' : ''} required>
              <span class="gt-fb-srv-ic">${iconSvg}</span>
              <span class="gt-fb-srv-txt">
                <span class="gt-fb-srv-title">${escapeHtml(srv.name)}</span>
                ${srv.summary ? `<span class="gt-fb-srv-sub">${escapeHtml(srv.summary)}</span>` : ''}
              </span>
            </label>`;
        })
        .join('\n');

    const errorBannerHtml = errorMessage
        ? `<div class="cheio gt-auto-alert" role="alert" style="background:rgba(242,46,62,.15);border:1px solid rgba(242,46,62,.45);color:#fff;padding:12px 16px;border-radius:12px;font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:12px">
             <span>${escapeHtml(errorMessage)}</span>
             <button type="button" onclick="this.closest('.gt-auto-alert').remove()" aria-label="Fechar aviso" style="background:none;border:none;color:#fff;font-size:18px;cursor:pointer">&times;</button>
           </div>`
        : '';

    const rightColumnHtml = submitted
        ? `<div class="form hm-form enviado" id="formulario-solicitacao">
             <div id="gt-fb-lead-meta" data-service="${escapeHtml(submitted.serviceTitle || 'Solicitação de Serviço')}" style="display:none"></div>
             <div class="ok" role="status" style="display:block">
               <h3>Solicitação enviada com sucesso!</h3>
               <p>Recebemos o seu pedido e enviamos uma confirmação para o seu e-mail.${
                   submitted.serviceTitle
                       ? ` Serviço selecionado: <strong>${escapeHtml(submitted.serviceTitle)}</strong>.`
                       : ''
               } Um diretor da GundjaTech responde em até 4 horas úteis.</p>

               <div class="gt-protocol-receipt">
                 <div class="gt-protocol-badge">
                   <span class="gt-protocol-label">Protocolo:</span>
                   <span class="gt-protocol-code">${escapeHtml(submitted.protocol)}</span>
                   <button type="button" id="gt-copy-protocol-btn" data-protocol="${escapeHtml(submitted.protocol)}" class="gt-fb-copy-btn">Copiar</button>
                 </div>
                 <a href="/acompanhar-solicitacao?protocol=${encodeURIComponent(submitted.protocol)}" class="gt-protocol-cta">Acompanhar solicitação →</a>
               </div>

               <div class="gt-fb-receipt-actions">
                 <a href="${submittedWaHref}" target="_blank" rel="noopener noreferrer" class="gt-fb-receipt-wa">
                   <svg><use href="#i-whats"/></svg>
                   <span>Agilizar atendimento no WhatsApp</span>
                 </a>
               </div>

               <a href="/solicitar-servico" class="gt-fb-receipt-new">Enviar uma nova solicitação</a>
             </div>
           </div>`
        : `<form id="gt-fb-service-form" action="/solicitar-servico" method="POST" enctype="multipart/form-data" class="form hm-form">
             ${errorBannerHtml}

             <input type="hidden" id="gt-service-id" name="service_id" value="${defaultOption?.id ?? ''}">
             <input type="hidden" id="gt-service-name" name="service_name" value="${escapeHtml(defaultOption?.name || '')}">
             <input type="hidden" name="origem" value="${escapeHtml(attribution.origem)}">
             <input type="hidden" name="utm_source" value="${escapeHtml(attribution.utmSource || '')}">
             <input type="hidden" name="utm_medium" value="${escapeHtml(attribution.utmMedium || '')}">
             <input type="hidden" name="utm_campaign" value="${escapeHtml(attribution.utmCampaign || '')}">
             <input type="hidden" name="utm_content" value="${escapeHtml(attribution.utmContent || '')}">
             <input type="hidden" name="utm_term" value="${escapeHtml(attribution.utmTerm || '')}">
             <input type="hidden" name="fbclid" value="${escapeHtml(attribution.fbclid || '')}">
             <div class="gt-fb-hp" aria-hidden="true">
               <label for="gt-website-hp">Não preencha este campo</label>
               <input id="gt-website-hp" type="text" name="website_hp" tabindex="-1" autocomplete="off" value="">
             </div>

             <div class="cheio">
               <div class="gt-fb-label-row">
                 <span>1. Escolha o serviço desejado*</span>
                 <small>Orçamento gratuito</small>
               </div>
               <div class="gt-fb-srv-grid" role="radiogroup" aria-label="Serviço desejado">
                 ${serviceCardsHtml}
               </div>
             </div>

             <label id="gt-custom-service-wrap" class="campo cheio ${defaultOption?.slug === 'outro-servico' ? '' : 'gt-fb-hidden'}">Qual serviço ou solução você precisa?*
               <input id="gt-custom-service-input" type="text" name="custom_service_title" maxlength="140" placeholder="Ex.: Integração de WhatsApp, equipamentos de informática, automação...">
             </label>

             <div id="gt-erp-options-wrap" class="cheio gt-fb-erp-box ${
                 defaultOption && (String(defaultOption.category || '').toLowerCase() === 'erp' || String(defaultOption.slug || '').toLowerCase().includes('erp') || selectedErpModules.length > 0)
                     ? ''
                     : 'gt-fb-hidden'
             }">
               <div class="gt-fb-label-row" style="margin-bottom:0">
                 <span>Módulos Negomil ERP desejados (opcional)</span>
                 <small>Sob consulta</small>
               </div>
               <div class="gt-fb-erp-mods">
                 ${NEGOMIL_ERP_MODULES.map((m) => {
                     const checked = selectedErpModules.includes(m.slug);
                     return `<label class="gt-fb-erp-chip">
                       <input type="checkbox" name="erp_modules" value="${escapeHtml(m.name)}" ${checked ? 'checked' : ''}>
                       <span>${escapeHtml(m.name)}</span>
                     </label>`;
                 }).join('')}
               </div>
               <div class="gt-fb-erp-row">
                 <label class="campo" style="margin:0">Modalidade desejada
                   <select name="erp_service_type" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:#04263D;color:#fff;font-size:13px">
                     <option value="Implementação completa (Instalação + Ativação)">Implementação completa</option>
                     <option value="Formação de equipa / utilizadores">Formação de equipa</option>
                     <option value="Suporte técnico contínuo / manutenção">Suporte contínuo</option>
                     <option value="Consultoria em informática + ERP">Consultoria TI + ERP</option>
                   </select>
                 </label>
                 <label class="campo" style="margin:0">Nº de postos / utilizadores
                   <input type="text" name="erp_users_count" maxlength="30" placeholder="Ex.: 1 a 5 postos">
                 </label>
               </div>
             </div>

             <label class="campo">Nome completo*
               <input type="text" name="contact_name" autocomplete="name" maxlength="120" value="${escapeHtml(user?.name || '')}" placeholder="Ex.: Maria Silva" required>
             </label>

             <label class="campo">WhatsApp / Telefone*
               <input type="tel" name="phone" autocomplete="tel" maxlength="32" value="${escapeHtml(user?.phone || '')}" placeholder="+55 (11) 90000-0000" required>
             </label>

             <label class="campo">Seu e-mail*
               <input type="email" name="email" autocomplete="email" maxlength="160" value="${escapeHtml(user?.email || '')}" placeholder="voce@exemplo.com" required>
             </label>

             <label class="campo">Empresa ou negócio
               <input type="text" name="company_name" autocomplete="organization" maxlength="120" placeholder="Opcional">
             </label>

             <div class="campo cheio">
               Prazo desejado
               <div class="gt-fb-urg-grid" role="radiogroup" aria-label="Prazo desejado">
                 <label class="gt-fb-urg-pill">
                   <input type="radio" name="urgency" value="urgente">
                   <span>Urgente (esta semana)</span>
                 </label>
                 <label class="gt-fb-urg-pill is-selected">
                   <input type="radio" name="urgency" value="30_dias" checked>
                   <span>Em até 30 dias</span>
                 </label>
                 <label class="gt-fb-urg-pill">
                   <input type="radio" name="urgency" value="1_3_meses">
                   <span>Em 1 a 3 meses</span>
                 </label>
                 <label class="gt-fb-urg-pill">
                   <input type="radio" name="urgency" value="pesquisando">
                   <span>Só cotando valores</span>
                 </label>
               </div>
             </div>

             <label class="campo cheio">Conte brevemente o que você precisa*
               <textarea name="description" rows="4" maxlength="3000" placeholder="Conte um pouco sobre o projeto, objetivo, funcionalidades ou referências" required></textarea>
             </label>

             <div class="cheio hm-form-acoes">
               <label class="hm-anexo">
                 <input type="file" name="attachment" class="js-anexo" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.zip,.txt">
                 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/></svg>
                 <span class="js-anexo-nome">Anexar briefing (opcional)</span>
               </label>

               <button type="submit" id="gt-submit-btn" class="btn">Enviar solicitação <svg><use href="#i-seta"/></svg></button>
             </div>

             <p class="cheio hm-lgpd">Seus dados são usados só para responder à sua solicitação (LGPD).</p>
           </form>`;

    const contentHtml = `${SCOPED_LP_STYLES}
<section class="hm-contato ct-topo" id="solicitar-servico" aria-labelledby="fb-servico-titulo">
  <div class="container hm-contato-grid">
    <div class="hm-contato-txt">
      <p class="ct-kicker">Solicitação de Serviço · GundjaTech</p>
      <h1 id="fb-servico-titulo">${
          submitted
              ? 'Solicitação recebida — <em>protocolo gerado</em>'
              : 'Solicite seu serviço — <em>proposta sob medida</em>'
      }</h1>
      <p>${
          submitted
              ? 'Seu pedido já foi registrado no sistema da GundjaTech. Acompanhe o andamento online ou agilize direto pelo WhatsApp.'
              : 'Escolha o serviço desejado e conte o que você precisa. Geramos um protocolo imediato e um diretor da GundjaTech responde em até 4 horas úteis.'
      }</p>

      <p class="ct-prova"><span>★★★★★</span> <b>5.0</b> no Google · 500+ projetos entregues · 15 anos de experiência</p>

      <ul class="hm-contato-canais">
        <li>
          <a class="ct-whats-destaque" href="${directWaHref}" target="_blank" rel="noopener noreferrer">
            <svg><use href="#i-whats"/></svg>
            <span><small>Prefere conversar agora?</small>Chamar no WhatsApp</span>
          </a>
        </li>
        <li>
          <a href="/acompanhar-solicitacao">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <span><small>Já possui protocolo?</small>Acompanhar solicitação</span>
          </a>
        </li>
        <li>
          <a href="mailto:${escapeHtml(companyEmail)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
            <span><small>E-mail oficial</small>${escapeHtml(companyEmail)}</span>
          </a>
        </li>
      </ul>

      <div class="gt-fb-cases-strip" aria-label="Clientes e projetos GundjaTech">
        <span class="gt-fb-case-pill">KLASSE</span>
        <span class="gt-fb-case-pill">Instituto Paraíso do Saber</span>
        <span class="gt-fb-case-pill">Cotech Contabilidade</span>
        <span class="gt-fb-case-pill">Laurinita Distribuidora</span>
        <span class="gt-fb-case-pill">RACHI</span>
      </div>
    </div>

    ${rightColumnHtml}
  </div>
</section>

<section class="garantias ct-canais" id="como-funciona" aria-labelledby="como-funciona-titulo">
  <div class="container">
    <div class="garantias-topo">
      <h2 id="como-funciona-titulo">Como funciona o seu <em>atendimento</em></h2>
      <p>Do primeiro contato à entrega final, com escopo claro, prazo em contrato e acompanhamento online pelo Portal do Cliente.</p>
    </div>

    <div class="g-grade js-garantias">
      <article class="g-card ct-card gt-fb-step-card">
        <header>
          <span class="sb-ordem">Passo 01</span>
          <h3>Envie sua solicitação em 2 minutos</h3>
          <p>Selecione o serviço no formulário acima e descreva sua necessidade. Seu protocolo oficial é emitido na hora.</p>
        </header>
      </article>

      <article class="g-card ct-card gt-fb-step-card">
        <header>
          <span class="sb-ordem">Passo 02</span>
          <h3>Proposta sob medida em até 4h úteis</h3>
          <p>Nossa equipe analisa o escopo e retorna pelo WhatsApp e e-mail com solução técnica, cronograma e investimento transparentes.</p>
        </header>
      </article>

      <article class="g-card ct-card gt-fb-step-card">
        <header>
          <span class="sb-ordem">Passo 03</span>
          <h3>Acompanhamento em tempo real</h3>
          <p>Com o código GNDJ-... e o Portal do Cliente GundjaTech, você acompanha aprovações, entregas e evolução do projeto.</p>
        </header>
      </article>

      <article class="g-card ct-card gt-fb-step-card">
        <header>
          <span class="sb-ordem">Atendimento Global</span>
          <h3><a href="${directWaHref}" target="_blank" rel="noopener noreferrer">WhatsApp ${escapeHtml(whatsappDisplay)}</a></h3>
          <p>Atendemos empresas no Brasil, Angola, Portugal, África do Sul e exterior, em português e inglês.</p>
        </header>
      </article>
    </div>

    <p class="ct-rodape">GundjaTech Engenharia Digital &amp; Tecnologia · Conheça nossos <a href="/portfolio">cases e projetos entregues</a> ou veja <a href="/servicos">todos os serviços</a>.</p>
  </div>
</section>

<section class="secao centro hm-faq" id="perguntas" aria-labelledby="faq-titulo">
  <div class="container">
    <h2 id="faq-titulo">Perguntas <em>frequentes</em></h2>
    <div class="faq-lista" style="text-align:left">
      <details open>
        <summary><h3 class="faq-q">Solicitar orçamento tem algum custo?</h3></summary>
        <p>Não. O envio da solicitação, o diagnóstico inicial e a proposta comercial são 100% gratuitos e sem compromisso.</p>
      </details>
      <details>
        <summary><h3 class="faq-q">Em quanto tempo a GundjaTech responde?</h3></summary>
        <p>Um diretor ou especialista da GundjaTech retorna em até 4 horas úteis pelo WhatsApp e e-mail. Assim que você envia o formulário, o protocolo já fica ativo.</p>
      </details>
      <details>
        <summary><h3 class="faq-q">Vocês atendem clientes fora do Brasil?</h3></summary>
        <p>Sim. Atendemos empresas em Angola, Portugal, África do Sul, Brasil e outros países, com atendimento completo em português e inglês.</p>
      </details>
      <details>
        <summary><h3 class="faq-q">Como acompanho o andamento do meu pedido?</h3></summary>
        <p>Ao enviar o formulário você recebe um protocolo no formato <strong>GNDJ-...</strong> e pode consultar cada etapa em tempo real em <a href="/acompanhar-solicitacao">Acompanhar solicitação</a>.</p>
      </details>
    </div>
  </div>
</section>
${CLIENT_ENHANCEMENT_SCRIPT}`;

    return renderPublicLayoutShell({
        title: pageTitle,
        description: pageDescription,
        url: canonicalUrl,
        user,
        contentHtml
    });
}
