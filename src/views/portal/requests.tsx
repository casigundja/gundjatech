import type { FC } from 'hono/jsx';
import { PortalLayout } from './layout';
import { NEGOMIL_ERP_MODULES } from '../negomil-erp';
import {
    AngolaErpSettings,
    DEFAULT_ANGOLA_ERP_SETTINGS,
    formatMoney,
    isNegomilErpContext
} from '../../lib/erp';

interface PortalRequestsProps {
    currentUser: any;
    clientName?: string;
    requests?: any[];
    requestDetail?: any;
    linkedQuotation?: any;
    pendingInvoice?: any;
    services?: any[];
    history?: any[];
    attachments?: any[];
    angolaSettings?: AngolaErpSettings;
    isCreate?: boolean;
    successMessage?: string | null;
    errorMessage?: string | null;
}

const reqStatusLabel: Record<string, string> = {
    new: 'Nova',
    analyzing: 'Em Análise Técnica',
    in_review: 'Em Análise',
    quotation_sent: 'Orçamento Enviado',
    approved: 'Aprovado pelo Cliente',
    in_progress: 'Em Execução',
    completed: 'Concluído',
    cancelled: 'Cancelado'
};

const PORTAL_PIPELINE_STEPS = [
    { key: 'new', label: 'Recebido' },
    { key: 'analyzing', label: 'Análise' },
    { key: 'quotation_sent', label: 'Orçamento' },
    { key: 'approved', label: 'Aprovado' },
    { key: 'in_progress', label: 'Execução' },
    { key: 'completed', label: 'Concluído' },
];

