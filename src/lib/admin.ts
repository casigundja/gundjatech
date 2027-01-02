import { resolveRequestChannel } from './channels';

export interface MonthlyRevenuePoint {
    ym: string;
    label: string;
    revenue: number;
    pending: number;
}

export interface ChannelMetricPoint {
    key: string;
    label: string;
    badgeClass: string;
    total: number;
    approved: number;
}

export interface AdminDashboardData {
    periodDays: number;
    totalClients: number;
    activeClients: number;
    leadClients: number;
    newClientsInPeriod: number;
    totalRequests: number;
    pendingRequests: number;
    newRequestsInPeriod: number;
    totalProjects: number;
    activeProjects: number;
    totalQuotations: number;
    approvedQuotations: number;
    openQuotations: number;
    openQuotationsValue: number;
    monthlyRevenue: number;
    pendingReceivables: number;
    openConversations: number;
    domainsExpiringSoon: number;
    monthlySeries: MonthlyRevenuePoint[];
    channelBreakdown: ChannelMetricPoint[];
    recentRequests: any[];
    recentClients: any[];
    recentConversations: any[];
    recentProjects: any[];
    domainsExpiringSoonList: any[];
}

const ALLOWED_DASHBOARD_PERIODS = new Set([7, 30, 90, 365]);
const PT_MONTH_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function sanitizeDashboardPeriod(raw: unknown): number {
    const num = Number(raw);
    return ALLOWED_DASHBOARD_PERIODS.has(num) ? num : 30;
}

function buildEmpty12MonthSeries(now: Date = new Date()): MonthlyRevenuePoint[] {
    const series: MonthlyRevenuePoint[] = [];
    const baseYear = now.getUTCFullYear();
    const baseMonth = now.getUTCMonth();
    for (let offset = 11; offset >= 0; offset--) {
        const d = new Date(Date.UTC(baseYear, baseMonth - offset, 1));
        const y = d.getUTCFullYear();
        const m = d.getUTCMonth();
        const ym = `${y}-${String(m + 1).padStart(2, '0')}`;
        series.push({
            ym,
            label: PT_MONTH_SHORT[m] || '',
            revenue: 0,
            pending: 0
        });
    }
    return series;
}

