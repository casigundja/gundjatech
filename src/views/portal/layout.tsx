import type { FC, PropsWithChildren } from 'hono/jsx';
import { resolveToastMeta } from '../../lib/toast';
import { GT_ADMIN_CSS_VERSION, GT_TAILWIND_CSS_VERSION, GT_FAVICON_VERSION, GT_DATEPICKER_JS_VERSION } from '../../lib/assets';

interface PortalLayoutProps {
    title?: string;
    activeNav?: string;
    currentUser: {
        id: number;
        name: string;
        email: string;
        role: string;
    };
    clientName?: string;
    successMessage?: string | null;
    errorMessage?: string | null;
}

export const PortalLayout: FC<PropsWithChildren<PortalLayoutProps>> = ({
    title = 'Portal do Cliente • GundjaTech',
    activeNav = 'dashboard',
    currentUser,
    clientName,
    successMessage,
    errorMessage,
    children
}) => {
    const initials = (currentUser.name || 'GT').slice(0, 2).toUpperCase();
    const displayName = clientName || currentUser.name;
    const headerTitle = title.split('•')[0].trim() || 'Início & Resumo';

    return (
        <html lang="pt-BR" class="h-full" data-admin-theme="light">
            <head>
                <meta charset="UTF-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                <title>{title}</title>
                <link rel="icon" type="image/svg+xml" href={`/img/favicon.svg?v=${GT_FAVICON_VERSION}`} />
                <link rel="icon" href={`/favicon.ico?v=${GT_FAVICON_VERSION}`} sizes="any" />
                <link rel="icon" href={`/img/favicon-32x32.png?v=${GT_FAVICON_VERSION}`} type="image/png" sizes="32x32" />
                <link rel="apple-touch-icon" sizes="180x180" href={`/img/apple-touch-icon.png?v=${GT_FAVICON_VERSION}`} />
                <meta name="theme-color" content="#063B5C" />
                <link rel="preload" href="/fonts/ZalandoSansExpanded-Regular.woff2" as="font" type="font/woff2" crossOrigin="" />
                <link rel="preload" href="/fonts/ZalandoSansExpanded-Bold.woff2" as="font" type="font/woff2" crossOrigin="" />
                <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
                <link rel="stylesheet" href={`/css/gt-tailwind.css?v=${GT_TAILWIND_CSS_VERSION}`} />
                <link rel="stylesheet" href={`/css/gt-admin.css?v=${GT_ADMIN_CSS_VERSION}`} />
                <script src={`/js/gt-datepicker.js?v=${GT_DATEPICKER_JS_VERSION}`} defer></script>
                <script dangerouslySetInnerHTML={{
                    __html: `
                    (function () {
                        function syncPortalThemeBtn(theme) {
                            var btn = document.getElementById('gt-portal-theme-toggle');
                            if (!btn) return;
                            var nextLabel = theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro';
                            btn.setAttribute('title', nextLabel);
                            btn.setAttribute('aria-label', nextLabel);
                            btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
                        }
                        function applyPortalTheme(val) {
                            var theme = val === 'dark' ? 'dark' : 'light';
                            document.documentElement.setAttribute('data-admin-theme', theme);
                            document.documentElement.classList.toggle('dark', theme === 'dark');
                            if (document.body) {
                                document.body.classList.toggle('is-light-mode', theme === 'light');
                                document.body.classList.toggle('is-dark-mode', theme === 'dark');
                            }
                            syncPortalThemeBtn(theme);
                            return theme;
                        }
                        window.GT_SetPortalTheme = function (val) {
                            var theme = applyPortalTheme(val);
                            try { localStorage.setItem('gt_portal_theme', theme); } catch (e) {}
                            return theme;
                        };
                        window.GT_TogglePortalTheme = function () {
                            var current = document.documentElement.getAttribute('data-admin-theme') === 'dark' ? 'dark' : 'light';
                            return window.GT_SetPortalTheme(current === 'dark' ? 'light' : 'dark');
                        };
                        var saved = 'light';
                        try { saved = localStorage.getItem('gt_portal_theme') || 'light'; } catch (e) {}
                        applyPortalTheme(saved);

                        function applyPortalSidebar(collapsed, animate) {
                            var isCol = !!collapsed;
                            if (animate) {
                                document.documentElement.classList.add('gt-sidebar-animating');
                                clearTimeout(window.__gtPortalSidebarAnimTimer);
                                window.__gtPortalSidebarAnimTimer = setTimeout(function () {
                                    document.documentElement.classList.remove('gt-sidebar-animating');
                                }, 280);
                            }
                            document.documentElement.setAttribute('data-sidebar-collapsed', isCol ? '1' : '0');
                            var aside = document.getElementById('gt-portal-sidebar');
                            var btn = document.getElementById('gt-portal-collapse-btn');
                            if (aside) aside.classList.toggle('is-collapsed', isCol);
                            if (document.body) document.body.classList.toggle('gt-sidebar-is-collapsed', isCol);
                            if (btn) {
                                var lbl = isCol ? 'Expandir menu' : 'Recolher menu';
                                btn.setAttribute('data-tip', lbl);
                                btn.setAttribute('aria-label', lbl);
                                btn.removeAttribute('title');
                            }
                        }
                        var initPortalCollapsed = false;
                        try { initPortalCollapsed = localStorage.getItem('gt_portal_sidebar_collapsed') === '1'; } catch (e) {}
                        document.documentElement.setAttribute('data-sidebar-collapsed', initPortalCollapsed ? '1' : '0');

                        window.GT_TogglePortalSidebar = function () {
                            var next = document.documentElement.getAttribute('data-sidebar-collapsed') !== '1';
                            applyPortalSidebar(next, true);
                            try { localStorage.setItem('gt_portal_sidebar_collapsed', next ? '1' : '0'); } catch (e) {}
                        };
                        document.addEventListener('DOMContentLoaded', function () {
                            applyPortalTheme(document.documentElement.getAttribute('data-admin-theme') || saved);
                            applyPortalSidebar(initPortalCollapsed, false);
                        });
                    })();
                ` }} />
            </head>
            <body class="gt-admin-boost font-sans antialiased h-full flex overflow-hidden is-light-mode">
                <script dangerouslySetInnerHTML={{
                    __html: `
                    (function () {
                        var t = document.documentElement.getAttribute('data-admin-theme') || 'light';
                        document.body.classList.toggle('is-light-mode', t === 'light');
                        document.body.classList.toggle('is-dark-mode', t !== 'light');
                    })();
                ` }} />

                {/* Mobile Backdrop */}
                <div
                    id="gt-portal-backdrop"
                    onclick="document.getElementById('gt-portal-sidebar').classList.add('-translate-x-full');this.classList.add('hidden')"
                    class="hidden fixed inset-0 z-40 bg-black/75 backdrop-blur-xs lg:hidden"
                ></div>

                {/* Left Sidebar */}
                <aside
                    id="gt-portal-sidebar"
                    class="gtb-sidebar fixed inset-y-0 left-0 z-50 lg:static lg:inset-0 shrink-0 -translate-x-full lg:translate-x-0 transition-transform duration-200 flex flex-col justify-between"
                >
                    <div class="flex flex-col min-h-0 flex-1 overflow-x-hidden">
                        {/* Brand Header */}
                        <div class="gtb-sidebar-brand-row h-[72px] flex items-center justify-between px-4 shrink-0 border-b border-white/5">
                            <a href="/portal" class="flex items-center gap-2.5 no-underline">
                                <span class="gtb-brand-badge">
                                    <img src="/img/favicon.svg?v=gt-icon4" alt="GundjaTech" class="w-5 h-5 object-contain" />
                                </span>
                                <span class="gt-font-display gtb-brand-word text-sm font-bold tracking-tight text-white">
                                    Gundja<span class="gtb-brand-tech text-[#F2C230] font-normal">Tech</span>
                                </span>
                            </a>
                            <button
                                type="button"
                                onclick="document.getElementById('gt-portal-sidebar').classList.add('-translate-x-full');document.getElementById('gt-portal-backdrop').classList.add('hidden')"
                                class="text-gray-400 hover:text-white lg:hidden p-1"
                                aria-label="Fechar menu"
                            >
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>

                        {/* Active Client Workspace Card */}
                        <div class="gt-portal-workspace-card mx-3 mt-3 mb-1 px-3.5 py-3 rounded-xl">
                            <div class="flex items-center justify-between gap-2">
                                <span class="gt-portal-ws-label text-[10px] font-extrabold uppercase tracking-wider">Área do Cliente</span>
                                <span class="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500">
                                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                    Online
                                </span>
                            </div>
                            <div class="gt-portal-ws-name text-xs font-extrabold truncate mt-1" title={displayName}>
                                {displayName}
                            </div>
                        </div>

                        <div class="gtb-section-head">
                            <span>Comercial &amp; Operação</span>
                        </div>

                        <nav class="px-3 space-y-0.5 overflow-y-auto flex-1">
                            <a href="/portal" class={`gtb-nav-item ${activeNav === 'dashboard' ? 'is-active' : ''}`} title="Visão Geral">
                                <div class="flex items-center gap-3">
                                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                                    <span>Visão Geral</span>
                                </div>
                            </a>

                            <a href="/portal/solicitacoes" class={`gtb-nav-item ${activeNav === 'requests' ? 'is-active' : ''}`} title="Solicitações">
                                <div class="flex items-center gap-3">
                                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                    <span>Solicitações</span>
                                </div>
                            </a>

                            <a href="/portal/orcamentos" class={`gtb-nav-item ${activeNav === 'quotations' ? 'is-active' : ''}`} title="Orçamentos">
                                <div class="flex items-center gap-3">
                                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" /></svg>
                                    <span>Orçamentos</span>
                                </div>
                            </a>

                            <a href="/portal/projetos" class={`gtb-nav-item ${activeNav === 'projects' ? 'is-active' : ''}`} title="Projetos">
                                <div class="flex items-center gap-3">
                                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                                    <span>Projetos</span>
                                </div>
                            </a>

                            <div class="gtb-section-head gtb-section-head-divided">
                                <span>Financeiro &amp; Serviços</span>
                            </div>

                            <a href="/portal/financeiro" class={`gtb-nav-item ${activeNav === 'finance' ? 'is-active' : ''}`} title="Financeiro">
                                <div class="flex items-center gap-3 min-w-0">
                                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                                    <span class="truncate">Financeiro</span>
                                </div>
                                <span id="gt-portal-finance-badge" class="gt-portal-nav-badge hidden" style="display: none;" aria-label="Faturas pendentes">0</span>
                            </a>

                            <a href="/portal/dominios" class={`gtb-nav-item ${activeNav === 'domains' ? 'is-active' : ''}`} title="Domínios & DNS">
                                <div class="flex items-center gap-3">
                                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>
                                    <span>Domínios &amp; DNS</span>
                                </div>
                            </a>

                            <a href="/portal/campanhas" class={`gtb-nav-item ${activeNav === 'campaigns' ? 'is-active' : ''}`} title="Campanhas & Tráfego">
                                <div class="flex items-center gap-3">
                                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                                    <span>Campanhas &amp; Tráfego</span>
                                </div>
                            </a>

                            <div class="gtb-section-head gtb-section-head-divided">
                                <span>Atendimento &amp; IA</span>
                            </div>

                            <a href="/portal/atendimento" class={`gtb-nav-item ${activeNav === 'chat' ? 'is-active' : ''}`} title="Chat ao Vivo">
                                <div class="flex items-center gap-3">
                                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                                    <span>Chat ao Vivo</span>
                                </div>
                            </a>

                            <div class="pt-2 mt-2 border-t border-white/10">
                                <a href="/" class="gtb-nav-item" title="Voltar para o site">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                                        <span>Voltar para o site</span>
                                    </div>
                                </a>
                            </div>
                        </nav>
                    </div>

                    {/* Sidebar Footer / User Info */}
                    <div class="gtb-sidebar-footer-collapse">
                        <button
                            type="button"
                            id="gt-portal-collapse-btn"
                            onclick="window.GT_TogglePortalSidebar && window.GT_TogglePortalSidebar()"
                            class="gtb-sidebar-collapse-btn gtb-sidebar-footer-toggle"
                            title="Recolher menu"
                            aria-label="Recolher ou expandir menu lateral"
                        >
                            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect width="18" height="18" x="3" y="3" rx="2" />
                                <path d="M9 3v18" />
                                <path d="m15 9-3 3 3 3" />
                            </svg>
                            <span class="gtb-collapse-label">Recolher menu</span>
                        </button>
                    </div>

                    <div class="gt-portal-sidebar-footer">
                        <div class="gt-portal-footer-card">
                            <a href="/minha-conta" class="gt-portal-footer-user" title="Minha Conta">
                                <span class="gt-portal-footer-avatar">{initials}</span>
                                <div class="min-w-0 flex-1">
                                    <div class="gt-portal-user-name text-xs font-extrabold truncate">{currentUser.name}</div>
                                    <div class="gt-portal-user-email text-[10.5px] truncate">{currentUser.email}</div>
                                </div>
                            </a>
                            <form action="/auth/logout" method="post" class="m-0 shrink-0">
                                <button
                                    type="submit"
                                    data-tip="Sair do Portal"
                                    data-tip-danger="1"
                                    aria-label="Sair do Portal"
                                    class="gt-portal-logout-btn"
                                >
                                    <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
                                </button>
                            </form>
                        </div>
                    </div>
                </aside>

                {/* Main Workspace Area */}
                <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
                    <header class="gtb-topbar relative z-[80]">
                        <div class="gtb-topbar-left flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <button
                                type="button"
                                onclick="document.getElementById('gt-portal-sidebar').classList.toggle('-translate-x-full');document.getElementById('gt-portal-backdrop').classList.toggle('hidden')"
                                class="gtb-mobile-toggle gt-mobile-toggle gtb-icon-btn rounded-xl shrink-0 lg:hidden"
                                aria-label="Alternar Menu"
                            >
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
                            </button>
                            <h1 class="gt-font-display text-base sm:text-lg font-bold tracking-tight truncate">
                                {headerTitle}
                            </h1>
                        </div>

                        <div class="gtb-topbar-right flex items-center justify-end gap-2 sm:gap-3 shrink-0">
                            {/* Single Theme / Mode Toggle Button */}
                            <button
                                type="button"
                                id="gt-portal-theme-toggle"
                                onclick="window.GT_TogglePortalTheme && window.GT_TogglePortalTheme()"
                                class="gtb-icon-btn gtb-theme-toggle cursor-pointer"
                                title="Alternar entre modo claro e modo escuro"
                                aria-label="Alternar entre modo claro e modo escuro"
                                aria-pressed="false"
                            >
                                <svg class="gtb-theme-icon-sun w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                                <svg class="gtb-theme-icon-moon w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" /></svg>
                            </button>

                            {/* Central de Notificações do Cliente (mesmo padrão visual do Admin) */}
                            <div class="relative">
                                <button
                                    type="button"
                                    id="gt-portal-bell-btn"
                                    onclick="document.getElementById('gt-portal-notif-dropdown').classList.toggle('hidden')"
                                    class="gtb-icon-btn relative cursor-pointer"
                                    title="Central de Notificações"
                                    aria-label="Abrir notificações"
                                >
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                                    <span id="gt-portal-bell-dot" class="hidden absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]"></span>
                                </button>

                                <div
                                    id="gt-portal-notif-dropdown"
                                    style="z-index: 120; width: min(24rem, calc(100vw - 2rem));"
                                    class="hidden gtb-dropdown gtb-notif-panel absolute right-0 mt-2.5 rounded-2xl shadow-2xl z-[120] overflow-hidden"
                                >
                                    <div class="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                                        <div class="flex items-center gap-2">
                                            <span class="w-2 h-2 rounded-full bg-[#F2C230]"></span>
                                            <span class="gt-font-display text-xs font-extrabold text-white whitespace-nowrap">Central de Notificações</span>
                                        </div>
                                        <button type="button" id="gt-portal-notif-clear-all" class="hidden text-[10.5px] font-bold text-[#8C95AA] hover:text-[#F2C230] transition cursor-pointer">
                                            Limpar tudo
                                        </button>
                                    </div>
                                    <div id="gt-portal-notif-list" class="max-h-80 overflow-y-auto divide-y divide-white/5">
                                        <div class="gtb-notif-empty px-6 py-8 flex flex-col items-center text-center">
                                            <span class="gtb-notif-empty-icon">
                                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M5 13l4 4L19 7" /></svg>
                                            </span>
                                            <div class="mt-3 text-[13px] font-extrabold text-white">Carregando notificações...</div>
                                        </div>
                                    </div>
                                    <div class="px-4 py-2.5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-2 text-[11px] font-bold">
                                        <a href="/portal/orcamentos" class="text-[#F2C230] hover:underline no-underline whitespace-nowrap">Ver Orçamentos →</a>
                                        <a href="/portal/financeiro" class="text-[#D5DCEB] hover:text-[#F2C230] hover:underline no-underline ml-auto whitespace-nowrap">Ver Financeiro →</a>
                                    </div>
                                </div>
                            </div>

                            <a href="/" target="_blank" class="gt-btn-outline gt-btn-sm" title="Abrir site institucional">
                                <span class="hidden md:inline">Ir para o Site</span>
                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                            </a>
                        </div>
                    </header>

                    {/* Flash Toast Notifications — idêntico ao Painel Admin (Auto-dismiss 5s / 6.5s + pause on hover + URL cleanup) */}
                    {(() => {
                        const okMeta = successMessage ? resolveToastMeta(successMessage, false) : null;
                        const errMeta = errorMessage ? resolveToastMeta(errorMessage, true) : null;
                        return (
                            <div id="gt-flash-toast-stack" class="gt-flash-toast-stack" aria-live="polite">
                                {successMessage && okMeta && (
                                    <div class="gt-flash-toast gt-flash-toast--success" role="status" data-auto-dismiss="5000">
                                        <span class="gt-flash-toast__icon" aria-hidden="true">
                                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3" d={okMeta.iconPath} /></svg>
                                        </span>
                                        <div class="gt-flash-toast__content">
                                            <div class="gt-flash-toast__title">{okMeta.title}</div>
                                            <div class="gt-flash-toast__msg">{successMessage}</div>
                                        </div>
                                        <button type="button" class="gt-flash-toast__close" aria-label="Fechar notificação" onclick="var t=this.closest('.gt-flash-toast');if(t){t.classList.add('is-leaving');setTimeout(function(){t.remove();},250);}">
                                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                        <span class="gt-flash-toast__bar"></span>
                                    </div>
                                )}
                                {errorMessage && errMeta && (
                                    <div class={`gt-flash-toast gt-flash-toast--${errMeta.variant}`} role={errMeta.variant === 'error' ? 'alert' : 'status'} data-auto-dismiss="6500">
                                        <span class="gt-flash-toast__icon" aria-hidden="true">
                                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3" d={errMeta.iconPath} /></svg>
                                        </span>
                                        <div class="gt-flash-toast__content">
                                            <div class="gt-flash-toast__title">{errMeta.title}</div>
                                            <div class="gt-flash-toast__msg">{errorMessage}</div>
                                        </div>
                                        <button type="button" class="gt-flash-toast__close" aria-label="Fechar notificação" onclick="var t=this.closest('.gt-flash-toast');if(t){t.classList.add('is-leaving');setTimeout(function(){t.remove();},250);}">
                                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                        <span class="gt-flash-toast__bar" style="animation-duration: 6.5s;"></span>
                                    </div>
                                )}
                            </div>
                        );
                    })()}

                    {/* Main Content Canvas */}
                    <main class="gt-admin-main flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7 space-y-6">
                        {activeNav !== 'finance' && (
                            <div id="gt-portal-billing-banner" class="gt-billing-alert-banner hidden" style="display: none;" role="alert">
                                <div class="gt-billing-alert-left">
                                    <span class="gt-billing-alert-icon" aria-hidden="true">
                                        <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                                        </svg>
                                    </span>
                                    <div class="min-w-0">
                                        <div id="gt-portal-billing-title" class="gt-billing-alert-title">Pagamento Obrigatório Pendente</div>
                                        <p id="gt-portal-billing-desc" class="gt-billing-alert-desc">
                                            A confirmação do pagamento é indispensável para liberar e manter a execução e entrega do seu projeto.
                                        </p>
                                    </div>
                                </div>
                                <a id="gt-portal-billing-cta" href="/portal/financeiro" class="gt-btn-primary gt-btn-sm shrink-0">
                                    <span>Realizar Pagamento &rarr;</span>
                                </a>
                            </div>
                        )}
                        {children}
                    </main>
                </div>

                {/* Modal Executivo de Próximo Passo Pós-Aprovação (Pergunta se deseja ver/pagar a fatura agora) */}
                <div
                    id="gt-portal-approved-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="gt-approved-modal-title"
                    style="display: none; position: fixed; inset: 0; margin: 0; z-index: 210; align-items: center; justify-content: center; padding: 16px;"
                    class="gt-modal-overlay bg-[#041E30]/75 backdrop-blur-xs"
                    onclick="if(event.target===this){this.style.display='none';}"
                >
                    <div class="gt-approved-dialog">
                        <div class="gt-approved-head">
                            <div class="flex items-start justify-between gap-3">
                                <div class="flex items-center gap-3 min-w-0">
                                    <span class="gt-approved-head-icon" aria-hidden="true">
                                        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
                                        </svg>
                                    </span>
                                    <div class="min-w-0">
                                        <div class="gt-approved-kicker">Próximo Passo Obrigatório</div>
                                        <h3 id="gt-approved-modal-title" class="gt-approved-title">
                                            Orçamento Aprovado com Sucesso!
                                        </h3>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onclick="var m=document.getElementById('gt-portal-approved-modal');if(m)m.style.display='none';"
                                    class="gt-approved-close"
                                    aria-label="Fechar"
                                >
                                    &times;
                                </button>
                            </div>
                        </div>

                        <div class="gt-approved-body">
                            <div id="gt-approved-amount-box" class="gt-approved-amount-box">
                                <span class="gt-approved-amount-label">Fatura gerada para início</span>
                                <span id="gt-approved-amount-val" class="gt-approved-amount-val">—</span>
                            </div>

                            <p class="gt-approved-desc">
                                Sua fatura já foi emitida no <strong>Financeiro</strong>. Para liberar o início imediato da execução pela engenharia GundjaTech, é obrigatório concluir o pagamento.
                            </p>
                            <p class="gt-approved-question">
                                Deseja visualizar a fatura e realizar o pagamento agora?
                            </p>

                            <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onclick="var m=document.getElementById('gt-portal-approved-modal');if(m)m.style.display='none';"
                                    class="gt-btn-outline gt-btn-sm justify-center"
                                >
                                    Agora Não, Pagar Depois
                                </button>
                                <a
                                    id="gt-approved-pay-cta"
                                    href="/portal/financeiro"
                                    class="gt-btn-primary gt-btn-sm justify-center"
                                >
                                    <span>Ver Fatura e Pagar Agora &rarr;</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <script dangerouslySetInnerHTML={{
                    __html: `
                    (function () {
                        // Auto-dismiss dos toasts de feedback (?success= / ?error=) + pausa no hover + limpeza da URL (idêntico ao Admin)
                        (function initFlashToasts() {
                            var toasts = document.querySelectorAll('#gt-flash-toast-stack .gt-flash-toast');
                            if (!toasts.length) return;
                            try {
                                var url = new URL(window.location.href);
                                if (url.searchParams.has('success') || url.searchParams.has('error')) {
                                    url.searchParams.delete('success');
                                    url.searchParams.delete('error');
                                    window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);
                                }
                            } catch (e) {}
                            toasts.forEach(function (toast) {
                                var remaining = parseInt(toast.getAttribute('data-auto-dismiss') || '5000', 10);
                                var startedAt = Date.now();
                                var timer = null;
                                function dismiss() {
                                    toast.classList.add('is-leaving');
                                    setTimeout(function () { toast.remove(); }, 260);
                                }
                                function start() {
                                    startedAt = Date.now();
                                    timer = setTimeout(dismiss, Math.max(400, remaining));
                                }
                                toast.addEventListener('mouseenter', function () {
                                    if (timer) {
                                        clearTimeout(timer);
                                        timer = null;
                                        remaining -= (Date.now() - startedAt);
                                    }
                                });
                                toast.addEventListener('mouseleave', function () {
                                    if (!timer && remaining > 0) start();
                                });
                                start();
                            });
                        })();

                        // Modal corporativo de confirmação (idêntico ao Admin — substitui window.confirm nativo)
                        function initCorporateConfirmModal() {
                            var overlay = document.getElementById('gt-confirm-modal');
                            if (!overlay || overlay.dataset.gtBound === '1') return;
                            overlay.dataset.gtBound = '1';
                            var titleEl = document.getElementById('gt-confirm-title');
                            var msgEl = document.getElementById('gt-confirm-message');
                            var subEl = document.getElementById('gt-confirm-subnote');
                            var btnCancel = document.getElementById('gt-confirm-cancel');
                            var btnOk = document.getElementById('gt-confirm-ok');
                            var pendingForm = null;

                            function extractConfirmMsg(attrVal) {
                                if (!attrVal) return '';
                                var m = attrVal.match(/confirm\\(\\s*(['"])([\\s\\S]*?)\\1\\s*\\)/);
                                return m ? m[2] : '';
                            }

                            document.querySelectorAll('form[onsubmit*="confirm("]').forEach(function (f) {
                                var msg = extractConfirmMsg(f.getAttribute('onsubmit'));
                                if (msg) {
                                    f.setAttribute('data-confirm', msg);
                                    f.removeAttribute('onsubmit');
                                }
                            });
                            document.querySelectorAll('button[onclick*="confirm("], input[onclick*="confirm("]').forEach(function (b) {
                                var msg = extractConfirmMsg(b.getAttribute('onclick'));
                                var f = b.closest('form');
                                if (msg && f) {
                                    f.setAttribute('data-confirm', msg);
                                    b.removeAttribute('onclick');
                                }
                            });

                            function closeModal() {
                                overlay.classList.remove('is-open');
                                overlay.setAttribute('aria-hidden', 'true');
                                pendingForm = null;
                                if (btnOk) {
                                    btnOk.disabled = false;
                                    btnOk.innerHTML = 'Confirmar';
                                }
                            }

                            function openModal(form, message) {
                                pendingForm = form;
                                var isDelete = /excluir|remover|apagar|deletar/i.test(message);
                                if (titleEl) titleEl.textContent = isDelete ? 'Confirmar Exclusão' : 'Confirmar Ação';
                                if (msgEl) msgEl.textContent = message;
                                if (subEl) subEl.style.display = isDelete ? 'block' : 'none';
                                if (btnOk) {
                                    btnOk.disabled = false;
                                    btnOk.textContent = isDelete ? 'Sim, Excluir' : 'Confirmar';
                                }
                                overlay.classList.add('is-open');
                                overlay.setAttribute('aria-hidden', 'false');
                                if (btnCancel) btnCancel.focus();
                            }

                            document.addEventListener('submit', function (ev) {
                                var form = ev.target;
                                if (!form || form.tagName !== 'FORM') return;
                                var msg = form.getAttribute('data-confirm');
                                if (!msg || form.dataset.gtConfirmed === '1') return;
                                ev.preventDefault();
                                ev.stopImmediatePropagation();
                                openModal(form, msg);
                            }, true);

                            if (btnCancel) btnCancel.addEventListener('click', closeModal);
                            overlay.addEventListener('click', function (ev) {
                                if (ev.target === overlay) closeModal();
                            });
                            document.addEventListener('keydown', function (ev) {
                                if (ev.key === 'Escape' && overlay.classList.contains('is-open')) closeModal();
                            });
                            if (btnOk) {
                                btnOk.addEventListener('click', function () {
                                    if (!pendingForm) return;
                                    var formToRun = pendingForm;
                                    formToRun.dataset.gtConfirmed = '1';
                                    btnOk.disabled = true;
                                    btnOk.innerHTML = '<span class="gt-btn-spinner" aria-hidden="true"></span><span>Processando...</span>';
                                    formToRun.submit();
                                });
                            }
                        }

                        if (document.readyState === 'loading') {
                            document.addEventListener('DOMContentLoaded', initCorporateConfirmModal);
                        } else {
                            setTimeout(initCorporateConfirmModal, 0);
                        }

                        // Feedback visual imediato (spinner + "Processando...") em submits do Portal
                        document.addEventListener('submit', function (ev) {
                            if (ev.defaultPrevented) return;
                            var form = ev.target;
                            if (!form || form.tagName !== 'FORM') return;
                            var btn = ev.submitter || form.querySelector('button[type="submit"], button:not([type])');
                            if (!btn || btn.disabled || btn.classList.contains('gt-btn-loading') || btn.classList.contains('gt-portal-logout-btn')) return;
                            var label = btn.getAttribute('data-loading-text') || 'Processando...';
                            btn.classList.add('gt-btn-loading');
                            btn.setAttribute('aria-busy', 'true');
                            btn.innerHTML = '<span class="gt-btn-spinner" aria-hidden="true"></span><span>' + label + '</span>';
                        }, false);

                        // Helper global para disparar toast corporativo via JS (substitui window.alert)
                        window.GT_ShowToast = function (message, variant) {
                            var stack = document.getElementById('gt-flash-toast-stack');
                            if (!stack || !message) return;
                            var v = variant === 'error' ? 'error' : (variant === 'warning' ? 'warning' : 'success');
                            var title = v === 'error' ? 'Não foi possível concluir' : (v === 'warning' ? 'Atenção' : 'Ação concluída');
                            var iconPath = v === 'error'
                                ? 'M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z'
                                : (v === 'warning'
                                    ? 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
                                    : 'M5 13l4 4L19 7');
                            var duration = v === 'success' ? 5000 : 6500;
                            var toast = document.createElement('div');
                            toast.className = 'gt-flash-toast gt-flash-toast--' + v;
                            toast.setAttribute('role', v === 'error' ? 'alert' : 'status');
                            toast.innerHTML = '<span class="gt-flash-toast__icon" aria-hidden="true"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3" d="' + iconPath + '"/></svg></span><div class="gt-flash-toast__content"><div class="gt-flash-toast__title"></div><div class="gt-flash-toast__msg"></div></div><button type="button" class="gt-flash-toast__close" aria-label="Fechar notificação"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M6 18L18 6M6 6l12 12"/></svg></button><span class="gt-flash-toast__bar" style="animation-duration:' + (duration / 1000) + 's;"></span>';
                            toast.querySelector('.gt-flash-toast__title').textContent = title;
                            toast.querySelector('.gt-flash-toast__msg').textContent = String(message);
                            var remaining = duration;
                            var startedAt = Date.now();
                            var timer = null;
                            function dismiss() { toast.classList.add('is-leaving'); setTimeout(function () { toast.remove(); }, 260); }
                            function start() { startedAt = Date.now(); timer = setTimeout(dismiss, Math.max(400, remaining)); }
                            toast.querySelector('.gt-flash-toast__close').addEventListener('click', function () { if (timer) clearTimeout(timer); dismiss(); });
                            toast.addEventListener('mouseenter', function () { if (timer) { clearTimeout(timer); timer = null; remaining -= (Date.now() - startedAt); } });
                            toast.addEventListener('mouseleave', function () { if (!timer && remaining > 0) start(); });
                            stack.appendChild(toast);
                            start();
                        };

                        // Central de Notificações do Portal (polling leve a cada 15s, pausa quando aba está oculta)
                        (function initPortalNotifications() {
                            var P_STORAGE_KEY = 'gt_portal_dismissed_notifs_v1';
                            var clearBtn = document.getElementById('gt-portal-notif-clear-all');
                            var dropdown = document.getElementById('gt-portal-notif-dropdown');
                            var bellBtn = document.getElementById('gt-portal-bell-btn');

                            function getDismissed() {
                                try { return JSON.parse(localStorage.getItem(P_STORAGE_KEY) || '{}') || {}; } catch (e) { return {}; }
                            }
                            function saveDismissed(map) {
                                try { localStorage.setItem(P_STORAGE_KEY, JSON.stringify(map)); } catch (e) {}
                            }

                            document.addEventListener('click', function (ev) {
                                if (!dropdown || dropdown.classList.contains('hidden')) return;
                                if (!dropdown.contains(ev.target) && (!bellBtn || !bellBtn.contains(ev.target))) {
                                    dropdown.classList.add('hidden');
                                }
                            });

                            function renderPortalNotifs(items) {
                                var list = document.getElementById('gt-portal-notif-list');
                                var dot = document.getElementById('gt-portal-bell-dot');
                                if (!list) return;
                                var dismissed = getDismissed();
                                var visible = (items || []).filter(function (it) { return !dismissed[it.key]; });
                                if (dot) dot.classList.toggle('hidden', visible.length === 0);
                                if (clearBtn) clearBtn.classList.toggle('hidden', visible.length === 0);

                                list.innerHTML = '';
                                if (visible.length === 0) {
                                    list.innerHTML = '<div class="gtb-notif-empty px-6 py-8 flex flex-col items-center text-center"><span class="gtb-notif-empty-icon"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M5 13l4 4L19 7"/></svg></span><div class="mt-3 text-[13px] font-extrabold text-white">Tudo em dia por aqui!</div><p class="mt-1 text-[11.5px] leading-relaxed text-[#8C95AA] max-w-[16rem]">Nenhum orçamento, fatura ou mensagem pendente no momento.</p></div>';
                                    return;
                                }
                                visible.forEach(function (item) {
                                    var row = document.createElement('a');
                                    row.href = item.url || '#';
                                    row.className = 'gtb-notif-item flex items-start gap-3 px-4 py-3 transition no-underline';
                                    row.dataset.notifKey = item.key || '';
                                    row.innerHTML = '<div class="min-w-0 flex-1"><div class="flex items-center justify-between gap-2"><span class="text-xs font-bold text-white truncate"></span><span class="text-[9.5px] text-[#8C95AA] shrink-0"></span></div><p class="text-[11px] text-[#8C95AA] truncate mt-0.5"></p></div>';
                                    row.querySelector('.text-white').textContent = item.title || '';
                                    row.querySelector('.shrink-0').textContent = item.time || '';
                                    row.querySelector('p').textContent = item.subtitle || '';
                                    row.addEventListener('click', function () {
                                        if (item.key) {
                                            var map = getDismissed();
                                            map[item.key] = true;
                                            saveDismissed(map);
                                        }
                                    });
                                    list.appendChild(row);
                                });
                            }

                            if (clearBtn) {
                                clearBtn.addEventListener('click', function (ev) {
                                    ev.preventDefault();
                                    var list = document.getElementById('gt-portal-notif-list');
                                    var map = getDismissed();
                                    if (list) {
                                        list.querySelectorAll('.gtb-notif-item').forEach(function (row) {
                                            map[row.dataset.notifKey || ''] = true;
                                        });
                                    }
                                    saveDismissed(map);
                                    renderPortalNotifs([]);
                                });
                            }

                            var pollTimer = null;
                            function schedulePoll(ms) {
                                clearTimeout(pollTimer);
                                pollTimer = setTimeout(fetchPortalNotifs, ms);
                            }
                            document.addEventListener('visibilitychange', function () {
                                if (!document.hidden) schedulePoll(300);
                            });

                            function renderPendingBilling(pb) {
                                var finBadge = document.getElementById('gt-portal-finance-badge');
                                var banner = document.getElementById('gt-portal-billing-banner');
                                var titleEl = document.getElementById('gt-portal-billing-title');
                                var descEl = document.getElementById('gt-portal-billing-desc');
                                var ctaEl = document.getElementById('gt-portal-billing-cta');
                                var count = pb && pb.count ? Number(pb.count) : 0;

                                if (finBadge) {
                                    if (count > 0) {
                                        finBadge.textContent = count > 9 ? '9+' : String(count);
                                        finBadge.classList.remove('hidden');
                                        finBadge.style.display = '';
                                    } else {
                                        finBadge.classList.add('hidden');
                                        finBadge.style.display = 'none';
                                    }
                                }

                                if (banner) {
                                    if (count > 0) {
                                        var brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(pb.total_amount || 0));
                                        var dueTxt = '';
                                        if (pb.next_due_date) {
                                            var p = String(pb.next_due_date).slice(0, 10).split('-');
                                            if (p.length === 3) dueTxt = ' • Vencimento ' + p[2] + '/' + p[1] + '/' + p[0];
                                        }
                                        if (titleEl) {
                                            titleEl.textContent = (pb.has_overdue ? 'Pagamento Vencido • ' : 'Pagamento Obrigatório Pendente • ') + brl;
                                        }
                                        if (descEl) {
                                            descEl.textContent = 'Você possui ' + count + (count === 1 ? ' fatura em aberto' : ' faturas em aberto') + dueTxt + '. A confirmação do pagamento é obrigatória para liberar e manter a execução do seu projeto.';
                                        }
                                        if (ctaEl) {
                                            if (count > 1) {
                                                ctaEl.setAttribute('href', '/portal/financeiro?pendentes=1');
                                                ctaEl.textContent = 'Ver Faturas Pendentes (' + count + ') →';
                                            } else {
                                                ctaEl.setAttribute('href', pb.next_invoice_id ? '/portal/financeiro?pagar=' + encodeURIComponent(pb.next_invoice_id) : '/portal/financeiro');
                                                ctaEl.textContent = 'Realizar Pagamento →';
                                            }
                                        }
                                        banner.classList.remove('hidden');
                                        banner.style.display = '';
                                    } else {
                                        banner.classList.add('hidden');
                                        banner.style.display = 'none';
                                    }
                                }
                            }

                            async function fetchPortalNotifs() {
                                if (document.hidden) {
                                    schedulePoll(20000);
                                    return;
                                }
                                try {
                                    var resp = await fetch('/portal/notificacoes/resumo', { headers: { 'Accept': 'application/json' }, credentials: 'same-origin' });
                                    if (resp.ok) {
                                        var data = await resp.json();
                                        if (data && data.ok) {
                                            renderPortalNotifs(data.notifications || []);
                                            renderPendingBilling(data.pending_billing || null);
                                        }
                                    }
                                } catch (e) {
                                } finally {
                                    schedulePoll(15000);
                                }
                            }

                            fetchPortalNotifs();
                        })();

                        // Abre o Modal Executivo de Próximo Passo Pós-Aprovação (?fatura_gerada=<id>&valor=<amt>)
                        (function initPostApprovalPaymentPrompt() {
                            try {
                                var url = new URL(window.location.href);
                                var invId = url.searchParams.get('fatura_gerada');
                                if (!invId) return;
                                var rawVal = parseFloat(url.searchParams.get('valor') || '0');
                                url.searchParams.delete('fatura_gerada');
                                url.searchParams.delete('valor');
                                window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);

                                var modal = document.getElementById('gt-portal-approved-modal');
                                var amtBox = document.getElementById('gt-approved-amount-box');
                                var amtEl = document.getElementById('gt-approved-amount-val');
                                var ctaEl = document.getElementById('gt-approved-pay-cta');
                                if (!modal) return;

                                if (amtEl && rawVal > 0) {
                                    amtEl.textContent = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(rawVal);
                                } else if (amtBox) {
                                    amtBox.style.display = 'none';
                                }
                                if (ctaEl) {
                                    ctaEl.setAttribute('href', '/portal/financeiro?pagar=' + encodeURIComponent(invId));
                                }
                                modal.style.display = 'flex';
                            } catch (e) {}
                        })();

                        // Tooltip corporativo instantâneo na sidebar recolhida (substitui title nativo)
                        (function initSidebarTooltips() {
                            var sidebar = document.getElementById('gt-portal-sidebar');
                            if (!sidebar) return;
                            var tip = document.createElement('div');
                            tip.className = 'gt-sb-tooltip';
                            tip.setAttribute('role', 'tooltip');
                            document.body.appendChild(tip);

                            sidebar.querySelectorAll('[title]').forEach(function (el) {
                                var t = el.getAttribute('title');
                                if (t && !el.getAttribute('data-tip')) {
                                    el.setAttribute('data-tip', t);
                                }
                                el.removeAttribute('title');
                            });

                            var activeTarget = null;
                            function hideTip() {
                                activeTarget = null;
                                tip.classList.remove('is-visible', 'is-danger');
                            }
                            sidebar.addEventListener('mouseover', function (ev) {
                                if (document.documentElement.getAttribute('data-sidebar-collapsed') !== '1') return;
                                var el = ev.target && ev.target.closest ? ev.target.closest('[data-tip]') : null;
                                if (!el || !sidebar.contains(el)) return;
                                var text = el.getAttribute('data-tip');
                                if (!text) return;
                                activeTarget = el;
                                var rect = el.getBoundingClientRect();
                                tip.textContent = text;
                                tip.classList.toggle('is-danger', el.getAttribute('data-tip-danger') === '1');
                                tip.style.left = (rect.right + 12) + 'px';
                                tip.style.top = (rect.top + rect.height / 2) + 'px';
                                tip.classList.add('is-visible');
                            });
                            sidebar.addEventListener('mouseout', function (ev) {
                                if (!activeTarget) return;
                                var related = ev.relatedTarget;
                                if (!related || !activeTarget.contains(related)) hideTip();
                            });
                            sidebar.addEventListener('click', hideTip);
                            window.addEventListener('scroll', hideTip, true);
                        })();

                        // Popula data-label automático nas células de tabelas responsivas (mobile <= 768px)
                        (function initPortalMobileTableLabels() {
                            document.querySelectorAll('.gt-table-wrap table').forEach(function (tbl) {
                                var headers = Array.from(tbl.querySelectorAll('thead th')).map(function (th) {
                                    return (th.textContent || '').trim();
                                });
                                if (!headers.length) return;
                                tbl.querySelectorAll('tbody tr').forEach(function (tr) {
                                    Array.from(tr.children).forEach(function (td, idx) {
                                        if (td.tagName === 'TD' && !td.hasAttribute('data-label') && headers[idx]) {
                                            td.setAttribute('data-label', headers[idx]);
                                        }
                                    });
                                });
                            });
                        })();
                    })();
                ` }} />

                {/* Modal Global Corporativo de Confirmação (idêntico ao Admin) */}
                <div id="gt-confirm-modal" class="gt-confirm-overlay" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="gt-confirm-title">
                    <div class="gt-confirm-dialog">
                        <div class="gt-confirm-header">
                            <div class="gt-confirm-icon" aria-hidden="true">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M3 6h18" />
                                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                                    <line x1="10" x2="10" y1="11" y2="17" />
                                    <line x1="14" x2="14" y1="11" y2="17" />
                                </svg>
                            </div>
                            <div class="min-w-0 flex-1">
                                <h3 id="gt-confirm-title" class="gt-confirm-title">Confirmar Ação</h3>
                                <p id="gt-confirm-message" class="gt-confirm-message">Deseja realmente continuar com esta ação?</p>
                                <p id="gt-confirm-subnote" class="gt-confirm-subnote">Esta ação é permanente e não poderá ser desfeita.</p>
                            </div>
                        </div>
                        <div class="gt-confirm-actions">
                            <button type="button" id="gt-confirm-cancel" class="gt-btn-outline gt-btn-sm">
                                Cancelar
                            </button>
                            <button type="button" id="gt-confirm-ok" class="gt-btn-danger-solid">
                                Confirmar
                            </button>
                        </div>
                    </div>
                </div>
            </body>
        </html>
    );
};
