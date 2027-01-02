import { Hono } from 'hono';
import { Env, AppVariables } from '../../types/env';
import { getRequestBody } from '../../lib/request';
import { logActivity, getRequestAuditMeta } from '../../lib/audit';
import { AdminServicesView } from '../../views/admin/services';

const DEFAULT_CATEGORIES = [
    { id: 'sites', name: 'Websites & Portais' },
    { id: 'ecommerce', name: 'E-commerce B2B/B2C' },
    { id: 'software', name: 'Software & SaaS Edge' },
    { id: 'erp', name: 'Sistemas ERP & Faturação' },
    { id: 'suporte', name: 'Consultoria & Suporte TI' },
    { id: 'infra', name: 'Infra & Cloudflare' }
];

function slugifyService(raw: string): string {
    const clean = raw
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '')
        .slice(0, 90);
    return clean || 'servico';
}

async function ensureUniqueServiceSlug(db: D1Database, baseSlug: string): Promise<string> {
    let candidate = baseSlug;
    for (let attempt = 1; attempt <= 20; attempt++) {
        try {
            const existing = await db.prepare(`SELECT id FROM services WHERE slug = ? LIMIT 1`).bind(candidate).first();
            if (!existing) return candidate;
        } catch {
            return candidate;
        }
        candidate = `${baseSlug}-${attempt + 1}`;
    }
    return `${baseSlug}-${Date.now().toString(36)}`;
}

export const adminServicesRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

adminServicesRoutes.get('/servicos', async (c) => {
    const user = c.get('user');
    const db = c.env.DB;
    const successMessage = c.req.query('success') || null;
    const errorMessage = c.req.query('error') || null;

    const search = (c.req.query('search') || '').trim();
    const categoryFilter = (c.req.query('category') || '').trim();

    let query = `SELECT * FROM services WHERE 1=1`;
    const params: any[] = [];

    if (search) {
        query += ` AND (COALESCE(name, title, '') LIKE ? OR COALESCE(short_description, summary, '') LIKE ?)`;
        const s = `%${search}%`;
        params.push(s, s);
    }

    if (categoryFilter) {
        query += ` AND category = ?`;
        params.push(categoryFilter);
    }

    query += ` ORDER BY order_position ASC, created_at DESC`;

    const stmt = db.prepare(query);
    const services = (await (params.length ? stmt.bind(...params) : stmt).all()).results || [];

    return c.html(
        <AdminServicesView
            currentUser={user}
            services={services}
            categories={DEFAULT_CATEGORIES}
            isCreate={false}
            successMessage={successMessage}
            errorMessage={errorMessage}
        />
    );
});

adminServicesRoutes.get('/servicos/novo', async (c) => {
    const user = c.get('user');
    const successMessage = c.req.query('success') || null;
    const errorMessage = c.req.query('error') || null;

    return c.html(
        <AdminServicesView
            currentUser={user}
            services={[]}
            categories={DEFAULT_CATEGORIES}
            isCreate={true}
            successMessage={successMessage}
            errorMessage={errorMessage}
        />
    );
});