export async function getAdminDashboardStats(db: D1Database, periodDays = 30): Promise<AdminDashboardData> {
    const safePeriod = sanitizeDashboardPeriod(periodDays);
    const cutoffIso = new Date(Date.now() - safePeriod * 86400000).toISOString().slice(0, 19).replace('T', ' ');
    const series12m = buildEmpty12MonthSeries();
    const seriesStartIso = `${series12m[0].ym}-01 00:00:00`;

    const [
        clientsStats,
        requestsStats,
        projectsStats,
        quotationsStats,
        finStats,
        convStats,
        convRows,
        projRows,
        domRows,
        recentRequests,
        recentClients,
        periodClientsRow,
        periodRequestsRow,
        monthlyFinRows,
        channelRows
    ] = await Promise.all([
        db.prepare(
            `SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
                SUM(CASE WHEN status = 'lead' THEN 1 ELSE 0 END) as leads
             FROM clients`
        ).first<{ total: number; active: number; leads: number }>(),
        db.prepare(
            `SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status IN ('new', 'analyzing', 'awaiting_info') THEN 1 ELSE 0 END) as pending
             FROM service_requests`
        ).first<{ total: number; pending: number }>(),
        db.prepare(
            `SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status IN ('planning', 'in_progress', 'reviewing') THEN 1 ELSE 0 END) as active
             FROM projects`
        ).first<{ total: number; active: number }>(),
        db.prepare(
            `SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN status IN ('sent', 'pending') THEN 1 ELSE 0 END) as open_count,
                SUM(CASE WHEN status IN ('sent', 'pending') THEN COALESCE(final_amount, total_amount, 0) ELSE 0 END) as open_val
             FROM quotations`
        ).first<{ total: number; approved: number; open_count: number; open_val: number }>(),
        db.prepare(
            `SELECT 
                SUM(CASE WHEN type = 'income' AND status = 'paid' THEN amount ELSE 0 END) as paid_rev,
                SUM(CASE WHEN type = 'income' AND status IN ('pending', 'reviewing', 'overdue') THEN amount ELSE 0 END) as pend_rev
             FROM financial_transactions`
        ).first<{ paid_rev: number; pend_rev: number }>().catch(() => null),
        db.prepare(
            `SELECT COUNT(*) as total FROM conversations WHERE status != 'closed'`
        ).first<{ total: number }>().catch(() => null),
        db.prepare(
            `SELECT id, visitor_name, visitor_email, subject, status, ai_enabled, updated_at
             FROM conversations WHERE status != 'closed' ORDER BY updated_at DESC LIMIT 4`
        ).all().catch(() => ({ results: [] })),
        db.prepare(
            `SELECT id, COALESCE(name, title) as title, progress_percentage, status FROM projects ORDER BY id DESC LIMIT 4`
        ).all().catch(() => ({ results: [] })),
        db.prepare(
            `SELECT id, domain_name, expires_at FROM domains
             WHERE expires_at IS NOT NULL AND expires_at <= date('now', '+30 days')
             ORDER BY expires_at ASC LIMIT 4`
        ).all().catch(() => ({ results: [] })),
        db.prepare(
            `SELECT id, protocol, service_title, name, company, email, status, created_at 
             FROM service_requests 
             ORDER BY created_at DESC LIMIT 5`
        ).all(),
        db.prepare(
            `SELECT id, name, company, email, phone, status, created_at 
             FROM clients 
             ORDER BY created_at DESC LIMIT 5`
        ).all(),
        db.prepare(
            `SELECT COUNT(*) as total FROM clients WHERE created_at >= ?`
        ).bind(cutoffIso).first<{ total: number }>().catch(() => null),
        db.prepare(
            `SELECT COUNT(*) as total FROM service_requests WHERE created_at >= ?`
        ).bind(cutoffIso).first<{ total: number }>().catch(() => null),
        db.prepare(
            `SELECT
                substr(COALESCE(paid_at, due_date, created_at), 1, 7) AS ym,
                SUM(CASE WHEN type = 'income' AND status = 'paid' THEN amount ELSE 0 END) AS paid_sum,
                SUM(CASE WHEN type = 'income' AND status IN ('pending', 'reviewing', 'overdue') THEN amount ELSE 0 END) AS pend_sum
             FROM financial_transactions
             WHERE COALESCE(paid_at, due_date, created_at) >= ?
             GROUP BY ym`
        ).bind(seriesStartIso).all<{ ym: string; paid_sum: number; pend_sum: number }>().catch(() => ({ results: [] })),
        db.prepare(
            `SELECT protocol, title, service_title, description, internal_notes, user_id, status
             FROM service_requests
             ORDER BY id DESC LIMIT 200`
        ).all<any>().catch(() => ({ results: [] }))
    ]);

    const channelMap = new Map<string, ChannelMetricPoint>();
    for (const r of channelRows?.results || []) {
        const ch = resolveRequestChannel(r);
        const cur = channelMap.get(ch.key) || { key: ch.key, label: ch.label, badgeClass: ch.badgeClass, total: 0, approved: 0 };
        cur.total += 1;
        if (r.status === 'approved' || r.status === 'in_progress' || r.status === 'completed') {
            cur.approved += 1;
        }
        channelMap.set(ch.key, cur);
    }
    const channelBreakdown = Array.from(channelMap.values()).sort((a, b) => b.total - a.total);

    const byMonth = new Map<string, { revenue: number; pending: number }>();
    for (const row of monthlyFinRows?.results || []) {
        if (row?.ym) {
            byMonth.set(String(row.ym), {
                revenue: Number(row.paid_sum || 0),
                pending: Number(row.pend_sum || 0)
            });
        }
    }
    const monthlySeries = series12m.map((pt) => {
        const hit = byMonth.get(pt.ym);
        return hit ? { ...pt, revenue: hit.revenue, pending: hit.pending } : pt;
    });

    const monthlyRevenue = finStats?.paid_rev ?? 0;
    const pendingReceivables = finStats?.pend_rev ?? 0;
    const openConversations = convStats?.total ?? 0;
    const recentConversations = convRows?.results || [];
    const recentProjects = projRows?.results || [];
    const domainsExpiringSoonList = domRows?.results || [];

    return {
        periodDays: safePeriod,
        totalClients: clientsStats?.total ?? 0,
        activeClients: clientsStats?.active ?? 0,
        leadClients: clientsStats?.leads ?? 0,
        newClientsInPeriod: periodClientsRow?.total ?? 0,
        totalRequests: requestsStats?.total ?? 0,
        pendingRequests: requestsStats?.pending ?? 0,
        newRequestsInPeriod: periodRequestsRow?.total ?? 0,
        totalProjects: projectsStats?.total ?? 0,
        activeProjects: projectsStats?.active ?? 0,
        totalQuotations: quotationsStats?.total ?? 0,
        approvedQuotations: quotationsStats?.approved ?? 0,
        openQuotations: quotationsStats?.open_count ?? 0,
        openQuotationsValue: quotationsStats?.open_val ?? 0,
        monthlyRevenue,
        pendingReceivables,
        openConversations,
        domainsExpiringSoon: domainsExpiringSoonList.length,
        monthlySeries,
        channelBreakdown,
        recentRequests: recentRequests.results || [],
        recentClients: recentClients.results || [],
        recentConversations,
        recentProjects,
        domainsExpiringSoonList
    };
}
