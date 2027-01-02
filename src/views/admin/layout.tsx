import type { FC, PropsWithChildren } from 'hono/jsx';
import { hasPermission } from '../../lib/rbac';
import { resolveToastMeta } from '../../lib/toast';
import { GT_ADMIN_CSS_VERSION, GT_TAILWIND_CSS_VERSION, GT_FAVICON_VERSION, GT_DATEPICKER_JS_VERSION } from '../../lib/assets';
import type { UserRole } from '../../types/env';

interface AdminLayoutProps {
    title?: string;
    activeNav?: string;
    currentUser: {
        id: number;
        name: string;
        email: string;
        role: string;
    };
    successMessage?: string | null;
    errorMessage?: string | null;
}

export const AdminLayout: FC<PropsWithChildren<AdminLayoutProps>> = ({
    title = 'Painel Administrativo • GundjaTech',
    activeNav = 'dashboard',
    currentUser,
    successMessage,
    errorMessage,
    children
}) => {
    const initials = (currentUser.name || 'GT').slice(0, 2).toUpperCase();
    const headerTitle = title.split('•')[0].trim() || 'Dashboard';
    const role = (currentUser.role || 'client') as UserRole;
    const effectivePermissions = (currentUser as any)?.effectivePermissions as string[] | undefined;
    const can = (permission: string) => hasPermission(role, permission, effectivePermissions);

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
                        function syncAdminThemeBtn(theme) {
                            var btn = document.getElementById('gt-admin-theme-toggle');
                            if (!btn) return;
                            var nextLabel = theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro';
                            btn.setAttribute('title', nextLabel);
                            btn.setAttribute('aria-label', nextLabel);
                            btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
                        }
                        function applyAdminTheme(val) {
                            var theme = val === 'dark' ? 'dark' : 'light';
                            document.documentElement.setAttribute('data-admin-theme', theme);
                            document.documentElement.classList.toggle('dark', theme === 'dark');
                            if (document.body) {
                                document.body.classList.toggle('is-light-mode', theme === 'light');
                                document.body.classList.toggle('is-dark-mode', theme === 'dark');
                            }
                            syncAdminThemeBtn(theme);
                            return theme;
                        }
                        window.GT_SetAdminTheme = function (val) {
                            var theme = applyAdminTheme(val);
                            try { localStorage.setItem('gt_admin_theme', theme); } catch (e) {}
                            return theme;
                        };
                        window.GT_ToggleAdminTheme = function () {
                            var current = document.documentElement.getAttribute('data-admin-theme') === 'dark' ? 'dark' : 'light';
                            return window.GT_SetAdminTheme(current === 'dark' ? 'light' : 'dark');
                        };
                        var saved = 'light';
                        try { saved = localStorage.getItem('gt_admin_theme') || 'light'; } catch (e) {}
                        applyAdminTheme(saved);

                        function applySidebarCollapsed(collapsed, animate) {
                            var isCol = !!collapsed;
                            if (animate) {
                                document.documentElement.classList.add('gt-sidebar-animating');
                                clearTimeout(window.__gtSidebarAnimTimer);
                                window.__gtSidebarAnimTimer = setTimeout(function () {
                                    document.documentElement.classList.remove('gt-sidebar-animating');
                                }, 280);
                            }
                            document.documentElement.setAttribute('data-sidebar-collapsed', isCol ? '1' : '0');
                            var aside = document.getElementById('gt-admin-sidebar');
                            var btn = document.getElementById('gt-sidebar-collapse-btn');
                            if (aside) aside.classList.toggle('is-collapsed', isCol);
                            if (document.body) document.body.classList.toggle('gt-sidebar-is-collapsed', isCol);
                            if (btn) {
                                var lbl = isCol ? 'Expandir menu' : 'Recolher menu';
                                btn.setAttribute('data-tip', lbl);
                                btn.setAttribute('aria-label', lbl);
                                btn.removeAttribute('title');
                            }
                        }
                        var initCollapsed = false;
                        try { initCollapsed = localStorage.getItem('gt_admin_sidebar_collapsed') === '1'; } catch (e) {}
                        document.documentElement.setAttribute('data-sidebar-collapsed', initCollapsed ? '1' : '0');

                        window.GT_ToggleAdminSidebar = function () {
                            var next = document.documentElement.getAttribute('data-sidebar-collapsed') !== '1';
                            applySidebarCollapsed(next, true);
                            try { localStorage.setItem('gt_admin_sidebar_collapsed', next ? '1' : '0'); } catch (e) {}
                        };
                        document.addEventListener('DOMContentLoaded', function () {
                            applyAdminTheme(document.documentElement.getAttribute('data-admin-theme') || saved);
                            applySidebarCollapsed(initCollapsed, false);
                        });
                    })();
                ` }} />
                <style dangerouslySetInnerHTML={{
                    __html: `
                    :root {
                        --gt-gold: #F2C230;
                        --gt-dark: #063B5C;
                        --gt-darker: #032135;
                        --gt-blue: #16749A;
                        --gt-ice: #E7F0F5;
                        --gt-white: #FFFFFF;
                        --gt-border: rgba(22, 116, 154, 0.35);
                        --gt-card-bg: #052c46;
                    }
                    .gt-card {
                        background: var(--gtb-card, #111623);
                        border: 1px solid var(--gtb-border, rgba(255,255,255,0.08));
                        border-radius: 16px;
                        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
                    }
                    html[data-admin-theme="light"] .gt-card {
                        background: #FFFFFF !important;
                        border-color: #D4E3ED !important;
                        color: #063B5C !important;
                    }
                    .gt-btn-primary {
                        background: var(--gt-gold);
                        color: #063B5C !important;
                        font-weight: 800;
                        padding: 10px 18px;
                        border-radius: 10px;
                        text-decoration: none;
                        display: inline-flex;
                        align-items: center;
                        gap: 8px;
                        border: none;
                        cursor: pointer;
                        font-size: 13px;
                        transition: background 0.15s ease;
                    }
                    .gt-btn-primary:hover { background: #E0B020; }
                    .gt-btn-outline {
                        background: transparent;
                        color: #E7F0F5;
                        font-weight: 700;
                        padding: 8px 16px;
                        border-radius: 10px;
                        text-decoration: none;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        gap: 7px;
                        white-space: nowrap;
                        line-height: 1;
                        border: 1px solid var(--gt-border);
                        cursor: pointer;
                        font-size: 13px;
                        transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
                    }
                    .gt-btn-outline:hover {
                        background: rgba(22, 116, 154, 0.2);
                        color: #FFFFFF;
                    }
                    .gt-alert-success {
                        background: rgba(16, 185, 129, 0.15);
                        border: 1px solid rgba(16, 185, 129, 0.4);
                        color: #6EE7B7;
                        padding: 12px 16px;
                        border-radius: 12px;
                        margin-bottom: 20px;
                        font-size: 13px;
                        font-weight: 600;
                    }
                    .gt-alert-error {
                        background: rgba(239, 68, 68, 0.15);
                        border: 1px solid rgba(239, 68, 68, 0.4);
                        color: #FCA5A5;
                        padding: 12px 16px;
                        border-radius: 12px;
                        margin-bottom: 20px;
                        font-size: 13px;
                        font-weight: 600;
                    }
                    .gt-badge {
                        display: inline-block;
                        padding: 4px 10px;
                        border-radius: 6px;
                        font-size: 11px;
                        font-weight: 700;
                        text-transform: uppercase;
                    }
                    .gt-badge-success { background: rgba(16, 185, 129, 0.2); color: #34D399; }
                    .gt-badge-warning { background: rgba(245, 158, 11, 0.2); color: #FBBF24; }
                    .gt-badge-info { background: rgba(59, 130, 246, 0.2); color: #60A5FA; }
                    .gt-badge-danger { background: rgba(239, 68, 68, 0.2); color: #F87171; }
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
                    id="gt-admin-backdrop"
                    onclick="document.getElementById('gt-admin-sidebar').classList.add('-translate-x-full');this.classList.add('hidden')"
                    class="hidden fixed inset-0 z-40 bg-black/75 backdrop-blur-xs lg:hidden"
                ></div>

                {/* Left Sidebar */}
                <aside
                    id="gt-admin-sidebar"
                    class="gtb-sidebar fixed inset-y-0 left-0 z-50 lg:static lg:inset-0 shrink-0 -translate-x-full lg:translate-x-0 transition-transform duration-200"
                >
                    <div class="flex flex-col min-h-0 flex-1 overflow-x-hidden">
                        {/* Brand Header */}
                        <div class="gtb-sidebar-brand-row h-[72px] flex items-center justify-between px-4 shrink-0">
                            <a href="/admin/dashboard" class="flex items-center gap-2.5 no-underline">
                                <span class="gtb-brand-badge">
                                    <img src="/img/favicon.svg?v=gt-icon4" alt="GundjaTech" class="w-5 h-5 object-contain" />
                                </span>
                                <span class="gt-font-display gtb-brand-word text-sm font-bold tracking-tight text-white">
                                    Gundja<span class="gtb-brand-tech text-[#F2C230] font-normal">Tech</span>
                                </span>
                            </a>
                            <button
                                type="button"
                                aria-label="Fechar menu"
                                onclick="document.getElementById('gt-admin-sidebar').classList.add('-translate-x-full');document.getElementById('gt-admin-backdrop').classList.add('hidden')"
                                class="text-gray-400 hover:text-white lg:hidden p-1"
                            >
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>

                        <div class="gtb-section-head">
                            <span>Comercial &amp; Operação</span>
                        </div>

                        <nav class="px-3 space-y-0.5 overflow-y-auto flex-1">
                            <a href="/admin/dashboard" class={`gtb-nav-item ${activeNav === 'dashboard' ? 'is-active' : ''}`} title="Visão Geral">
                                <div class="flex items-center gap-3">
                                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                                    <span>Visão Geral</span>
                                </div>
                            </a>

                            {can('requests.view') && (
                                <a href="/admin/solicitacoes" class={`gtb-nav-item ${activeNav === 'requests' ? 'is-active' : ''}`} title="Solicitações">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                        <span>Solicitações</span>
                                    </div>
                                    <span id="gt-sidebar-requests-badge" class="gtb-count-circle hidden">0</span>
                                </a>
                            )}

                            {can('quotations.view') && (
                                <a href="/admin/orcamentos" class={`gtb-nav-item ${activeNav === 'quotations' ? 'is-active' : ''}`} title="Orçamentos">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" /></svg>
                                        <span>Orçamentos</span>
                                    </div>
                                </a>
                            )}

                            {can('projects.view') && (
                                <a href="/admin/projetos" class={`gtb-nav-item ${activeNav === 'projects' ? 'is-active' : ''}`} title="Projetos">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                                        <span>Projetos</span>
                                    </div>
                                </a>
                            )}

                            {can('clients.view') && (
                                <a href="/admin/clientes" class={`gtb-nav-item ${activeNav === 'clients' ? 'is-active' : ''}`} title="Clientes">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                        <span>Clientes</span>
                                    </div>
                                </a>
                            )}

                            {(can('finance.view') || can('services.view') || can('domains.view') || can('campaigns.view')) && (
                                <div class="gtb-section-head gtb-section-head-divided">
                                    <span>Financeiro &amp; Serviços</span>
                                </div>
                            )}

                            {can('finance.view') && (
                                <a href="/admin/financeiro" class={`gtb-nav-item ${activeNav === 'finance' ? 'is-active' : ''}`} title="Financeiro">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                                        <span>Financeiro</span>
                                    </div>
                                </a>
                            )}

                            {can('services.view') && (
                                <a href="/admin/servicos" class={`gtb-nav-item ${activeNav === 'services' ? 'is-active' : ''}`} title="Catálogo de Serviços">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" /></svg>
                                        <span>Catálogo de Serviços</span>
                                    </div>
                                </a>
                            )}

                            {can('domains.view') && (
                                <a href="/admin/dominios" class={`gtb-nav-item ${activeNav === 'domains' ? 'is-active' : ''}`} title="Domínios & DNS">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>
                                        <span>Domínios &amp; DNS</span>
                                    </div>
                                </a>
                            )}

                            {can('campaigns.view') && (
                                <a href="/admin/campanhas" class={`gtb-nav-item ${activeNav === 'campaigns' ? 'is-active' : ''}`} title="Campanhas & Tráfego">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                                        <span>Campanhas &amp; Tráfego</span>
                                    </div>
                                </a>
                            )}

                            {(can('chat.view') || can('chat.manage')) && (
                                <div class="gtb-section-head gtb-section-head-divided">
                                    <span>Atendimento &amp; IA</span>
                                </div>
                            )}

                            {can('chat.view') && (
                                <a href="/admin/atendimento" class={`gtb-nav-item ${activeNav === 'chat' ? 'is-active' : ''}`} title="Chat ao Vivo">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                                        <span>Chat ao Vivo</span>
                                    </div>
                                    <span id="gt-sidebar-chats-badge" class="gtb-count-circle hidden">0</span>
                                </a>
                            )}

                            {can('chat.manage') && (
                                <a href="/admin/crm-autonomo" class={`gtb-nav-item ${activeNav === 'crm' ? 'is-active' : ''}`} title="Agente IA (CRM)">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                                        <span>Agente IA (CRM)</span>
                                    </div>
                                </a>
                            )}

                            {(can('users.manage') || can('settings.manage')) && (
                                <div class="gtb-section-head gtb-section-head-divided">
                                    <span>Administração</span>
                                </div>
                            )}

                            {can('users.manage') && (
                                <a href="/admin/usuarios" class={`gtb-nav-item ${activeNav === 'users' ? 'is-active' : ''}`} title="Equipe & Usuários">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                                        <span>Equipe &amp; Usuários</span>
                                    </div>
                                </a>
                            )}

                            {can('users.manage') && (
                                <a href="/admin/permissoes" class={`gtb-nav-item ${activeNav === 'permissions' ? 'is-active' : ''}`} title="Acessos & Permissões">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                        <span>Acessos &amp; Permissões</span>
                                    </div>
                                </a>
                            )}

                            {can('settings.manage') && (
                                <a href="/admin/configuracoes" class={`gtb-nav-item ${activeNav === 'settings' ? 'is-active' : ''}`} title="Configurações">
                                    <div class="flex items-center gap-3">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
                                        <span>Configurações</span>
                                    </div>
                                </a>
                            )}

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

                    <div class="gtb-sidebar-footer-collapse">
                        <button
                            type="button"
                            id="gt-sidebar-collapse-btn"
                            onclick="window.GT_ToggleAdminSidebar && window.GT_ToggleAdminSidebar()"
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

                    <div class="gtb-promo-card">
                        <div class="text-[10.5px] font-bold tracking-wider uppercase text-white/90 leading-snug">
                            GESTÃO OPERACIONAL<br />
                            <strong class="text-[#F2C230]">GUNDJATECH PRO ✦</strong>
                        </div>
                    </div>
                </aside>

                {/* Main Workspace Area */}
                <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
                    <header class="gtb-topbar relative z-[80]" style="position: relative; z-index: 80;">
                        <div class="gtb-topbar-left flex items-center gap-2 sm:gap-3 min-w-0 shrink-0 md:shrink">
                            <button
                                type="button"
                                onclick="document.getElementById('gt-admin-sidebar').classList.toggle('-translate-x-full');document.getElementById('gt-admin-backdrop').classList.toggle('hidden')"
                                class="gtb-mobile-toggle gt-mobile-toggle gtb-icon-btn rounded-xl shrink-0"
                                aria-label="Abrir menu"
                            >
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
                            </button>
                            <h1 class="gt-font-display gtb-topbar-title hidden md:block text-lg sm:text-xl font-bold tracking-tight truncate">
                                {headerTitle}
                            </h1>
                        </div>

                        <div class="gtb-topbar-right flex items-center justify-end gap-1.5 sm:gap-3 flex-1 md:flex-initial min-w-0">
                            {/* Search Box with ⌘ F Pill */}
                            <form action="/admin/solicitacoes" method="get" class="gtb-search-box flex-1 md:flex-initial min-w-0">
                                <svg class="w-4 h-4 text-[#8C95AA] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                <input type="text" name="search" placeholder="Pesquisar demandas, clientes..." aria-label="Pesquisar" />
                                <span class="gtb-kbd-pill hidden lg:inline-flex">⌘ F</span>
                            </form>

                            {/* Single Theme / Mode Toggle Button */}
                            <button
                                type="button"
                                id="gt-admin-theme-toggle"
                                onclick="window.GT_ToggleAdminTheme && window.GT_ToggleAdminTheme()"
                                class="gtb-icon-btn gtb-theme-toggle cursor-pointer"
                                title="Alternar entre modo claro e modo escuro"
                                aria-label="Alternar entre modo claro e modo escuro"
                                aria-pressed="false"
                            >
                                <svg class="gtb-theme-icon-sun w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                                <svg class="gtb-theme-icon-moon w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" /></svg>
                            </button>

                            {/* Quick Sound Alert Toggle (Web Audio API Chime) */}
                            <button
                                type="button"
                                id="gt-topbar-sound-btn"
                                class="gtb-icon-btn text-[#F2C230] cursor-pointer"
                                title="Alertas sonoros: Ativo (clique para testar/alternar)"
                                aria-label="Alternar alertas sonoros"
                            >
                                <svg id="gt-topbar-sound-icon" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                            </button>

                            {/* Notification Bell with Interactive Dropdown Panel */}
                            <div class="relative">
                                <button
                                    type="button"
                                    id="gt-topbar-bell-link"
                                    onclick="document.getElementById('gt-notif-dropdown').classList.toggle('hidden');document.getElementById('gt-profile-menu').classList.add('hidden')"
                                    class="gtb-icon-btn relative cursor-pointer"
                                    title="Central de Notificações"
                                    aria-label="Abrir notificações"
                                >
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                                    <span id="gt-topbar-bell-dot" class="hidden absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]"></span>
                                </button>

                                <div
                                    id="gt-notif-dropdown"
                                    style="z-index: 120; width: min(24rem, calc(100vw - 2rem));"
                                    class="hidden gtb-dropdown gtb-notif-panel absolute right-0 mt-2.5 rounded-2xl shadow-2xl z-[120] overflow-hidden"
                                >
                                    <div class="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                                        <div class="flex items-center gap-2">
                                            <span class="w-2 h-2 rounded-full bg-[#F2C230]"></span>
                                            <span class="gt-font-display text-xs font-extrabold text-white whitespace-nowrap">Central de Notificações</span>
                                        </div>
                                        <button type="button" id="gt-notif-clear-all" class="hidden text-[10.5px] font-bold text-[#8C95AA] hover:text-[#F2C230] transition cursor-pointer">
                                            Limpar tudo
                                        </button>
                                    </div>
                                    <div id="gt-notif-list" class="max-h-80 overflow-y-auto divide-y divide-white/5">
                                        <div class="gtb-notif-empty px-6 py-8 flex flex-col items-center text-center">
                                            <span class="gtb-notif-empty-icon">
                                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M5 13l4 4L19 7" /></svg>
                                            </span>
                                            <div class="mt-3 text-[13px] font-extrabold text-white">Carregando notificações...</div>
                                        </div>
                                    </div>
                                    <div class="px-4 py-2.5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-2 text-[11px] font-bold">
                                        {can('requests.view') && (
                                            <a href="/admin/solicitacoes" class="text-[#F2C230] hover:underline no-underline whitespace-nowrap">Ver Solicitações →</a>
                                        )}
                                        {can('chat.view') && (
                                            <a href="/admin/atendimento" class="text-[#D5DCEB] hover:text-[#F2C230] hover:underline no-underline ml-auto whitespace-nowrap">Abrir Chat ao Vivo →</a>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <span class="h-6 w-px bg-white/10 hidden sm:inline-block"></span>

                            {/* User Avatar & Profile Dropdown */}
                            <div class="relative">
                                <button
                                    type="button"
                                    onclick="document.getElementById('gt-profile-menu').classList.toggle('hidden');document.getElementById('gt-notif-dropdown').classList.add('hidden')"
                                    class="flex items-center gap-3 cursor-pointer text-right"
                                >
                                    <div class="hidden sm:block leading-tight">
                                        <div class="text-xs font-bold text-white">{currentUser.name}</div>
                                        <div class="text-[10.5px] text-[#8C95AA]">{currentUser.email}</div>
                                    </div>
                                    <div class="w-9 h-9 rounded-full bg-gradient-to-br from-[#F2C230] to-[#16749A] p-0.5 shadow-md shrink-0">
                                        <div class="gtb-avatar-inner w-full h-full rounded-full flex items-center justify-center text-xs font-extrabold">
                                            {initials}
                                        </div>
                                    </div>
                                </button>

                                <div id="gt-profile-menu" class="hidden gtb-dropdown absolute right-0 mt-2 w-56 rounded-2xl shadow-2xl py-2 z-[120] text-xs font-semibold">
                                    <a href="/minha-conta" class="block px-4 py-2 no-underline">Minha Conta</a>
                                    <a href="/" target="_blank" class="block px-4 py-2 no-underline">Ver Site Público ↗</a>
                                    <a href="/portal" target="_blank" class="block px-4 py-2 no-underline">Portal do Cliente ↗</a>
                                    <form action="/auth/logout" method="post" class="border-t border-white/10 mt-1 pt-1">
                                        <button type="submit" class="w-full text-left px-4 py-2 text-red-400 hover:bg-red-500/10 font-bold cursor-pointer">Sair do Painel</button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </header>

                    {/* Flash Toast Notifications (Auto-dismiss 5s / 6.5s) */}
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

                    {/* Live Real-Time Toast Notification Stack (Sound + Visual Alert) */}
                    <div id="gt-live-toast-stack" class="fixed bottom-5 right-5 z-[100] w-80 max-w-[calc(100vw-2rem)] space-y-2.5 pointer-events-none"></div>

                    <main class="gt-admin-main flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 space-y-5">
                        {children}
                    </main>
                </div>

                {/* Sound Alert Engine (Web Audio API Chime) & Real-Time Notification Center */}
                <script dangerouslySetInnerHTML={{
                    __html: `
                (function () {
                    var audioCtx = null;
                    var audioUnlocked = false;
                    var STORAGE_KEY = 'gt_admin_dismissed_notifs_v1';

                    function ensureAudioUnlocked() {
                        try {
                            var Ctx = window.AudioContext || window.webkitAudioContext;
                            if (!Ctx) return null;
                            if (!audioCtx) audioCtx = new Ctx();
                            if (audioCtx.state === 'suspended') {
                                audioCtx.resume().catch(function () {});
                            }
                            if (!audioUnlocked && audioCtx.state === 'running') {
                                var silentBuf = audioCtx.createBuffer(1, 1, 22050);
                                var silentSrc = audioCtx.createBufferSource();
                                silentSrc.buffer = silentBuf;
                                silentSrc.connect(audioCtx.destination);
                                silentSrc.start(0);
                                audioUnlocked = true;
                            }
                            return audioCtx;
                        } catch (e) { return null; }
                    }

                    function onUserGestureUnlock() {
                        var ctx = ensureAudioUnlocked();
                        if (ctx && ctx.state === 'running') {
                            ['click', 'pointerdown', 'touchstart', 'keydown'].forEach(function (evName) {
                                window.removeEventListener(evName, onUserGestureUnlock, true);
                            });
                        }
                    }

                    ['click', 'pointerdown', 'touchstart', 'keydown'].forEach(function (evName) {
                        window.addEventListener(evName, onUserGestureUnlock, { capture: true, passive: true });
                    });

                    function isSoundEnabled() {
                        try { return localStorage.getItem('gt_admin_sound') !== 'off'; } catch (e) { return true; }
                    }

                    function setSoundEnabled(val) {
                        try { localStorage.setItem('gt_admin_sound', val ? 'on' : 'off'); } catch (e) {}
                        syncTopbarSoundBtn();
                    }

                    function syncTopbarSoundBtn() {
                        var btn = document.getElementById('gt-topbar-sound-btn');
                        if (!btn) return;
                        var on = isSoundEnabled();
                        btn.style.opacity = on ? '1' : '0.45';
                        btn.title = on ? 'Alertas sonoros: Ativo (clique para silenciar)' : 'Alertas sonoros: Mudo (clique para ativar e testar)';
                    }

                    function playChime() {
                        if (!isSoundEnabled()) return;
                        try {
                            var ctx = ensureAudioUnlocked();
                            if (!ctx) return;
                            var runTones = function () {
                                var now = ctx.currentTime + 0.01;
                                [880, 1174.66, 1318.51].forEach(function (freq, idx) {
                                    var osc = ctx.createOscillator();
                                    var gain = ctx.createGain();
                                    osc.type = 'sine';
                                    osc.frequency.setValueAtTime(freq, now + idx * 0.09);
                                    gain.gain.setValueAtTime(0.001, now + idx * 0.09);
                                    gain.gain.exponentialRampToValueAtTime(0.32, now + idx * 0.09 + 0.018);
                                    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.32);
                                    osc.connect(gain);
                                    gain.connect(ctx.destination);
                                    osc.start(now + idx * 0.09);
                                    osc.stop(now + idx * 0.09 + 0.34);
                                });
                            };
                            if (ctx.state === 'suspended') {
                                ctx.resume().then(runTones).catch(function () {});
                            } else {
                                runTones();
                            }
                        } catch (e) {}
                    }

                    function showToast(title, body, href) {
                        var stack = document.getElementById('gt-live-toast-stack');
                        if (!stack) return;
                        var card = document.createElement('a');
                        card.href = href || '/admin/atendimento';
                        card.className = 'gtb-toast-card pointer-events-auto block rounded-2xl p-3.5 shadow-2xl no-underline transition relative overflow-hidden';
                        card.innerHTML = '<div class="flex items-start justify-between gap-2"><div class="flex items-center gap-2 min-w-0"><span class="w-2 h-2 rounded-full bg-[#34D399] shrink-0"></span><span class="gtb-toast-title text-xs font-extrabold truncate"></span></div><button type="button" class="gt-flash-toast__close" style="width:22px;height:22px;margin:-3px -4px 0 0;" aria-label="Fechar"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M6 18L18 6M6 6l12 12"/></svg></button></div><p class="gtb-toast-body text-[11px] mt-1 leading-snug"></p>';
                        card.querySelector('.gtb-toast-title').textContent = title;
                        card.querySelector('.gtb-toast-body').textContent = body;
                        var remaining = 8000;
                        var startedAt = Date.now();
                        var timer = null;
                        function dismissCard() {
                            card.style.opacity = '0';
                            card.style.transform = 'translate3d(16px,0,0)';
                            setTimeout(function () { card.remove(); }, 250);
                        }
                        function startCard() {
                            startedAt = Date.now();
                            timer = setTimeout(dismissCard, Math.max(400, remaining));
                        }
                        var closeBtn = card.querySelector('.gt-flash-toast__close');
                        if (closeBtn) {
                            closeBtn.addEventListener('click', function (ev) {
                                ev.preventDefault();
                                ev.stopPropagation();
                                if (timer) clearTimeout(timer);
                                dismissCard();
                            });
                        }
                        card.addEventListener('mouseenter', function () {
                            if (timer) {
                                clearTimeout(timer);
                                timer = null;
                                remaining -= (Date.now() - startedAt);
                            }
                        });
                        card.addEventListener('mouseleave', function () {
                            if (!timer && remaining > 0) startCard();
                        });
                        stack.appendChild(card);
                        startCard();
                    }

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

                    var topSoundBtn = document.getElementById('gt-topbar-sound-btn');
                    if (topSoundBtn) {
                        syncTopbarSoundBtn();
                        topSoundBtn.addEventListener('click', function () {
                            var next = !isSoundEnabled();
                            setSoundEnabled(next);
                            if (next) {
                                playChime();
                                showToast('Alertas sonoros ativados!', 'Você ouvirá um aviso sempre que chegar uma nova solicitação ou mensagem.', '/admin/atendimento');
                            }
                        });
                    }

                    function getDismissed() {
                        try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { return {}; }
                    }
                    function saveDismissed(map) {
                        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch (e) {}
                    }

                    var clearAllBtn = document.getElementById('gt-notif-clear-all');
                    if (clearAllBtn) {
                        clearAllBtn.addEventListener('click', function (ev) {
                            ev.preventDefault();
                            var list = document.getElementById('gt-notif-list');
                            var map = getDismissed();
                            if (list) {
                                list.querySelectorAll('.gtb-notif-item').forEach(function (row) {
                                    map[row.dataset.notifKey || ''] = true;
                                });
                            }
                            saveDismissed(map);
                            renderNotifications([]);
                        });
                    }

                    function renderNotifications(items) {
                        var list = document.getElementById('gt-notif-list');
                        var bellDot = document.getElementById('gt-topbar-bell-dot');
                        if (!list) return;
                        var dismissed = getDismissed();
                        var visible = (items || []).filter(function (it) { return !dismissed[it.key]; });
                        if (bellDot) bellDot.classList.toggle('hidden', visible.length === 0);
                        if (clearAllBtn) clearAllBtn.classList.toggle('hidden', visible.length === 0);

                        list.innerHTML = '';
                        if (visible.length === 0) {
                            list.innerHTML = '<div class="gtb-notif-empty px-6 py-8 flex flex-col items-center text-center"><span class="gtb-notif-empty-icon"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M5 13l4 4L19 7"/></svg></span><div class="mt-3 text-[13px] font-extrabold text-white">Tudo em dia por aqui!</div><p class="mt-1 text-[11.5px] leading-relaxed text-[#8C95AA] max-w-[16rem]">Nenhuma solicitação ou conversa pendente no momento.</p></div>';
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

                    function readSeen(k) {
                        try { var v = sessionStorage.getItem(k); return v !== null ? parseInt(v, 10) : null; } catch (e) { return null; }
                    }
                    function writeSeen(k, v) {
                        try { sessionStorage.setItem(k, String(v)); } catch (e) {}
                    }

                    window.GT_AdminNotify = {
                        isSoundEnabled: isSoundEnabled,
                        setSoundEnabled: setSoundEnabled,
                        playChime: playChime,
                        showToast: showToast
                    };

                    var __gtGlobalPollTimer = null;
                    function scheduleGlobalPoll(ms) {
                        clearTimeout(__gtGlobalPollTimer);
                        __gtGlobalPollTimer = setTimeout(checkGlobalUpdates, ms);
                    }
                    document.addEventListener('visibilitychange', function () {
                        if (!document.hidden) scheduleGlobalPoll(250);
                    });

                    async function checkGlobalUpdates() {
                        if (document.hidden) {
                            scheduleGlobalPoll(15000);
                            return;
                        }
                        try {
                            var resp = await fetch('/admin/atendimento/resumo', { headers: { 'Accept': 'application/json' }, credentials: 'same-origin' });
                            if (!resp.ok) return;
                            var data = await resp.json();
                            if (!data || !data.ok) return;

                            var reqBadge = document.getElementById('gt-sidebar-requests-badge');
                            if (reqBadge && typeof data.pending_requests === 'number') {
                                reqBadge.textContent = String(data.pending_requests);
                                reqBadge.classList.toggle('hidden', data.pending_requests <= 0);
                            }
                            var chatBadge = document.getElementById('gt-sidebar-chats-badge');
                            if (chatBadge && typeof data.open_chats === 'number') {
                                chatBadge.textContent = String(data.open_chats);
                                chatBadge.classList.toggle('hidden', data.open_chats <= 0);
                            }
                            renderNotifications(data.notifications || []);

                            var prevConv = readSeen('gt_seen_conv_id');
                            var prevMsg = readSeen('gt_seen_msg_id');
                            var prevReq = readSeen('gt_seen_req_id');
                            var prevHandoff = readSeen('gt_seen_handoff_id');

                            if (prevConv === null || prevMsg === null || prevReq === null) {
                                writeSeen('gt_seen_conv_id', data.latest_conversation_id || 0);
                                writeSeen('gt_seen_msg_id', data.latest_client_message_id || 0);
                                writeSeen('gt_seen_req_id', data.latest_request_id || 0);
                                writeSeen('gt_seen_handoff_id', data.latest_handoff_id || 0);
                                return;
                            }
                            if (prevHandoff === null) prevHandoff = 0;

                            if ((data.latest_handoff_id || 0) > prevHandoff) {
                                writeSeen('gt_seen_handoff_id', data.latest_handoff_id);
                                writeSeen('gt_seen_conv_id', Math.max(prevConv, data.latest_conversation_id || 0));
                                writeSeen('gt_seen_msg_id', Math.max(prevMsg, data.latest_client_message_id || 0));
                                playChime();
                                showToast('Atendimento humano solicitado!', 'Um cliente pediu para falar com um atendente humano. Clique para assumir no Inbox.', '/admin/atendimento?status=handoff');
                            } else if ((data.latest_conversation_id || 0) > prevConv) {
                                writeSeen('gt_seen_conv_id', data.latest_conversation_id);
                                writeSeen('gt_seen_msg_id', Math.max(prevMsg, data.latest_client_message_id || 0));
                                writeSeen('gt_seen_req_id', Math.max(prevReq, data.latest_request_id || 0));
                                playChime();
                                showToast('Novo atendimento no chat!', 'Um visitante iniciou conversa no site (CRM Autônomo ativo). Clique para acompanhar.', '/admin/atendimento');
                            } else if ((data.latest_request_id || 0) > prevReq) {
                                writeSeen('gt_seen_req_id', data.latest_request_id);
                                playChime();
                                showToast('Nova solicitação recebida!', 'Um novo lead chegou pelo site. Clique para abrir a fila.', '/admin/solicitacoes');
                            } else if ((data.latest_client_message_id || 0) > prevMsg) {
                                writeSeen('gt_seen_msg_id', data.latest_client_message_id);
                                playChime();
                                showToast('Nova mensagem de visitante', 'Há novas mensagens no chat ao vivo. Clique para abrir.', '/admin/atendimento');
                            }
                        } catch (e) {
                        } finally {
                            scheduleGlobalPoll(6000);
                        }
                    }

                    // Auto-dismiss dos toasts de feedback (?success= / ?error=) + limpeza da URL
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

                    // Modal corporativo de confirmação (substitui todos os window.confirm nativos do navegador)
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

                        // Converte automaticamente onsubmit="return confirm('...')" e onclick="return confirm('...')"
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
                                btnOk.innerHTML = 'Confirmar Exclusão';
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

                    // Feedback visual imediato (spinner + "Processando...") em qualquer submit do painel
                    document.addEventListener('submit', function (ev) {
                        if (ev.defaultPrevented) return;
                        var form = ev.target;
                        if (!form || form.tagName !== 'FORM') return;
                        if (form.getAttribute('data-dirty-guard') === '1' && form.dataset.gtDirty !== '1') {
                            ev.preventDefault();
                            return;
                        }
                        var btn = ev.submitter || form.querySelector('button[type="submit"], button:not([type])');
                        if (!btn || btn.disabled || btn.classList.contains('gt-btn-loading')) return;
                        var label = btn.getAttribute('data-loading-text') || 'Processando...';
                        btn.classList.add('gt-btn-loading');
                        btn.setAttribute('aria-busy', 'true');
                        btn.innerHTML = '<span class="gt-btn-spinner" aria-hidden="true"></span><span>' + label + '</span>';
                    }, false);

                    // Dirty-Form Guard: só libera botões "Salvar Alteração" quando houver modificação real
                    (function initDirtyFormGuard() {
                        function serializeFormState(form) {
                            var parts = [];
                            var fields = form.querySelectorAll('input, select, textarea');
                            for (var i = 0; i < fields.length; i++) {
                                var el = fields[i];
                                if (!el.name || el.type === 'hidden' || el.type === 'submit' || el.type === 'button') continue;
                                if (el.type === 'checkbox' || el.type === 'radio') {
                                    parts.push(el.name + '=' + (el.checked ? '1' : '0'));
                                } else {
                                    parts.push(el.name + '=' + String(el.value || '').trim());
                                }
                            }
                            return parts.join('&');
                        }

                        function syncFormButtons(form) {
                            var initial = form.dataset.gtInitialState || '';
                            var current = serializeFormState(form);
                            var isDirty = current !== initial;
                            form.dataset.gtDirty = isDirty ? '1' : '0';
                            var submits = Array.prototype.slice.call(form.querySelectorAll('button[type="submit"]'));
                            if (form.id) {
                                document.querySelectorAll('button[type="submit"][form="' + form.id + '"]').forEach(function (extBtn) {
                                    if (submits.indexOf(extBtn) === -1) submits.push(extBtn);
                                });
                            }
                            for (var i = 0; i < submits.length; i++) {
                                var b = submits[i];
                                b.disabled = !isDirty;
                                if (!isDirty) {
                                    b.setAttribute('data-dirty-locked', '1');
                                    if (!b.dataset.gtOrigTitle) b.dataset.gtOrigTitle = b.getAttribute('title') || '';
                                    b.setAttribute('title', 'Faça alguma alteração para habilitar o salvamento');
                                } else {
                                    b.removeAttribute('data-dirty-locked');
                                    if (b.dataset.gtOrigTitle) b.setAttribute('title', b.dataset.gtOrigTitle);
                                    else b.removeAttribute('title');
                                }
                            }
                        }

                        function bindDirtyForm(form) {
                            if (!form || form.dataset.gtDirtyBound === '1') return;
                            form.dataset.gtDirtyBound = '1';
                            form.dataset.gtInitialState = serializeFormState(form);
                            syncFormButtons(form);
                            var onChange = function () { syncFormButtons(form); };
                            form.addEventListener('input', onChange);
                            form.addEventListener('change', onChange);
                        }

                        window.GT_ResetDirtyForm = function (formOrId) {
                            var form = typeof formOrId === 'string' ? document.getElementById(formOrId) : formOrId;
                            if (!form) return;
                            form.dataset.gtInitialState = serializeFormState(form);
                            syncFormButtons(form);
                        };

                        function scan() {
                            document.querySelectorAll('form[data-dirty-guard="1"]').forEach(bindDirtyForm);
                        }

                        if (document.readyState === 'loading') {
                            document.addEventListener('DOMContentLoaded', scan);
                        } else {
                            scan();
                        }
                    })();

                    // --------------------------------------------------------
                    // PROTEÇÃO SEM PERDA DE DADOS EM MODAIS (data-ajax-modal="1")
                    // Mantém o modal aberto e todos os campos preenchidos em caso de erro
                    // --------------------------------------------------------
                    (function initAjaxModalForms() {
                        function bindAjaxForm(form) {
                            if (!form || form.dataset.gtAjaxBound === '1') return;
                            form.dataset.gtAjaxBound = '1';
                            form.addEventListener('submit', function (ev) {
                                if (form.getAttribute('data-dirty-guard') === '1' && form.dataset.gtDirty !== '1') {
                                    ev.preventDefault();
                                    return;
                                }
                                ev.preventDefault();
                                var errBox = form.querySelector('.gt-ajax-form-err');
                                if (!errBox) {
                                    errBox = document.createElement('div');
                                    errBox.className = 'gt-ajax-form-err hidden rounded-xl px-3.5 py-2.5 border border-red-500/35 bg-red-500/10 text-xs font-bold text-red-500';
                                    errBox.setAttribute('role', 'alert');
                                    form.insertBefore(errBox, form.firstChild);
                                }
                                errBox.textContent = '';
                                errBox.classList.add('hidden');

                                var btn = ev.submitter || form.querySelector('button[type="submit"]');
                                var origHtml = btn ? btn.innerHTML : '';
                                var loadLbl = (btn && btn.getAttribute('data-loading-text')) || 'Salvando...';
                                if (btn) {
                                    btn.disabled = true;
                                    btn.innerHTML = '<span class="gt-btn-spinner" aria-hidden="true"></span><span>' + loadLbl + '</span>';
                                }

                                var payload = new URLSearchParams(new FormData(form));
                                fetch(form.action, {
                                    method: 'POST',
                                    headers: {
                                        'Accept': 'application/json',
                                        'X-Requested-With': 'XMLHttpRequest',
                                        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
                                    },
                                    body: payload.toString()
                                })
                                .then(function (resp) {
                                    return resp.json().catch(function () { return null; }).then(function (data) {
                                        return { ok: resp.ok, data: data };
                                    });
                                })
                                .then(function (res) {
                                    if (res.ok && res.data && res.data.ok) {
                                        window.location.href = res.data.redirect || window.location.pathname;
                                        return;
                                    }
                                    if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
                                    errBox.textContent = (res.data && (res.data.error || res.data.message)) || 'Verifique os dados informados e tente novamente.';
                                    errBox.classList.remove('hidden');
                                    if (res.data && res.data.field) {
                                        var bad = form.querySelector('[name="' + res.data.field + '"]');
                                        if (bad) { bad.focus(); if (bad.select) bad.select(); }
                                    }
                                })
                                .catch(function () {
                                    if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
                                    errBox.textContent = 'Erro de conexão ao salvar. Seus dados continuam preenchidos — tente novamente.';
                                    errBox.classList.remove('hidden');
                                });
                            });
                        }

                        function scanAjax() {
                            document.querySelectorAll('form[data-ajax-modal="1"]').forEach(bindAjaxForm);
                        }
                        if (document.readyState === 'loading') {
                            document.addEventListener('DOMContentLoaded', scanAjax);
                        } else {
                            scanAjax();
                        }
                    })();

                    // --------------------------------------------------------
                    // CUSTOM SELECT CORPORATIVO PARA MODAIS (GundjaTech UI)
                    // --------------------------------------------------------
                    (function initCustomModalSelects() {
                        function splitLabel(text) {
                            var s = String(text || '').trim();
                            var m = s.match(/^(.+?)\s*\(([^()]+)\)$/);
                            if (m && m[1].length >= 2) {
                                return { main: m[1].trim(), sub: m[2].trim() };
                            }
                            return { main: s, sub: '' };
                        }

                        function closeAll(except) {
                            document.querySelectorAll('.gt-csel.is-open').forEach(function (el) {
                                if (el !== except) {
                                    el.classList.remove('is-open');
                                    var trig = el.querySelector('.gt-csel-trigger');
                                    if (trig) trig.setAttribute('aria-expanded', 'false');
                                }
                            });
                            document.querySelectorAll('.gt-csel-menu.is-open').forEach(function (m) {
                                if (!except || m._gtOwner !== except) {
                                    m.classList.remove('is-open');
                                }
                            });
                        }

                        function syncSelectUI(select) {
                            if (!select || !select._gtCsel) return;
                            var ui = select._gtCsel;
                            var opt = select.options[select.selectedIndex];
                            var val = select.value;
                            var parsed = splitLabel(opt ? opt.textContent : '');
                            ui.label.textContent = parsed.main || 'Selecione...';
                            ui.label.classList.toggle('is-placeholder', !val);
                            ui.list.querySelectorAll('.gt-csel-opt').forEach(function (btn) {
                                btn.classList.toggle('is-selected', btn.getAttribute('data-value') === val);
                            });
                        }

                        function enhanceSelect(select) {
                            if (!select || select.dataset.gtCselBound === '1' || select.multiple) return;
                            select.dataset.gtCselBound = '1';

                            var wrap = document.createElement('div');
                            wrap.className = 'gt-csel';
                            select.parentNode.insertBefore(wrap, select);
                            wrap.appendChild(select);
                            select.classList.add('gt-csel-native');
                            select.setAttribute('tabindex', '-1');

                            var trigger = document.createElement('button');
                            trigger.type = 'button';
                            trigger.className = 'gt-csel-trigger';
                            trigger.setAttribute('aria-haspopup', 'listbox');
                            trigger.setAttribute('aria-expanded', 'false');

                            var label = document.createElement('span');
                            label.className = 'gt-csel-label';
                            var chevron = document.createElement('span');
                            chevron.className = 'gt-csel-chevron';
                            chevron.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
                            trigger.appendChild(label);
                            trigger.appendChild(chevron);

                            var menu = document.createElement('div');
                            menu.className = 'gt-csel-menu';
                            menu.setAttribute('role', 'listbox');

                            var searchInput = null;
                            if (select.options.length > 4) {
                                var sw = document.createElement('div');
                                sw.className = 'gt-csel-search-wrap';
                                searchInput = document.createElement('input');
                                searchInput.type = 'text';
                                searchInput.className = 'gt-csel-search';
                                searchInput.placeholder = 'Filtrar opções...';
                                sw.appendChild(searchInput);
                                menu.appendChild(sw);
                            }

                            var list = document.createElement('div');
                            list.className = 'gt-csel-list';

                            var emptyEl = document.createElement('div');
                            emptyEl.className = 'gt-csel-empty';
                            emptyEl.textContent = 'Nenhum resultado encontrado';
                            emptyEl.style.display = 'none';

                            Array.prototype.forEach.call(select.options, function (opt) {
                                var btn = document.createElement('button');
                                btn.type = 'button';
                                btn.className = 'gt-csel-opt';
                                btn.setAttribute('role', 'option');
                                btn.setAttribute('data-value', opt.value);
                                btn.setAttribute('data-search', String(opt.textContent || '').toLowerCase());
                                if (opt.disabled) btn.disabled = true;

                                var parts = splitLabel(opt.textContent);
                                var txt = document.createElement('span');
                                txt.className = 'gt-csel-opt-text';
                                var main = document.createElement('span');
                                main.className = 'gt-csel-opt-main';
                                main.textContent = parts.main;
                                txt.appendChild(main);
                                if (parts.sub) {
                                    var sub = document.createElement('span');
                                    sub.className = 'gt-csel-opt-sub';
                                    sub.textContent = parts.sub;
                                    txt.appendChild(sub);
                                }
                                var chk = document.createElement('span');
                                chk.className = 'gt-csel-opt-check';
                                chk.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

                                btn.appendChild(txt);
                                btn.appendChild(chk);

                                btn.addEventListener('click', function () {
                                    select.value = opt.value;
                                    select.dispatchEvent(new Event('change', { bubbles: true }));
                                    syncSelectUI(select);
                                    wrap.classList.remove('is-open');
                                    menu.classList.remove('is-open');
                                    trigger.setAttribute('aria-expanded', 'false');
                                });
                                list.appendChild(btn);
                            });
                            list.appendChild(emptyEl);
                            menu.appendChild(list);

                            wrap.appendChild(trigger);
                            menu._gtOwner = wrap;
                            document.body.appendChild(menu);

                            select._gtCsel = { wrap: wrap, trigger: trigger, label: label, list: list, menu: menu, searchInput: searchInput };

                            // Intercepta atribuição programática select.value = '...'
                            var desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
                            if (desc && desc.set && desc.get) {
                                Object.defineProperty(select, 'value', {
                                    get: function () { return desc.get.call(this); },
                                    set: function (v) {
                                        desc.set.call(this, v);
                                        syncSelectUI(this);
                                    },
                                    configurable: true
                                });
                            }

                            function positionMenu() {
                                var r = trigger.getBoundingClientRect();
                                var vw = window.innerWidth;
                                var vh = window.innerHeight;
                                var width = Math.min(r.width, vw - 24);
                                var left = Math.max(12, Math.min(r.left, vw - width - 12));
                                menu.style.width = width + 'px';
                                menu.style.left = left + 'px';
                                var spaceBelow = vh - r.bottom - 12;
                                var spaceAbove = r.top - 12;
                                if (spaceBelow >= 160 || spaceBelow >= spaceAbove) {
                                    menu.style.top = (r.bottom + 6) + 'px';
                                    menu.style.bottom = 'auto';
                                    list.style.maxHeight = Math.min(240, Math.max(120, spaceBelow - 54)) + 'px';
                                } else {
                                    menu.style.top = 'auto';
                                    menu.style.bottom = (vh - r.top + 6) + 'px';
                                    list.style.maxHeight = Math.min(240, Math.max(120, spaceAbove - 54)) + 'px';
                                }
                            }

                            trigger.addEventListener('click', function (e) {
                                e.stopPropagation();
                                var willOpen = !wrap.classList.contains('is-open');
                                closeAll(wrap);
                                if (willOpen) {
                                    positionMenu();
                                }
                                wrap.classList.toggle('is-open', willOpen);
                                menu.classList.toggle('is-open', willOpen);
                                trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
                                if (willOpen && searchInput) {
                                    searchInput.value = '';
                                    list.querySelectorAll('.gt-csel-opt').forEach(function (b) { b.style.display = ''; });
                                    emptyEl.style.display = 'none';
                                    setTimeout(function () { searchInput.focus(); }, 20);
                                }
                            });

                            var modalCard = wrap.closest('.gt-modal-card');
                            if (modalCard) {
                                modalCard.addEventListener('scroll', function () {
                                    if (wrap.classList.contains('is-open')) positionMenu();
                                }, { passive: true });
                            }

                            if (searchInput) {
                                searchInput.addEventListener('click', function (e) { e.stopPropagation(); });
                                searchInput.addEventListener('input', function () {
                                    var q = searchInput.value.trim().toLowerCase();
                                    var visible = 0;
                                    list.querySelectorAll('.gt-csel-opt').forEach(function (b) {
                                        var match = !q || (b.getAttribute('data-search') || '').indexOf(q) !== -1;
                                        b.style.display = match ? '' : 'none';
                                        if (match) visible++;
                                    });
                                    emptyEl.style.display = visible === 0 ? '' : 'none';
                                });
                            }

                            select.addEventListener('change', function () { syncSelectUI(select); });
                            syncSelectUI(select);
                        }

                        window.GT_SyncCustomSelect = syncSelectUI;
                        document.addEventListener('click', function () { closeAll(null); });
                        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(null); });

                        function scanSelects() {
                            document.querySelectorAll('.gt-modal-card select').forEach(enhanceSelect);
                        }

                        if (document.readyState === 'loading') {
                            document.addEventListener('DOMContentLoaded', scanSelects);
                        } else {
                            scanSelects();
                        }
                    })();

                    // Tooltip corporativo instantâneo na sidebar recolhida (idêntico ao Portal)
                    (function initAdminSidebarTooltips() {
                        var sidebar = document.getElementById('gt-admin-sidebar');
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
                    (function initMobileTableLabels() {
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

                    // Fecha dropdowns de notificações e perfil ao clicar fora ou pressionar Escape
                    (function initDropdownDismiss() {
                        function closeHeaderMenus() {
                            ['gt-notif-dropdown', 'gt-profile-menu'].forEach(function (id) {
                                var el = document.getElementById(id);
                                if (el && !el.classList.contains('hidden')) el.classList.add('hidden');
                            });
                        }
                        document.addEventListener('click', function (ev) {
                            var t = ev.target;
                            if (!t || !t.closest) return;
                            if (!t.closest('#gt-notif-dropdown') && !t.closest('#gt-notif-bell-btn')) {
                                var n = document.getElementById('gt-notif-dropdown');
                                if (n) n.classList.add('hidden');
                            }
                            if (!t.closest('#gt-profile-menu') && !t.closest('#gt-profile-btn')) {
                                var p = document.getElementById('gt-profile-menu');
                                if (p) p.classList.add('hidden');
                            }
                        });
                        document.addEventListener('keydown', function (ev) {
                            if (ev.key === 'Escape') closeHeaderMenus();
                        });
                    })();

                    checkGlobalUpdates();
                })();
                ` }} />

                {/* Modal Global Corporativo de Confirmação */}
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
                                <h3 id="gt-confirm-title" class="gt-confirm-title">Confirmar Exclusão</h3>
                                <p id="gt-confirm-message" class="gt-confirm-message">Deseja realmente continuar com esta ação?</p>
                                <p id="gt-confirm-subnote" class="gt-confirm-subnote">Esta ação é permanente e não poderá ser desfeita.</p>
                            </div>
                        </div>
                        <div class="gt-confirm-actions">
                            <button type="button" id="gt-confirm-cancel" class="gt-btn-outline gt-btn-sm">
                                Cancelar
                            </button>
                            <button type="button" id="gt-confirm-ok" class="gt-btn-danger-solid">
                                Sim, Excluir
                            </button>
                        </div>
                    </div>
                </div>
            </body>
        </html>
    );
};