function formatPortalDateBrt(raw?: string | null): string {
    if (!raw) return '—';
    const normalized = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`;
    const dt = new Date(normalized);
    if (Number.isNaN(dt.getTime())) return raw;
    try {
        const parts = new Intl.DateTimeFormat('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        }).formatToParts(dt);
        const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
        return `${get('day')}/${get('month')}/${get('year')} às ${get('hour')}:${get('minute')}`;
    } catch {
        return raw;
    }
}

function parsePortalDescription(raw?: string | null): Array<{ key: string; value: string; isUrl: boolean }> | null {
    if (!raw || !raw.includes('|') || !raw.includes(':')) return null;
    const segments = raw.split('|').map((s) => s.trim()).filter(Boolean);
    if (segments.length < 2) return null;
    const parsed: Array<{ key: string; value: string; isUrl: boolean }> = [];
    for (const seg of segments) {
        const idx = seg.indexOf(':');
        if (idx <= 0 || idx > 28) return null;
        const key = seg.slice(0, idx).trim();
        const value = seg.slice(idx + 1).trim();
        if (!key || !value) continue;
        parsed.push({ key, value, isUrl: /^https?:\/\//i.test(value) });
    }
    return parsed.length >= 2 ? parsed : null;
}

export const PortalRequestsView: FC<PortalRequestsProps> = ({
    currentUser,
    clientName,
    requests = [],
    requestDetail,
    linkedQuotation = null,
    pendingInvoice = null,
    services = [],
    history = [],
    angolaSettings = DEFAULT_ANGOLA_ERP_SETTINGS,
    isCreate = false,
    successMessage,
    errorMessage
}) => {
    if (isCreate) {
        return (
            <PortalLayout
                title="Nova Solicitação • Portal do Cliente"
                activeNav="requests"
                currentUser={currentUser}
                clientName={clientName}
                successMessage={successMessage}
                errorMessage={errorMessage}
            >
                <div class="gt-req-detail-shell">
                    <div class="gt-detail-toolbar !mb-0" style="flex-shrink: 0;">
                        <a href="/portal/solicitacoes" class="gt-back-link">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
                            <span>Voltar para Solicitações</span>
                        </a>
                        <span class="gt-req-pill-neutral">Protocolo automático GNDJ</span>
                    </div>

                    <div class="gt-grid-detail gt-req-detail-grid" style="align-items: start; gap: 18px;">
                        {/* Coluna Principal: Formulário Executivo de Briefing */}
                        <section class="gtb-card !p-5 sm:!p-6 min-w-0">
                            <div class="gtb-card-accent-top gtb-card-accent-gold"></div>
                            <div class="flex items-center justify-between gap-3 pb-4 mb-5" style="border-bottom: 1px solid rgba(22, 116, 154, 0.14);">
                                <div class="flex items-center gap-3 min-w-0">
                                    <span class="gtb-icon-box !w-10 !h-10 shrink-0" style="color: #F2C230;">
                                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                    </span>
                                    <div class="min-w-0">
                                        <h1 class="gt-font-display text-base sm:text-lg font-extrabold text-white leading-tight">Abrir Nova Solicitação</h1>
                                        <p class="text-xs text-[#8C95AA] mt-0.5">Descreva o escopo desejado para receber análise técnica e proposta formal.</p>
                                    </div>
                                </div>
                                <span class="gt-badge gt-badge-info hidden sm:inline-flex">Briefing Técnico</span>
                            </div>

                            <form action="/portal/solicitacoes" method="post" class="space-y-4">
                                {/* Linha 1: Categoria + Título lado a lado */}
                                <div class="gt-grid-2">
                                    <div>
                                        <label class="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#8C95AA] mb-1.5">
                                            Categoria do Serviço *
                                        </label>
                                        <select id="gt-portal-service-select" name="service_id" required class="w-full px-3.5 py-2.5 rounded-xl text-xs">
                                            <option value="">Selecione o serviço desejado...</option>
                                            {services.map((s: any) => (
                                                <option
                                                    value={s.id}
                                                    data-slug={String(s.slug || '')}
                                                    data-category={String(s.category || '')}
                                                >
                                                    {s.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label class="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#8C95AA] mb-1.5">
                                            Título do Pedido *
                                        </label>
                                        <input
                                            type="text"
                                            name="title"
                                            required
                                            maxlength={160}
                                            placeholder="Ex: Implementação Negomil ERP ou Criação de Site"
                                            class="w-full px-3.5 py-2.5 rounded-xl text-xs"
                                        />
                                    </div>
                                </div>

                                {/* Bloco dinâmico Negomil ERP (exibido automaticamente ao escolher serviço ERP) */}
                                <div id="gt-portal-erp-box" class="hidden rounded-xl p-4 space-y-3" style="background: rgba(242, 194, 48, 0.08); border: 1px solid rgba(242, 194, 48, 0.35);">
                                    <div class="flex items-center justify-between gap-2 flex-wrap">
                                        <span class="text-[11px] font-extrabold uppercase tracking-wider text-[#F2C230]">
                                            Configuração Negomil ERP (V7.1 · FE/9/AGT/2025)
                                        </span>
                                        <span class="gt-badge gt-badge-warning">Sob consulta</span>
                                    </div>
                                    <div>
                                        <div class="text-[10.5px] font-bold text-[#8C95AA] mb-2">Selecione os módulos desejados:</div>
                                        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                            {NEGOMIL_ERP_MODULES.map((m) => (
                                                <label class="flex items-center gap-2 px-2.5 py-2 rounded-lg border border-white/10 bg-black/20 text-xs font-semibold text-white cursor-pointer">
                                                    <input type="checkbox" name="erp_modules" value={m.name} style="accent-color: #F2C230;" />
                                                    <span class="truncate">{m.name}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <div class="gt-grid-2">
                                        <div>
                                            <label class="block text-[10px] font-extrabold uppercase tracking-wider text-[#8C95AA] mb-1">Modalidade desejada</label>
                                            <select name="erp_service_type" class="w-full px-3 py-2 rounded-xl text-xs">
                                                <option value="Implementação completa (Instalação + Ativação)">Implementação completa</option>
                                                <option value="Formação de equipa / utilizadores">Formação de equipa</option>
                                                <option value="Suporte técnico contínuo / manutenção">Suporte contínuo</option>
                                                <option value="Consultoria em informática + ERP">Consultoria TI + ERP</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label class="block text-[10px] font-extrabold uppercase tracking-wider text-[#8C95AA] mb-1">Nº de postos / utilizadores</label>
                                            <input type="text" name="erp_users_count" maxlength={40} placeholder="Ex: 1 a 5 postos" class="w-full px-3 py-2 rounded-xl text-xs" />
                                        </div>
                                    </div>
                                </div>

                                {/* Linha 2: Descrição Detalhada com guia estruturado */}
                                <div>
                                    <div class="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                                        <label class="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#8C95AA]">
                                            Descrição Detalhada *
                                        </label>
                                        <span class="text-[10.5px] text-[#8C95AA]">
                                            Dica: informe objetivo, público-alvo e integrações desejadas
                                        </span>
                                    </div>
                                    <textarea
                                        name="description"
                                        rows={6}
                                        required
                                        maxlength={4000}
                                        placeholder="Explique os objetivos do projeto, funcionalidades essenciais, integrações (PIX, WhatsApp, CRM, ERP) e referências visuais..."
                                        class="w-full px-3.5 py-2.5 rounded-xl text-xs leading-relaxed"
                                        style="resize: vertical; min-height: 128px;"
                                    ></textarea>
                                </div>

                                {/* Linha 3: Orçamento Estimado + Prazo Desejado */}
                                <div class="gt-grid-2">
                                    <div>
                                        <label class="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#8C95AA] mb-1.5">
                                            Orçamento Estimado <span class="font-semibold normal-case opacity-75">(opcional · ou Sob consulta)</span>
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            name="estimated_budget"
                                            placeholder="Ex: 5000.00"
                                            class="w-full px-3.5 py-2.5 rounded-xl text-xs font-mono"
                                        />
                                    </div>

                                    <div>
                                        <label class="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#8C95AA] mb-1.5">
                                            Prazo Desejado <span class="font-semibold normal-case opacity-75">(opcional)</span>
                                        </label>
                                        <input
                                            type="date"
                                            name="desired_deadline"
                                            class="w-full px-3.5 py-2.5 rounded-xl text-xs"
                                        />
                                    </div>
                                </div>

                                {/* Rodapé de Ações */}
                                <div class="pt-4 flex items-center justify-between gap-3 flex-wrap" style="border-top: 1px solid rgba(22, 116, 154, 0.14);">
                                    <div class="flex items-center gap-2 text-[11px] text-[#8C95AA]">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#16749A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
                                        <span>Análise técnica gratuita e sem compromisso</span>
                                    </div>
                                    <div class="flex items-center gap-2.5 ml-auto">
                                        <a href="/portal/solicitacoes" class="gt-btn-outline gt-btn-sm">Cancelar</a>
                                        <button type="submit" data-loading-text="Enviando..." class="gt-btn-primary gt-btn-sm">
                                            <span>Enviar Solicitação para Análise</span>
                                            <span>&rarr;</span>
                                        </button>
                                    </div>
                                </div>
                            </form>
                            <script dangerouslySetInnerHTML={{ __html: `
                                (function(){
                                    var sel = document.getElementById('gt-portal-service-select');
                                    var box = document.getElementById('gt-portal-erp-box');
                                    if (!sel || !box) return;
                                    function syncErpBox() {
                                        var opt = sel.options[sel.selectedIndex];
                                        if (!opt) { box.classList.add('hidden'); return; }
                                        var slug = String(opt.getAttribute('data-slug') || '').toLowerCase();
                                        var cat = String(opt.getAttribute('data-category') || '').toLowerCase();
                                        var txt = String(opt.textContent || '').toLowerCase();
                                        var isErp = cat === 'erp' || slug.indexOf('negomil') !== -1 || slug.indexOf('erp') !== -1 || txt.indexOf('negomil') !== -1;
                                        box.classList.toggle('hidden', !isErp);
                                    }
                                    sel.addEventListener('change', syncErpBox);
                                    syncErpBox();
                                })();
                            ` }} />
                        </section>

                        {/* Coluna Lateral: Fluxo de Atendimento + Suporte Técnico */}
                        <div class="min-w-0 gt-req-detail-right" style="display: flex; flex-direction: column; gap: 12px;">
                            <aside class="gtb-card gt-flow-card">
                                <div class="gtb-card-accent-top gtb-card-accent-blue"></div>
                                <div class="gt-flow-head">
                                    <h2 class="gt-flow-heading">Fluxo de Atendimento</h2>
                                    <span class="gt-flow-pill">3 etapas</span>
                                </div>
                                <div class="gt-step-list">
                                    <div class="gt-step-item">
                                        <span class="gt-step-badge">1</span>
                                        <div class="gt-flow-step-body">
                                            <div class="gt-flow-step-title">Protocolo &amp; Triagem</div>
                                            <div class="gt-flow-step-desc">Seu pedido recebe um código único GNDJ e entra na fila prioritária da engenharia.</div>
                                        </div>
                                    </div>
                                    <div class="gt-step-item">
                                        <span class="gt-step-badge">2</span>
                                        <div class="gt-flow-step-body">
                                            <div class="gt-flow-step-title">Orçamento Transparente</div>
                                            <div class="gt-flow-step-desc">Enviamos a proposta detalhada com escopo, prazo e valor para aprovação em 1 clique.</div>
                                        </div>
                                    </div>
                                    <div class="gt-step-item">
                                        <span class="gt-step-badge">3</span>
                                        <div class="gt-flow-step-body">
                                            <div class="gt-flow-step-title">Execução &amp; Entregas</div>
                                            <div class="gt-flow-step-desc">Acompanhe cada etapa, percentual concluído e arquivos direto pelo Portal.</div>
                                        </div>
                                    </div>
                                </div>
                            </aside>

                            <div class="gt-petrol-cta-card rounded-2xl p-5">
                                <div class="gt-petrol-cta-title mb-1.5">Precisa de ajuda no escopo?</div>
                                <p class="gt-petrol-cta-desc">
                                    Fale diretamente com nossa equipe técnica no chat em tempo real antes de enviar sua solicitação.
                                </p>
                                <a href="/portal/atendimento" class="gt-btn-primary gt-btn-sm w-full justify-center">
                                    <span>Abrir Chat com Engenharia &rarr;</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </PortalLayout>
        );
    }

    if (requestDetail) {
        const normalizedSt = requestDetail.status === 'in_review' ? 'analyzing' : requestDetail.status;
        const currentStepIndex = PORTAL_PIPELINE_STEPS.findIndex((s) => s.key === normalizedSt);
        const structuredDesc = parsePortalDescription(requestDetail.description);
        const estimatedVal = Number(linkedQuotation?.final_amount ?? linkedQuotation?.total_amount ?? requestDetail.estimated_budget ?? 0);
        const quoteCur = linkedQuotation?.currency || 'BRL';
        const formattedVal = estimatedVal > 0
            ? formatMoney(estimatedVal, quoteCur)
            : 'Sob consulta';
        const isErpReqDetail = isNegomilErpContext({
            title: requestDetail.title,
            serviceTitle: requestDetail.service_title,
            description: requestDetail.description
        });
        const angolaWaUrl = `https://wa.me/${angolaSettings.whatsappDigits}?text=${encodeURIComponent(
            `Olá equipa GundjaTech Angola! Gostaria de falar sobre a solicitação Negomil ERP ${requestDetail.protocol || ''}.`
        )}`;
        const statusBadgeCls =
            requestDetail.status === 'approved' || requestDetail.status === 'completed'
                ? 'gt-badge-success'
                : requestDetail.status === 'cancelled'
                    ? 'gt-badge-danger'
                    : requestDetail.status === 'quotation_sent'
                        ? 'gt-badge-warning'
                        : 'gt-badge-info';

        const nextStepInfo: { badge: string; title: string; desc: string } =
            requestDetail.status === 'quotation_sent'
                ? {
                    badge: 'Ação Necessária',
                    title: 'Proposta Pronta para Aprovação',
                    desc: 'Revise os valores e condições do orçamento enviado. Ao aprovar, seu projeto inicia automaticamente.'
                }
                : requestDetail.status === 'approved' || requestDetail.status === 'in_progress'
                    ? {
                        badge: 'Em Andamento',
                        title: 'Projeto em Execução',
                        desc: 'Sua proposta foi aprovada e nossa equipe técnica está executando o cronograma de entregas.'
                    }
                    : requestDetail.status === 'completed'
                        ? {
                            badge: 'Entregue',
                            title: 'Demanda Concluída',
                            desc: 'Todas as etapas foram finalizadas. Você pode consultar entregáveis e recibos no portal.'
                        }
                        : requestDetail.status === 'cancelled'
                            ? {
                                badge: 'Encerrada',
                                title: 'Solicitação Cancelada',
                                desc: 'Esta solicitação foi cancelada. Caso deseje retomar o escopo, abra uma nova solicitação.'
                            }
                            : {
                                badge: 'Em Triagem Técnica',
                                title: 'Briefing em Análise',
                                desc: 'Nossa equipe de engenharia está analisando seu escopo para estruturar o orçamento técnico ideal.'
                            };

        return (
            <PortalLayout
                title={`Solicitação ${requestDetail.protocol} • Portal do Cliente`}
                activeNav="requests"
                currentUser={currentUser}
                clientName={clientName}
                successMessage={successMessage}
                errorMessage={errorMessage}
            >
                <div class="gt-req-detail-shell">
                    <div class="gt-detail-toolbar !mb-0" style="flex-shrink: 0;">
                        <a href="/portal/solicitacoes" class="gt-back-link">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
                            <span>Voltar para Solicitações</span>
                        </a>
                        <div class="flex items-center gap-2">
                            <span class="gt-req-pill-neutral font-mono">{requestDetail.protocol}</span>
                            <span class={`gt-badge ${statusBadgeCls}`}>
                                {reqStatusLabel[requestDetail.status] || requestDetail.status}
                            </span>
                        </div>
                    </div>

                    <div class="gt-grid-detail gt-req-detail-grid" style="gap: 18px;">
                        {/* Coluna Principal */}
                        <div class="min-w-0 gt-req-detail-left" style="display: flex; flex-direction: column; gap: 12px;">
                            {/* Card 1: Cabeçalho Executivo + 3 Mini-Cards + Esteira Visual */}
                            <section class="gtb-card !p-4 sm:!px-5 space-y-3 min-w-0" style="flex-shrink: 0;">
                                <div class="gtb-card-accent-top gtb-card-accent-gold"></div>
                                <div class="flex items-start justify-between gap-3 flex-wrap">
                                    <div class="min-w-0 flex-1">
                                        <div class="flex items-center gap-2 flex-wrap mb-1">
                                            <span class="gt-req-pill-neutral font-mono">{requestDetail.protocol}</span>
                                            <span class={`gt-badge ${statusBadgeCls}`}>
                                                {reqStatusLabel[requestDetail.status] || requestDetail.status}
                                            </span>
                                            {isErpReqDetail && (
                                                <span class="gt-badge gt-badge-warning">Negomil ERP</span>
                                            )}
                                            {linkedQuotation && (
                                                <span class="gt-req-pill-neutral">Proposta {linkedQuotation.reference_code}</span>
                                            )}
                                        </div>
                                        <h1 class="gt-font-display text-base sm:text-lg font-extrabold text-white leading-snug">
                                            {requestDetail.service_title || requestDetail.title}
                                        </h1>
                                    </div>
                                    <span class="text-[11px] font-semibold text-[#8C95AA] whitespace-nowrap">
                                        Aberta em {formatPortalDateBrt(requestDetail.created_at)}
                                    </span>
                                </div>

                                {/* 3 Mini-Cards Informativos */}
                                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    <div class="gtb-surface-box rounded-xl px-3 py-2 flex items-center gap-2.5 min-w-0">
                                        <span class="gtb-icon-box !w-7 !h-7 shrink-0" aria-hidden="true">
                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                                        </span>
                                        <div class="min-w-0">
                                            <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-[#8C95AA]">Protocolo</div>
                                            <div class="text-xs font-bold font-mono text-white truncate">{requestDetail.protocol}</div>
                                        </div>
                                    </div>

                                    <div class="gtb-surface-box rounded-xl px-3 py-2 flex items-center gap-2.5 min-w-0">
                                        <span class="gtb-icon-box !w-7 !h-7 shrink-0" aria-hidden="true">
                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                        </span>
                                        <div class="min-w-0">
                                            <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-[#8C95AA]">Etapa Atual</div>
                                            <div class="text-xs font-bold text-white truncate">
                                                {requestDetail.status === 'cancelled'
                                                    ? 'Cancelada'
                                                    : `Etapa ${Math.max(1, currentStepIndex + 1)} de ${PORTAL_PIPELINE_STEPS.length} • ${PORTAL_PIPELINE_STEPS[Math.max(0, currentStepIndex)]?.label || 'Recebido'}`}
                                            </div>
                                        </div>
                                    </div>

                                    <div class="gtb-surface-box rounded-xl px-3 py-2 flex items-center gap-2.5 min-w-0">
                                        <span class="gtb-icon-box !w-7 !h-7 shrink-0" style="color: #F2C230;" aria-hidden="true">
                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                                        </span>
                                        <div class="min-w-0">
                                            <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-[#8C95AA]">
                                                {linkedQuotation ? 'Valor da Proposta' : 'Orçamento Estimado'}
                                            </div>
                                            <div class="text-xs font-extrabold text-[#F2C230] truncate">{formattedVal}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Esteira Visual do Pipeline */}
                                {requestDetail.status !== 'cancelled' && (
                                    <div>
                                        <div class="flex items-center justify-between gap-2 mb-1.5">
                                            <h2 class="text-[10.5px] font-extrabold uppercase tracking-wider text-[#8C95AA]">Progresso no Pipeline</h2>
                                            <span class="text-[10.5px] font-bold text-[#8C95AA]">
                                                Etapa {Math.max(1, currentStepIndex + 1)} de {PORTAL_PIPELINE_STEPS.length}
                                            </span>
                                        </div>
                                        <div class="gt-req-stepper" role="list" aria-label="Etapas da solicitação">
                                            {PORTAL_PIPELINE_STEPS.map((step, idx) => {
                                                const isCompletedAll = normalizedSt === 'completed';
                                                const isDone = isCompletedAll || (currentStepIndex >= 0 && idx < currentStepIndex);
                                                const isActive = !isCompletedAll && idx === currentStepIndex;
                                                return (
                                                    <div class={`gt-req-step ${isDone ? 'is-done' : ''} ${isActive ? 'is-active' : ''}`} role="listitem">
                                                        <span class="gt-req-step-dot" aria-hidden="true">
                                                            {isDone ? (
                                                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                                                            ) : (
                                                                idx + 1
                                                            )}
                                                        </span>
                                                        <span class="gt-req-step-label">{step.label}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Faixa de Proposta Comercial Vinculada */}
                                {linkedQuotation && (
                                    <div class="gtb-surface-box rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 flex-wrap">
                                        <div class="flex items-center gap-2.5 flex-wrap min-w-0">
                                            <span class="text-[10px] font-extrabold uppercase tracking-wider text-[#8C95AA]">Proposta Comercial:</span>
                                            <a href={`/portal/orcamentos/${linkedQuotation.id}`} class="font-mono text-xs font-extrabold text-[#F2C230] hover:underline no-underline">
                                                {linkedQuotation.reference_code}
                                            </a>
                                            <span class={`gt-badge ${linkedQuotation.status === 'approved' ? 'gt-badge-success' : linkedQuotation.status === 'rejected' ? 'gt-badge-danger' : 'gt-badge-warning'}`}>
                                                {linkedQuotation.status === 'approved' ? 'Aprovado' : linkedQuotation.status === 'rejected' ? 'Em Revisão' : 'Aguardando Aprovação'}
                                            </span>
                                            <span class="text-xs font-extrabold text-white">{formattedVal}</span>
                                        </div>
                                        <div class="flex items-center gap-2">
                                            <a href={`/portal/orcamentos/${linkedQuotation.id}`} class="text-xs font-extrabold text-[#16749A] hover:underline no-underline">
                                                Ver Orçamento →
                                            </a>
                                            {linkedQuotation.status === 'approved' && (
                                                <a href="/portal/projetos" class="text-xs font-extrabold text-[#10B981] hover:underline no-underline ml-2">
                                                    Ver Projeto →
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </section>

                            {/* Card 2: Descrição da Demanda */}
                            <section class="gtb-card !p-3.5 sm:!px-4 min-w-0" style="flex-shrink: 0;">
                                <div class="flex items-center justify-between gap-2 mb-2">
                                    <h2 class="text-[10.5px] font-extrabold uppercase tracking-wider text-[#8C95AA]">Descrição da Demanda</h2>
                                </div>
                                <div class="gt-req-briefing" style="padding: 9px 14px 9px 16px; max-height: 92px; overflow-y: auto;">
                                    {structuredDesc ? (
                                        <div class="gt-req-kv-list">
                                            {structuredDesc.map((item) => (
                                                <div class="gt-req-kv-item">
                                                    <div class="gt-req-kv-key">{item.key}</div>
                                                    <div class="gt-req-kv-val">
                                                        {item.isUrl ? (
                                                            <a href={item.value} target="_blank" rel="noopener noreferrer" class="text-[#16749A] hover:underline block truncate" title={item.value}>
                                                                {item.value} ↗
                                                            </a>
                                                        ) : (
                                                            item.value
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div class="text-[13px] text-white leading-relaxed whitespace-pre-wrap">
                                            {requestDetail.description || 'Sem descrição detalhada.'}
                                        </div>
                                    )}
                                </div>
                            </section>

                            {/* Card 3: Histórico de Atividades (compacto com 1 item; rola internamente sem espaço vazio) */}
                            <section class="gtb-card !p-3.5 sm:!px-4 min-w-0 gt-req-history-card" style="flex: 0 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden;">
                                <div class="flex items-center justify-between gap-2 mb-2" style="flex-shrink: 0;">
                                    <h2 class="text-[10.5px] font-extrabold uppercase tracking-wider text-[#8C95AA]">Histórico de Atividades</h2>
                                    <span class="text-[10.5px] font-semibold text-[#8C95AA]">{history.length} {history.length === 1 ? 'evento' : 'eventos'}</span>
                                </div>
                                {history.length === 0 ? (
                                    <div class="gtb-surface-box rounded-xl p-3 text-xs text-[#8C95AA]">
                                        Aguardando primeira movimentação da equipe técnica.
                                    </div>
                                ) : (
                                    <div class="gt-activity-feed" id="gt-portal-activity-feed" style="flex: 0 1 auto; min-height: 0; overflow-y: auto; padding: 4px 14px;">
                                        {history.map((h: any, idx: number) => {
                                            const fromSt = h.old_status || h.from_status || h.status_from || '';
                                            const toSt = h.new_status || h.to_status || h.status_to || '';
                                            const fromLabel = fromSt ? (reqStatusLabel[fromSt] || fromSt) : '';
                                            const toLabel = toSt ? (reqStatusLabel[toSt] || toSt) : 'Atualização';
                                            const hasTransition = Boolean(fromLabel && toLabel && fromSt !== toSt);
                                            const noteText = String(h.comment || h.notes || '').trim();
                                            const isDanger = toSt === 'cancelled';

                                            return (
                                                <div class={`gt-activity-item ${idx === 0 ? 'is-latest' : ''}`}>
                                                    <div class="gt-activity-rail" aria-hidden="true">
                                                        <span class={`gt-activity-node ${isDanger ? 'gt-activity-node--danger' : ''}`}>
                                                            {isDanger ? (
                                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                                            ) : toSt === 'completed' || toSt === 'approved' ? (
                                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                                                            ) : (
                                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div class="gt-activity-body">
                                                        <div class="gt-activity-head">
                                                            <div class="gt-activity-title">
                                                                {hasTransition ? (
                                                                    <>
                                                                        <span class="gt-activity-from">{fromLabel}</span>
                                                                        <span class="gt-activity-arrow">→</span>
                                                                        <span>{toLabel}</span>
                                                                    </>
                                                                ) : (
                                                                    <span>{toLabel}</span>
                                                                )}
                                                            </div>
                                                            <span class="gt-activity-time">{formatPortalDateBrt(h.created_at)}</span>
                                                        </div>
                                                        {noteText && <div class="gt-activity-note">{noteText}</div>}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>
                        </div>

                        {/* Coluna Lateral: Próximo Passo + Ações & Suporte GundjaTech */}
                        <div class="min-w-0 gt-req-detail-right" style="display: flex; flex-direction: column; gap: 12px;">
                            <aside class="gtb-card !p-4 min-w-0 space-y-3" style="flex-shrink: 0;">
                                <div class="flex items-center justify-between gap-2 pb-2.5" style="border-bottom: 1px solid rgba(22, 116, 154, 0.14);">
                                    <h2 class="gt-font-display text-sm font-extrabold text-white">Status &amp; Próximo Passo</h2>
                                    <span class={`gt-badge ${statusBadgeCls}`}>{nextStepInfo.badge}</span>
                                </div>

                                <div class="gtb-surface-box rounded-xl p-3 space-y-1">
                                    <div class="text-xs font-extrabold text-white">{nextStepInfo.title}</div>
                                    <p class="text-[11.5px] text-[#8C95AA] leading-relaxed">{nextStepInfo.desc}</p>
                                </div>

                                {requestDetail.status === 'quotation_sent' && (
                                    <div class="space-y-2 pt-1">
                                        <form action={`/portal/solicitacoes/${requestDetail.id}/aprovar`} method="post" class="m-0">
                                            <button type="submit" class="gt-btn-primary gt-btn-sm w-full justify-center">
                                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" /></svg>
                                                <span>Aprovar Orçamento</span>
                                            </button>
                                        </form>
                                        <form action={`/portal/solicitacoes/${requestDetail.id}/recusar`} method="post" class="m-0">
                                            <button type="submit" class="gt-btn-danger-ghost gt-btn-sm w-full justify-center">
                                                <span>Solicitar Revisão</span>
                                            </button>
                                        </form>
                                    </div>
                                )}

                                {pendingInvoice && (
                                    <div class="gt-project-payment-strip !flex-col !items-stretch gap-2.5">
                                        <div>
                                            <div class="gt-project-payment-title">Pagamento Obrigatório Pendente</div>
                                            <div class="gt-project-payment-sub">
                                                Fatura de {formatMoney(pendingInvoice.amount, pendingInvoice.currency || linkedQuotation?.currency)} em aberto. A quitação é indispensável para liberar e manter a execução do projeto.
                                            </div>
                                        </div>
                                        <a href={`/portal/financeiro?pagar=${pendingInvoice.id}`} class="gt-btn-primary gt-btn-sm w-full justify-center">
                                            <span>{(pendingInvoice.currency || linkedQuotation?.currency) === 'AOA' ? 'Pagar (IBAN / Multicaixa) →' : 'Realizar Pagamento (PIX) →'}</span>
                                        </a>
                                    </div>
                                )}

                                {(requestDetail.status === 'approved' || requestDetail.status === 'in_progress' || requestDetail.status === 'completed') && (
                                    <a href="/portal/projetos" class={pendingInvoice ? 'gt-btn-outline gt-btn-sm w-full justify-center' : 'gt-btn-primary gt-btn-sm w-full justify-center'}>
                                        <span>Acompanhar Meu Projeto →</span>
                                    </a>
                                )}

                                {requestDetail.status === 'new' && (
                                    <form
                                        action={`/portal/solicitacoes/${requestDetail.id}/cancelar`}
                                        method="post"
                                        class="m-0 pt-1"
                                        data-confirm="Deseja realmente cancelar esta solicitação antes do início da análise?"
                                    >
                                        <button type="submit" class="gt-btn-danger-ghost gt-btn-xs w-full justify-center">
                                            <span>Cancelar Solicitação</span>
                                        </button>
                                    </form>
                                )}

                                {requestDetail.status === 'cancelled' && (
                                    <a href="/portal/solicitacoes/nova" class="gt-btn-primary gt-btn-sm w-full justify-center">
                                        <span>+ Abrir Nova Solicitação</span>
                                    </a>
                                )}
                            </aside>

                            {/* Card de Suporte Institucional (Paleta 3: Azul Petróleo + Amarelo Ouro) */}
                            <div class="gt-petrol-cta-card rounded-2xl p-5" style="flex-shrink: 0;">
                                <div class="gt-petrol-cta-title mb-1.5">Dúvidas sobre esta demanda?</div>
                                <p class="gt-petrol-cta-desc">
                                    Fale em tempo real com nossa equipe técnica pelo chat ou acompanhe suas propostas comerciais.
                                </p>
                                <div class="space-y-2">
                                    <a href="/portal/atendimento" class="gt-btn-primary gt-btn-sm w-full justify-center">
                                        <span>Falar com a Equipe &rarr;</span>
                                    </a>
                                    {isErpReqDetail && (
                                        <a href={angolaWaUrl} target="_blank" rel="noopener noreferrer" class="gt-btn-outline gt-btn-xs w-full justify-center" style="border-color: rgba(37, 211, 102, 0.45); color: #86EFAC;">
                                            <span>Suporte Negomil Angola ({angolaSettings.whatsappDisplay}) ↗</span>
                                        </a>
                                    )}
                                    <a href="/portal/orcamentos" class="gt-btn-outline gt-btn-xs w-full justify-center" style="border-color: rgba(231, 240, 245, 0.25); color: #E7F0F5;">
                                        <span>Ver Meus Orçamentos</span>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </PortalLayout>
        );
    }

    const openCount = requests.filter((r: any) => ['new', 'analyzing', 'in_review', 'awaiting_info'].includes(r.status)).length;
    const awaitingApprovalCount = requests.filter((r: any) => r.status === 'quotation_sent').length;
    const activeDoneCount = requests.filter((r: any) => ['approved', 'in_progress', 'completed'].includes(r.status)).length;

    return (
        <PortalLayout
            title="Solicitações • Portal do Cliente GundjaTech"
            activeNav="requests"
            currentUser={currentUser}
            clientName={clientName}
            successMessage={successMessage}
            errorMessage={errorMessage}
        >
            <div class="gt-list-shell">
                <div class="gt-page-header !mb-0" style="flex-shrink: 0;">
                    <div>
                        <h1 class="gt-font-display text-lg sm:text-xl font-extrabold text-white">Solicitações de Serviço</h1>
                        <p class="text-xs text-[#8C95AA] mt-0.5">Consulte e acompanhe suas demandas, orçamentos solicitados e prazos.</p>
                    </div>
                    <div class="flex items-center gap-2 shrink-0 flex-wrap">
                        <a href="/portal/orcamentos" class="gt-btn-outline gt-btn-sm">
                            <span>Ver Meus Orçamentos</span>
                            <span>&rarr;</span>
                        </a>
                        <a href="/portal/solicitacoes/nova" class="gt-btn-primary gt-btn-sm">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4" />
                            </svg>
                            <span>Nova Solicitação</span>
                        </a>
                    </div>
                </div>

                {/* 4 KPIs Executivos Compactos */}
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5" style="flex-shrink: 0;">
                    <div class="gtb-card gtb-kpi-gold !py-3 !px-4 flex items-center justify-between gap-2">
                        <div>
                            <span class="block text-[10px] font-extrabold uppercase tracking-wider text-[#8C95AA]">Total de Pedidos</span>
                            <span class="gt-font-display text-lg font-extrabold text-white mt-0.5 block" style="font-variant-numeric: tabular-nums;">{requests.length}</span>
                        </div>
                        <span class="gt-badge gt-badge-info">Histórico</span>
                    </div>
                    <div class="gtb-card gtb-kpi-blue !py-3 !px-4 flex items-center justify-between gap-2">
                        <div>
                            <span class="block text-[10px] font-extrabold uppercase tracking-wider text-[#8C95AA]">Em Triagem / Análise</span>
                            <span class="gt-font-display text-lg font-extrabold text-white mt-0.5 block" style="font-variant-numeric: tabular-nums;">{openCount}</span>
                        </div>
                        <span class="gt-badge gt-badge-info">Análise</span>
                    </div>
                    <div class="gtb-card !py-3 !px-4 flex items-center justify-between gap-2">
                        <div>
                            <span class="block text-[10px] font-extrabold uppercase tracking-wider text-[#8C95AA]">Aguardando Aprovação</span>
                            <span class="gt-font-display text-lg font-extrabold text-[#F2C230] mt-0.5 block" style="font-variant-numeric: tabular-nums;">{awaitingApprovalCount}</span>
                        </div>
                        <span class="gt-badge gt-badge-warning">Proposta</span>
                    </div>
                    <div class="gtb-card gtb-kpi-petrol !py-3 !px-4 flex items-center justify-between gap-2">
                        <div>
                            <span class="block text-[10px] font-extrabold uppercase tracking-wider text-[#8C95AA]">Em Execução / Entregues</span>
                            <span class="gt-font-display text-lg font-extrabold text-[#34D399] mt-0.5 block" style="font-variant-numeric: tabular-nums;">{activeDoneCount}</span>
                        </div>
                        <span class="gt-badge gt-badge-success">Aprovado</span>
                    </div>
                </div>

                {requests.length === 0 ? (
                    <div class="gtb-card !p-8 text-center">
                        <div class="gt-crm-empty-frame" style="margin-top: 0;">
                            <span class="gt-crm-empty-icon" aria-hidden="true">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                            </span>
                            <h3 class="gt-font-display text-sm sm:text-base font-extrabold text-white" style="margin: 0 0 6px 0;">
                                Nenhuma solicitação aberta
                            </h3>
                            <p class="text-xs text-[#8C95AA]" style="max-width: 400px; line-height: 1.6; margin: 0 0 18px 0;">
                                Precisa de um novo site, funcionalidade ou ajuste técnico? Use o botão <strong>+ Nova Solicitação</strong> no topo para iniciar seu pedido.
                            </p>
                            <a href="/portal/solicitacoes/nova" class="gt-btn-primary gt-btn-xs">Abrir Primeira Solicitação →</a>
                        </div>
                    </div>
                ) : (
                    <div class="gtb-card gt-list-table-card !p-0 overflow-hidden">
                        <div class="gt-table-wrap gt-list-table-scroll">
                            <table class="w-full text-left text-xs">
                                <thead>
                                    <tr class="border-b border-white/10 text-[10.5px] uppercase tracking-wider text-[#8C95AA]">
                                        <th class="py-3.5 px-5">Protocolo</th>
                                        <th class="py-3.5 px-5">Título / Demanda</th>
                                        <th class="py-3.5 px-5">Abertura</th>
                                        <th class="py-3.5 px-5">Status</th>
                                        <th class="py-3.5 px-5 text-right">Ação</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-white/5">
                                    {requests.map((r: any) => {
                                        const stBadge =
                                            r.status === 'approved' || r.status === 'completed'
                                                ? 'gt-badge-success'
                                                : r.status === 'cancelled'
                                                    ? 'gt-badge-danger'
                                                    : r.status === 'quotation_sent'
                                                        ? 'gt-badge-warning'
                                                        : 'gt-badge-info';
                                        const titleText = r.service_title || r.title || 'Solicitação';
                                        return (
                                            <tr class="hover:bg-white/[0.02] transition">
                                                <td class="py-3.5 px-5 text-xs font-extrabold font-mono text-[#F2C230] whitespace-nowrap">
                                                    <a href={`/portal/solicitacoes/${r.id}`} class="text-inherit no-underline hover:underline">
                                                        {r.protocol}
                                                    </a>
                                                </td>
                                                <td class="py-3.5 px-5 text-xs font-bold text-white">
                                                    <a
                                                        href={`/portal/solicitacoes/${r.id}`}
                                                        title={titleText}
                                                        class="text-inherit no-underline hover:text-[#16749A] block"
                                                        style="max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
                                                    >
                                                        {titleText}
                                                    </a>
                                                </td>
                                                <td class="py-3.5 px-5 text-xs text-[#8C95AA] whitespace-nowrap" style="font-variant-numeric: tabular-nums;">
                                                    {formatPortalDateBrt(r.created_at)}
                                                </td>
                                                <td class="py-3.5 px-5 whitespace-nowrap">
                                                    <span class={`gt-badge ${stBadge}`}>{reqStatusLabel[r.status] || r.status}</span>
                                                </td>
                                                <td class="py-3.5 px-5 text-right whitespace-nowrap">
                                                    <a href={`/portal/solicitacoes/${r.id}`} class="gt-btn-outline gt-btn-xs">
                                                        <span>Acompanhar</span>
                                                        <span>&rarr;</span>
                                                    </a>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </PortalLayout>
    );
};
