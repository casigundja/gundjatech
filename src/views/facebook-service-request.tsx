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
        whatsappSent?: boolean;
        signupClaimUrl?: string | null;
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

function resolveServiceGroup(srv: ServiceOption): 'erp' | 'web' | 'mkt' | 'other' {
    const raw = `${srv.category || ''} ${srv.slug || ''} ${srv.name || ''}`.toLowerCase();
    if (srv.slug === 'outro-servico' || raw.includes('outro') || raw.includes('custom')) return 'other';
    if (raw.includes('negomil') || raw.includes('erp') || raw.includes('suporte') || raw.includes('informática') || raw.includes('informatica')) return 'erp';
    if (raw.includes('trafego') || raw.includes('tráfego') || raw.includes('ads') || raw.includes('meta') || raw.includes('google') || raw.includes('marketing') || raw.includes('seo')) return 'mkt';
    return 'web';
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
#solicitar-servico{padding-top:116px;padding-bottom:76px}
#solicitar-servico .hm-contato-grid{align-items:start;gap:clamp(28px,4vw,56px)}
#solicitar-servico .hm-form{font-family:"Plus Jakarta Sans",system-ui,-apple-system,sans-serif;display:block!important;padding:28px 26px!important;background:#0B0D18!important;border:1px solid rgba(228,163,24,.26)!important;border-radius:22px!important;box-shadow:0 24px 64px rgba(0,0,0,.48)!important}
.gt-wiz-shell{display:flex;flex-direction:column;gap:20px}
.gt-wiz-head{display:flex;flex-direction:column;gap:12px;padding-bottom:16px;border-bottom:1px solid rgba(255,255,255,.09)}
.gt-wiz-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.gt-wiz-step-btn{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:11px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.025);color:#9DA5BE;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;text-align:left;transition:all .18s ease}
.gt-wiz-step-btn:hover{border-color:rgba(228,163,24,.35);color:#FFFFFF}
.gt-wiz-step-num{width:22px;height:22px;border-radius:999px;background:rgba(255,255,255,.08);color:#D4D8E8;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex:none}
.gt-wiz-step-btn.is-active{border-color:rgba(228,163,24,.65);background:rgba(228,163,24,.12);color:#FFFFFF}
.gt-wiz-step-btn.is-active .gt-wiz-step-num{background:#E4A318;color:#05060F}
.gt-wiz-step-btn.is-done{border-color:rgba(228,163,24,.28);color:#E4E8F2}
.gt-wiz-step-btn.is-done .gt-wiz-step-num{background:rgba(228,163,24,.24);color:#F5CA5C}
.gt-wiz-progress{width:100%;height:3px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden}
.gt-wiz-progress-bar{height:100%;border-radius:999px;background:linear-gradient(90deg,#E4A318 0%,#F5CA5C 100%);transition:width .25s ease}
.gt-wiz-panel{display:flex;flex-direction:column;gap:16px}
.gt-wiz-panel.is-hidden{display:none!important}
.gt-wiz-title-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}
.gt-wiz-title-row h2{margin:0;font-family:"Plus Jakarta Sans",system-ui,sans-serif;font-size:16.5px;font-weight:800;color:#FFFFFF;letter-spacing:-.01em}
.gt-wiz-title-row small{font-size:11.5px;color:#9DA5BE;font-weight:600}
.gt-wiz-cats{display:flex;flex-wrap:wrap;gap:6px}
.gt-wiz-cat-btn{padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03);color:#C5CBE0;font-family:inherit;font-size:11.5px;font-weight:700;cursor:pointer;transition:all .16s ease}
.gt-wiz-cat-btn:hover{border-color:rgba(228,163,24,.5);color:#FFFFFF}
.gt-wiz-cat-btn.is-active{background:#E4A318;border-color:#E4A318;color:#05060F}
.gt-fb-srv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:290px;overflow-y:auto;padding-right:2px}
.gt-fb-srv-opt{position:relative;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03);color:#FFFFFF;cursor:pointer;transition:border-color .16s,background .16s,box-shadow .16s;user-select:none}
.gt-fb-srv-opt:hover{border-color:rgba(228,163,24,.55);background:rgba(255,255,255,.06)}
.gt-fb-srv-opt input[type=radio]{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.gt-fb-srv-opt:has(input:checked),.gt-fb-srv-opt.is-selected{border-color:#E4A318;background:rgba(228,163,24,.14);box-shadow:0 0 0 1px rgba(228,163,24,.45)}
.gt-fb-srv-ic{width:30px;height:30px;border-radius:8px;background:rgba(255,255,255,.07);color:#F5CA5C;display:inline-flex;align-items:center;justify-content:center;flex:none;transition:background .16s,color .16s}
.gt-fb-srv-ic svg{width:16px;height:16px}
.gt-fb-srv-opt:has(input:checked) .gt-fb-srv-ic,.gt-fb-srv-opt.is-selected .gt-fb-srv-ic{background:#E4A318;color:#05060F}
.gt-fb-srv-title{display:block;font-size:12.5px;font-weight:700;line-height:1.25;color:#FFFFFF}
.gt-wiz-selected-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 14px;border-radius:12px;background:rgba(228,163,24,.10);border:1px solid rgba(228,163,24,.36)}
.gt-wiz-selected-meta{min-width:0;flex:1}
.gt-wiz-selected-meta small{display:block;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#F5CA5C}
.gt-wiz-selected-meta strong{display:block;font-size:13px;font-weight:800;color:#FFFFFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.gt-wiz-change-btn{border:1px solid rgba(255,255,255,.22);background:rgba(5,6,15,.55);color:#FFFFFF;font-family:inherit;font-size:11.5px;font-weight:700;padding:6px 12px;border-radius:999px;cursor:pointer;flex:none;transition:all .16s ease}
.gt-wiz-change-btn:hover{border-color:#E4A318;color:#F5CA5C}
.gt-fb-erp-box{padding:14px;border-radius:14px;background:rgba(92,61,4,.22);border:1px solid rgba(228,163,24,.36);display:grid;gap:12px}
.gt-fb-label-row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.gt-fb-label-row span{font-size:11.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#F5CA5C}
.gt-fb-label-row small{font-size:11px;color:#D4D8E8;font-weight:600}
.gt-fb-erp-mods{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.gt-fb-erp-chip{position:relative;display:flex;align-items:center;gap:6px;padding:7px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.15);background:rgba(5,6,15,.65);color:#D4D8E8;font-size:11.5px;font-weight:600;cursor:pointer;user-select:none}
.gt-fb-erp-chip input{accent-color:#E4A318;width:14px;height:14px;margin:0;flex:none}
.gt-fb-erp-chip:has(input:checked){border-color:#E4A318;background:rgba(228,163,24,.20);color:#FFFFFF;font-weight:700}
.gt-fb-erp-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.gt-fb-urg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:6px}
.gt-fb-urg-pill{position:relative;display:flex;align-items:center;justify-content:center;text-align:center;min-height:38px;padding:7px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.03);color:#D4D8E8;font-size:12px;font-weight:600;cursor:pointer;transition:all .16s ease}
.gt-fb-urg-pill input{position:absolute;opacity:0;width:1px;height:1px}
.gt-fb-urg-pill:hover{border-color:rgba(228,163,24,.5)}
.gt-fb-urg-pill:has(input:checked),.gt-fb-urg-pill.is-selected{background:#E4A318;border-color:#E4A318;color:#05060F;font-weight:800}
.gt-wiz-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
#solicitar-servico .campo{display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:700;color:#D4D8E8;margin:0}
#solicitar-servico .campo input,#solicitar-servico .campo textarea,#solicitar-servico .campo select{width:100%;padding:11px 13px;border-radius:11px;border:1px solid rgba(255,255,255,.16);background:#05060F;color:#FFFFFF;font-family:"Plus Jakarta Sans",system-ui,sans-serif;font-size:13.5px;outline:none;transition:border-color .16s,box-shadow .16s}
#solicitar-servico .campo input:focus,#solicitar-servico .campo textarea:focus,#solicitar-servico .campo select:focus{border-color:#E4A318;box-shadow:0 0 0 3px rgba(228,163,24,.16)}
.gt-wiz-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:6px;flex-wrap:wrap}
.gt-wiz-back-btn{display:inline-flex;align-items:center;gap:6px;padding:11px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:transparent;color:#D4D8E8;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;transition:all .16s ease}
.gt-wiz-back-btn:hover{border-color:#FFFFFF;color:#FFFFFF}
.gt-wiz-next-btn{margin-left:auto;display:inline-flex;align-items:center;gap:8px;padding:12px 22px;border-radius:999px;border:0;background:#E4A318;color:#05060F;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer;box-shadow:0 10px 24px -6px rgba(228,163,24,.45);transition:background .16s,transform .16s}
.gt-wiz-next-btn:hover{background:#F5CA5C;transform:translateY(-1px)}
.gt-wiz-next-btn svg{width:15px;height:15px}
.gt-wiz-err{padding:10px 13px;border-radius:10px;background:rgba(220,38,38,.14);border:1px solid rgba(220,38,38,.45);color:#FCA5A5;font-size:12.5px;font-weight:600}
.gt-fb-copy-btn{border:1px solid rgba(228,163,24,.5);background:rgba(228,163,24,.14);color:#F5CA5C;font-size:11.5px;font-weight:700;padding:5px 11px;border-radius:999px;cursor:pointer;transition:background .16s,color .16s}
.gt-fb-copy-btn:hover{background:#E4A318;color:#05060F}
.gt-fb-receipt-actions{margin-top:18px;display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.gt-fb-receipt-wa{display:inline-flex;align-items:center;gap:8px;padding:11px 18px;border-radius:999px;background:#25D366;color:#05060F!important;font-size:.86rem;font-weight:800;text-decoration:none!important;transition:background .16s,transform .16s}
.gt-fb-receipt-wa:hover{background:#1EBE5A;transform:translateY(-1px)}
.gt-fb-receipt-wa svg{width:17px;height:17px}
.gt-fb-receipt-new{font-size:12.5px;color:#D4D8E8;text-decoration:underline;margin-top:14px;display:inline-block}
.gt-fb-receipt-new:hover{color:#F5CA5C}
.garantias.ct-canais .g-card.ct-card.gt-fb-step-card h3{white-space:normal;line-height:1.3;margin-top:14px}
@media (max-width:640px){
  #solicitar-servico{padding-top:96px}
  #solicitar-servico .hm-form{padding:20px 16px!important}
  .gt-fb-srv-grid,.gt-fb-urg-grid,.gt-wiz-grid-2,.gt-fb-erp-row{grid-template-columns:1fr}
  .gt-fb-erp-mods{grid-template-columns:1fr 1fr}
  .gt-wiz-step-btn span:last-child{font-size:11px}
}
</style>`;

const CLIENT_ENHANCEMENT_SCRIPT = `<script>
(function(){
  var form=document.getElementById('gt-fb-service-form');
  if(form){
    var currentStep=parseInt(form.getAttribute('data-initial-step')||'1',10)||1;
    var panels=form.querySelectorAll('.gt-wiz-panel');
    var stepBtns=form.querySelectorAll('.gt-wiz-step-btn');
    var progressBar=document.getElementById('gt-wiz-progress-bar');
    var srvRadios=form.querySelectorAll('input[name="service_choice"]');
    var srvId=document.getElementById('gt-service-id');
    var srvName=document.getElementById('gt-service-name');
    var customWrap=document.getElementById('gt-custom-service-wrap');
    var customInput=document.getElementById('gt-custom-service-input');
    var erpWrap=document.getElementById('gt-erp-options-wrap');
    var urgencyWrap=document.getElementById('gt-urgency-wrap');
    var selectedNameEls=form.querySelectorAll('.js-wiz-selected-name');
    var selectedSubEl=document.getElementById('gt-wiz-summary-sub');
    var stepErr=document.getElementById('gt-wiz-step-err');

    function showErr(msg){
      if(!stepErr)return;
      if(!msg){stepErr.textContent='';stepErr.classList.add('gt-fb-hidden');return;}
      stepErr.textContent=msg;
      stepErr.classList.remove('gt-fb-hidden');
    }

    function syncService(){
      var checked=form.querySelector('input[name="service_choice"]:checked');
      form.querySelectorAll('.gt-fb-srv-opt').forEach(function(el){
        el.classList.toggle('is-selected',Boolean(checked&&el.contains(checked)));
      });
      if(!checked)return;
      var chosenName=checked.getAttribute('data-name')||'Serviço selecionado';
      if(srvId)srvId.value=checked.getAttribute('data-id')||'';
      if(srvName)srvName.value=chosenName;
      selectedNameEls.forEach(function(el){el.textContent=chosenName;});

      var isOther=checked.value==='outro-servico';
      if(customWrap)customWrap.classList.toggle('gt-fb-hidden',!isOther);
      if(customInput)customInput.required=isOther;

      var valLow=(checked.value||'').toLowerCase();
      var catLow=(checked.getAttribute('data-category')||'').toLowerCase();
      var isErp=catLow==='erp'||valLow.indexOf('negomil')!==-1||valLow.indexOf('erp')!==-1;
      if(erpWrap)erpWrap.classList.toggle('gt-fb-hidden',!isErp);
      if(urgencyWrap)urgencyWrap.classList.toggle('gt-fb-hidden',isErp);
      syncSummarySub(isErp);
    }

    function syncSummarySub(isErp){
      if(!selectedSubEl)return;
      if(isErp){
        var mods=[];
        form.querySelectorAll('input[name="erp_modules"]:checked').forEach(function(cb){mods.push(cb.value);});
        selectedSubEl.textContent=mods.length?('Módulos: '+mods.join(', ')):'Negomil ERP · Sob consulta';
      }else{
        var urg=form.querySelector('input[name="urgency"]:checked');
        var urgTxt=urg&&urg.parentElement?urg.parentElement.textContent.trim():'Proposta sob medida';
        selectedSubEl.textContent='Prazo: '+urgTxt;
      }
    }

    function goToStep(step){
      currentStep=Math.max(1,Math.min(3,step));
      showErr('');
      panels.forEach(function(p){
        p.classList.toggle('is-hidden',parseInt(p.getAttribute('data-step')||'1',10)!==currentStep);
      });
      stepBtns.forEach(function(b){
        var n=parseInt(b.getAttribute('data-go-step')||'1',10);
        b.classList.toggle('is-active',n===currentStep);
        b.classList.toggle('is-done',n<currentStep);
        b.setAttribute('aria-current',n===currentStep?'step':'false');
      });
      if(progressBar)progressBar.style.width=(currentStep===1?'33%':currentStep===2?'67%':'100%');
    }

    function validateStep(step){
      if(step===1){
        var checked=form.querySelector('input[name="service_choice"]:checked');
        if(!checked){showErr('Escolha um serviço para continuar.');return false;}
        if(checked.value==='outro-servico'&&customInput&&!customInput.value.trim()){
          showErr('Descreva qual serviço ou solução você precisa.');
          customInput.focus();
          return false;
        }
      }
      if(step===2){
        var desc=form.querySelector('textarea[name="description"]');
        if(desc&&!desc.value.trim()){
          showErr('Conte brevemente o que você precisa para montarmos sua proposta.');
          desc.focus();
          return false;
        }
      }
      return true;
    }

    srvRadios.forEach(function(r){r.addEventListener('change',function(){syncService();showErr('');});});
    form.querySelectorAll('input[name="erp_modules"]').forEach(function(cb){
      cb.addEventListener('change',function(){syncSummarySub(true);});
    });

    function isSelectedServiceErp(){
      var checked=form.querySelector('input[name="service_choice"]:checked');
      if(!checked)return false;
      var valLow=(checked.value||'').toLowerCase();
      var catLow=(checked.getAttribute('data-category')||'').toLowerCase();
      return catLow==='erp'||valLow.indexOf('negomil')!==-1||valLow.indexOf('erp')!==-1;
    }

    var urgRadios=form.querySelectorAll('input[name="urgency"]');
    function syncUrgency(){
      var checked=form.querySelector('input[name="urgency"]:checked');
      form.querySelectorAll('.gt-fb-urg-pill').forEach(function(el){
        el.classList.toggle('is-selected',Boolean(checked&&el.contains(checked)));
      });
      syncSummarySub(isSelectedServiceErp());
    }
    urgRadios.forEach(function(r){r.addEventListener('change',syncUrgency);});

    // Filtro por categoria no Passo 1
    var catBtns=form.querySelectorAll('.gt-wiz-cat-btn');
    catBtns.forEach(function(btn){
      btn.addEventListener('click',function(){
        var group=btn.getAttribute('data-cat')||'all';
        catBtns.forEach(function(b){b.classList.toggle('is-active',b===btn);});
        form.querySelectorAll('.gt-fb-srv-opt').forEach(function(opt){
          var og=opt.getAttribute('data-group')||'web';
          opt.classList.toggle('gt-fb-hidden',group!=='all'&&og!==group);
        });
      });
    });

    // Navegação dos passos
    form.querySelectorAll('[data-next-step]').forEach(function(btn){
      btn.addEventListener('click',function(){
        if(!validateStep(currentStep))return;
        goToStep(parseInt(btn.getAttribute('data-next-step')||'2',10));
      });
    });
    form.querySelectorAll('[data-prev-step]').forEach(function(btn){
      btn.addEventListener('click',function(){
        goToStep(parseInt(btn.getAttribute('data-prev-step')||'1',10));
      });
    });
    stepBtns.forEach(function(btn){
      btn.addEventListener('click',function(){
        var target=parseInt(btn.getAttribute('data-go-step')||'1',10);
        if(target>currentStep&&!validateStep(currentStep))return;
        goToStep(target);
      });
    });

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

    syncService();
    syncUrgency();
    goToStep(currentStep);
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
        'Solicite Negomil ERP, sites profissionais, lojas virtuais, sistemas sob medida, tráfego pago ou cibersegurança com a GundjaTech. Protocolo imediato e resposta em até 4h úteis.';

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
    const hasExplicitSelection = matchedIndex >= 0 || selectedErpModules.length > 0;
    const defaultIndex = matchedIndex >= 0 ? matchedIndex : 0;
    const defaultOption = allOptions[defaultIndex];
    const isInitialErp = Boolean(
        defaultOption &&
            (String(defaultOption.category || '').toLowerCase() === 'erp' ||
                String(defaultOption.slug || '').toLowerCase().includes('erp') ||
                String(defaultOption.slug || '').toLowerCase().includes('negomil') ||
                selectedErpModules.length > 0)
    );

    // Modo Contextual: se já veio de um serviço específico (?servico=...), inicia direto no Passo 2 (Escopo)
    const initialStep = errorMessage ? 3 : hasExplicitSelection ? 2 : 1;

    const directWaHref = `https://wa.me/${encodeURIComponent(whatsappDigits)}?text=${encodeURIComponent(
        'Olá equipe GundjaTech! Gostaria de solicitar uma proposta personalizada.'
    )}`;

    const submittedWaHref = submitted
        ? `https://wa.me/${encodeURIComponent(whatsappDigits)}?text=${encodeURIComponent(
              `Olá GundjaTech! Acabei de enviar minha solicitação.\nProtocolo: ${submitted.protocol}${
                  submitted.serviceTitle ? `\nServiço: ${submitted.serviceTitle}` : ''
              }`
          )}`
        : directWaHref;

    const serviceCardsHtml = allOptions
        .map((srv, idx) => {
            const isChecked = idx === defaultIndex;
            const iconSvg = getCategoryIconSvg(srv.category, srv.slug);
            const group = resolveServiceGroup(srv);
            return `
            <label class="gt-fb-srv-opt ${isChecked ? 'is-selected' : ''}" data-group="${group}">
              <input type="radio" name="service_choice" value="${escapeHtml(srv.slug)}" data-id="${srv.id ?? ''}" data-name="${escapeHtml(srv.name)}" data-category="${escapeHtml(srv.category || '')}" ${isChecked ? 'checked' : ''} required>
              <span class="gt-fb-srv-ic">${iconSvg}</span>
              <span class="gt-fb-srv-title">${escapeHtml(srv.name)}</span>
            </label>`;
        })
        .join('\n');

    const errorBannerHtml = errorMessage
        ? `<div class="gt-auto-alert" role="alert" style="background:rgba(220,38,38,.15);border:1px solid rgba(220,38,38,.45);color:#fff;padding:12px 16px;border-radius:12px;font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:12px">
             <span>${escapeHtml(errorMessage)}</span>
             <button type="button" onclick="this.closest('.gt-auto-alert').remove()" aria-label="Fechar aviso" style="background:none;border:none;color:#fff;font-size:18px;cursor:pointer">&times;</button>
           </div>`
        : '';

    const rightColumnHtml = submitted
        ? `<div class="form hm-form enviado" id="formulario-solicitacao">
             <div id="gt-fb-lead-meta" data-service="${escapeHtml(submitted.serviceTitle || 'Solicitação de Serviço')}" style="display:none"></div>
             <div class="ok" role="status" style="display:block">
               <h3>Solicitação enviada com sucesso!</h3>
               <p>${
                   submitted.whatsappSent
                       ? 'Recebemos o seu pedido e enviamos o protocolo para o seu <strong>e-mail e WhatsApp</strong> cadastrados.'
                       : 'Recebemos o seu pedido e enviamos uma confirmação para o seu e-mail.'
               }${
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
                 ${
                     submitted.signupClaimUrl
                         ? `<a href="${escapeHtml(submitted.signupClaimUrl)}" style="display:inline-flex;align-items:center;gap:8px;padding:11px 18px;border-radius:999px;border:1px solid rgba(228,163,24,.55);background:rgba(228,163,24,.12);color:#F5CA5C;font-size:.84rem;font-weight:800;text-decoration:none;">
                              <span>Criar acesso ao Portal com estes dados &rarr;</span>
                            </a>`
                         : ''
                 }
               </div>

               <a href="/solicitar-servico" class="gt-fb-receipt-new">Enviar uma nova solicitação</a>
             </div>
           </div>`
        : `<form id="gt-fb-service-form" data-initial-step="${initialStep}" action="/solicitar-servico" method="POST" enctype="multipart/form-data" class="form hm-form">
             <div class="gt-wiz-shell">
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

               <div class="gt-wiz-head">
                 <div class="gt-wiz-steps" role="navigation" aria-label="Etapas da solicitação">
                   <button type="button" class="gt-wiz-step-btn ${initialStep === 1 ? 'is-active' : initialStep > 1 ? 'is-done' : ''}" data-go-step="1">
                     <span class="gt-wiz-step-num">1</span><span>Serviço</span>
                   </button>
                   <button type="button" class="gt-wiz-step-btn ${initialStep === 2 ? 'is-active' : initialStep > 2 ? 'is-done' : ''}" data-go-step="2">
                     <span class="gt-wiz-step-num">2</span><span>Escopo</span>
                   </button>
                   <button type="button" class="gt-wiz-step-btn ${initialStep === 3 ? 'is-active' : ''}" data-go-step="3">
                     <span class="gt-wiz-step-num">3</span><span>Contato</span>
                   </button>
                 </div>
                 <div class="gt-wiz-progress" aria-hidden="true">
                   <div id="gt-wiz-progress-bar" class="gt-wiz-progress-bar" style="width:${initialStep === 1 ? '33%' : initialStep === 2 ? '67%' : '100%'}"></div>
                 </div>
               </div>

               <div id="gt-wiz-step-err" class="gt-wiz-err gt-fb-hidden" role="alert"></div>

               <!-- PASSO 1: ESCOLHA DO SERVIÇO -->
               <div class="gt-wiz-panel ${initialStep === 1 ? '' : 'is-hidden'}" data-step="1">
                 <div class="gt-wiz-title-row">
                   <h2>O que você precisa hoje?</h2>
                   <small>Passo 1 de 3</small>
                 </div>

                 <div class="gt-wiz-cats" role="group" aria-label="Filtrar serviços por área">
                   <button type="button" class="gt-wiz-cat-btn is-active" data-cat="all">Todos</button>
                   <button type="button" class="gt-wiz-cat-btn" data-cat="erp">Negomil ERP &amp; TI</button>
                   <button type="button" class="gt-wiz-cat-btn" data-cat="web">Sites &amp; Sistemas</button>
                   <button type="button" class="gt-wiz-cat-btn" data-cat="mkt">Marketing &amp; Tráfego</button>
                 </div>

                 <div class="gt-fb-srv-grid" role="radiogroup" aria-label="Serviço desejado">
                   ${serviceCardsHtml}
                 </div>

                 <label id="gt-custom-service-wrap" class="campo ${defaultOption?.slug === 'outro-servico' ? '' : 'gt-fb-hidden'}">Qual serviço ou solução você precisa?*
                   <input id="gt-custom-service-input" type="text" name="custom_service_title" maxlength="140" placeholder="Ex.: Integração de WhatsApp, equipamentos de informática, automação...">
                 </label>

                 <div class="gt-wiz-actions">
                   <button type="button" class="gt-wiz-next-btn" data-next-step="2">
                     <span>Continuar para escopo</span>
                     <svg><use href="#i-seta"/></svg>
                   </button>
                 </div>
               </div>

               <!-- PASSO 2: DETALHES DO ESCOPO (CONTEXTUAL) -->
               <div class="gt-wiz-panel ${initialStep === 2 ? '' : 'is-hidden'}" data-step="2">
                 <div class="gt-wiz-selected-bar">
                   <div class="gt-wiz-selected-meta">
                     <small>Serviço selecionado</small>
                     <strong class="js-wiz-selected-name">${escapeHtml(defaultOption?.name || 'Serviço')}</strong>
                   </div>
                   <button type="button" class="gt-wiz-change-btn" data-prev-step="1">Trocar</button>
                 </div>

                 <div id="gt-erp-options-wrap" class="gt-fb-erp-box ${isInitialErp ? '' : 'gt-fb-hidden'}">
                   <div class="gt-fb-label-row">
                     <span>Módulos Negomil ERP desejados</span>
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
                     <label class="campo">Modalidade desejada
                       <select name="erp_service_type">
                         <option value="Implementação completa (Instalação + Ativação)">Implementação completa</option>
                         <option value="Formação de equipa / utilizadores">Formação de equipa</option>
                         <option value="Suporte técnico contínuo / manutenção">Suporte contínuo</option>
                         <option value="Consultoria em informática + ERP">Consultoria TI + ERP</option>
                       </select>
                     </label>
                     <label class="campo">Nº de postos / utilizadores
                       <input type="text" name="erp_users_count" maxlength="30" placeholder="Ex.: 1 a 5 postos">
                     </label>
                   </div>
                 </div>

                 <div id="gt-urgency-wrap" class="campo ${isInitialErp ? 'gt-fb-hidden' : ''}">
                   <span>Prazo desejado</span>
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

                 <label class="campo">Conte brevemente o que você precisa*
                   <textarea name="description" rows="3" maxlength="3000" placeholder="Ex.: objetivo principal, ramo da empresa, funcionalidades ou dúvidas..." required></textarea>
                 </label>

                 <label class="hm-anexo" style="margin:0">
                   <input type="file" name="attachment" class="js-anexo" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.zip,.txt">
                   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/></svg>
                   <span class="js-anexo-nome">Anexar briefing (opcional)</span>
                 </label>

                 <div class="gt-wiz-actions">
                   <button type="button" class="gt-wiz-back-btn" data-prev-step="1">&larr; Voltar</button>
                   <button type="button" class="gt-wiz-next-btn" data-next-step="3">
                     <span>Continuar para contato</span>
                     <svg><use href="#i-seta"/></svg>
                   </button>
                 </div>
               </div>

               <!-- PASSO 3: DADOS DE CONTATO -->
               <div class="gt-wiz-panel ${initialStep === 3 ? '' : 'is-hidden'}" data-step="3">
                 <div class="gt-wiz-selected-bar">
                   <div class="gt-wiz-selected-meta">
                     <small id="gt-wiz-summary-sub">Proposta sob medida</small>
                     <strong class="js-wiz-selected-name">${escapeHtml(defaultOption?.name || 'Serviço')}</strong>
                   </div>
                   <button type="button" class="gt-wiz-change-btn" data-prev-step="2">Editar</button>
                 </div>

                 <div class="gt-wiz-title-row">
                   <h2>Para quem enviamos a proposta?</h2>
                   <small>Passo 3 de 3</small>
                 </div>

                 <div class="gt-wiz-grid-2">
                   <label class="campo">Nome completo*
                     <input type="text" name="contact_name" autocomplete="name" maxlength="120" value="${escapeHtml(user?.name || '')}" placeholder="Ex.: Maria Silva" required>
                   </label>

                   <label class="campo">WhatsApp / Telefone*
                     <input type="tel" name="phone" autocomplete="tel" maxlength="32" value="${escapeHtml(user?.phone || '')}" placeholder="+244 / +55" required>
                   </label>

                   <label class="campo">Seu e-mail*
                     <input type="email" name="email" autocomplete="email" maxlength="160" value="${escapeHtml(user?.email || '')}" placeholder="voce@empresa.com" required>
                   </label>

                   <label class="campo">Empresa ou negócio
                     <input type="text" name="company_name" autocomplete="organization" maxlength="120" value="${escapeHtml(user?.company || '')}" placeholder="Opcional">
                   </label>
                 </div>

                 <div class="gt-wiz-actions">
                   <button type="button" class="gt-wiz-back-btn" data-prev-step="2">&larr; Voltar</button>
                   <button type="submit" id="gt-submit-btn" class="btn">Enviar e gerar protocolo <svg><use href="#i-seta"/></svg></button>
                 </div>

                 <p class="hm-lgpd" style="margin:0">Protocolo gerado na hora · Seus dados são usados só para responder à sua solicitação.</p>
               </div>
             </div>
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
      ${
          submitted
              ? '<p>Seu pedido já foi registrado no sistema da GundjaTech. Acompanhe o andamento online ou agilize direto pelo WhatsApp.</p>'
              : ''
      }

      <ul class="hm-contato-canais" style="${submitted ? '' : 'margin-top:26px'}">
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
          <p>Atendemos empresas em Angola, Brasil, Portugal, África do Sul e exterior, em português e inglês.</p>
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