adminServicesRoutes.post('/servicos', async (c) => {
    const db = c.env.DB;
    const body = await getRequestBody(c);
    const wantsJson =
        String(c.req.header('accept') || '').toLowerCase().includes('application/json') ||
        String(c.req.header('x-requested-with') || '').toLowerCase() === 'xmlhttprequest';
    const fail = (msg: string, field?: string, status = 422) =>
        wantsJson
            ? c.json({ ok: false, error: msg, field: field || null }, status as any)
            : c.redirect(`/admin/servicos?error=${encodeURIComponent(msg)}`);

    const title = String(body.title || body.name || '').trim().slice(0, 160);
    const rawSlug = String(body.slug || '').trim();
    const category = String(body.category || body.category_id || 'sites').trim().slice(0, 60) || 'sites';
    const parsedPrice = Number(body.price ?? body.base_price ?? 0);
    const price = Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0;
    const summary = String(body.summary || body.short_description || '').trim().slice(0, 400) || null;
    const description = String(body.description || '').trim().slice(0, 5000) || null;

    const isActiveSubmitted = body.is_active_submitted === '1' || body.is_active_submitted === 1;
    let is_active = 1;
    if (body.is_active === '0' || body.is_active === 0 || body.is_active === false) {
        is_active = 0;
    } else if (isActiveSubmitted) {
        is_active = body.is_active === '1' || body.is_active === 1 || body.is_active === 'on' || body.is_active === true ? 1 : 0;
    }
    const is_featured = body.is_featured === '1' || body.is_featured === 1 || body.is_featured === 'on' || body.is_featured === true ? 1 : 0;

    if (!title) {
        return fail('Título do serviço é obrigatório.', 'title');
    }

    const baseSlug = slugifyService(rawSlug || title);
    const slug = await ensureUniqueServiceSlug(db, baseSlug);

    try {
        const res = await db.prepare(
            `INSERT INTO services (name, title, slug, category, base_price, price, price_starting_at, short_description, summary, description, is_active, is_featured, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
        ).bind(title, title, slug, category, price, price, price, summary, summary, description, is_active, is_featured).run();

        await logActivity(db, {
            userId: c.get('user')?.id ?? null,
            action: 'admin.service_created',
            modelType: 'Service',
            modelId: Number(res.meta?.last_row_id || 0) || null,
            ...getRequestAuditMeta(c),
            metadata: { slug, category, price, is_active }
        });

        const okUrl = '/admin/servicos?success=' + encodeURIComponent('Pacote de serviço cadastrado com sucesso');
        if (wantsJson) return c.json({ ok: true, redirect: okUrl }, 201);
        return c.redirect(okUrl);
    } catch (err: any) {
        console.error('[Admin Services] Erro ao cadastrar serviço:', err);
        return fail('Não foi possível salvar o serviço. Verifique os dados informados.', undefined, 400);
    }
});

adminServicesRoutes.post('/servicos/:id/toggle', async (c) => {
    const db = c.env.DB;
    const id = c.req.param('id');

    await db.prepare(
        `UPDATE services SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END, updated_at = datetime('now') WHERE id = ?`
    ).bind(id).run();

    await logActivity(db, {
        userId: c.get('user')?.id ?? null,
        action: 'admin.service_toggled',
        modelType: 'Service',
        modelId: Number(id) || null,
        ...getRequestAuditMeta(c)
    });

    return c.redirect('/admin/servicos?success=Status do serviço atualizado');
});

adminServicesRoutes.post('/servicos/:id/editar', async (c) => {
    const db = c.env.DB;
    const id = Number(c.req.param('id'));
    const body = await getRequestBody(c);

    if (!Number.isFinite(id) || id <= 0) {
        return c.redirect('/admin/servicos?error=Serviço inválido.');
    }

    const title = String(body.title || body.name || '').trim().slice(0, 160);
    const category = String(body.category || body.category_id || 'sites').trim().slice(0, 60) || 'sites';
    const parsedPrice = Number(body.price ?? body.base_price ?? 0);
    const price = Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0;
    const summary = String(body.summary || body.short_description || '').trim().slice(0, 400) || null;
    const isActive = body.is_active === '0' || body.is_active === 0 ? 0 : 1;

    if (!title) {
        return c.redirect('/admin/servicos?error=Título do serviço é obrigatório.');
    }

    try {
        await db.prepare(
            `UPDATE services
             SET name = ?, title = ?, category = ?, base_price = ?, price = ?, price_starting_at = ?, short_description = ?, summary = ?, is_active = ?, updated_at = datetime('now')
             WHERE id = ?`
        ).bind(title, title, category, price, price, price, summary, summary, isActive, id).run();

        await logActivity(db, {
            userId: c.get('user')?.id ?? null,
            action: 'admin.service_updated',
            modelType: 'Service',
            modelId: id,
            ...getRequestAuditMeta(c),
            metadata: { category, price, is_active: isActive }
        });

        return c.redirect('/admin/servicos?success=Pacote de serviço atualizado com sucesso!');
    } catch (err: any) {
        console.error('[Admin Services] Erro ao editar serviço:', err);
        return c.redirect(`/admin/servicos?error=${encodeURIComponent('Não foi possível atualizar o serviço. Tente novamente.')}`);
    }
});

adminServicesRoutes.post('/servicos/:id/excluir', async (c) => {
    const db = c.env.DB;
    const id = Number(c.req.param('id'));

    if (id > 0) {
        let linkedRequests = 0;
        try {
            const refRow = await db.prepare(
                `SELECT COUNT(*) AS cnt FROM service_requests WHERE service_id = ?`
            ).bind(id).first<{ cnt: number }>();
            linkedRequests = Number(refRow?.cnt || 0);
        } catch (refErr) {
            console.error('[Admin Services] Falha fail-closed ao verificar solicitações vinculadas:', refErr);
            return c.redirect(
                `/admin/servicos?error=${encodeURIComponent('Não foi possível validar o histórico deste serviço no momento. Exclusão abortada por segurança.')}`
            );
        }

        if (linkedRequests > 0) {
            return c.redirect(
                `/admin/servicos?error=${encodeURIComponent(
                    `Trava de Integridade: este serviço possui ${linkedRequests} solicitação(ões) registrada(s) no histórico. Use "Desativar" em vez de excluir.`
                )}`
            );
        }

        await db.prepare(`DELETE FROM services WHERE id = ?`).bind(id).run();
        await logActivity(db, {
            userId: c.get('user')?.id ?? null,
            action: 'admin.service_deleted',
            modelType: 'Service',
            modelId: id,
            ...getRequestAuditMeta(c)
        });
    }

    return c.redirect('/admin/servicos?success=Pacote de serviço excluído com sucesso.');
});
