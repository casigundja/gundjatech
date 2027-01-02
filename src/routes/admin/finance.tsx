import { Hono } from 'hono';
import { Env, AppVariables } from '../../types/env';
import { getRequestBody } from '../../lib/request';
import { logActivity, getRequestAuditMeta } from '../../lib/audit';
import { loadBankPaymentSettings, renderOfficialPaymentReceiptHtml } from '../../lib/pix';
import { dispatchInvoiceNotifications } from '../../lib/protocol-notify';
import { normalizeCurrency } from '../../lib/erp';
import { AdminFinanceView } from '../../views/admin/finance';

export function createAdminFinanceRoutes(deps: {
    autoRevokeIdlePortalUser: (db: any, env: Env, clientId?: number | null) => Promise<unknown>;
}) {
    const routes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

    routes.get('/financeiro', async (c) => {
        const user = c.get('user');
        const db = c.env.DB;
        const successMessage = c.req.query('success') || null;
        const errorMessage = c.req.query('error') || null;

        const search = (c.req.query('search') || '').trim();
        const statusFilter = (c.req.query('status') || '').trim();
        const typeFilter = (c.req.query('type') || '').trim();

        let query = `
            SELECT t.*, c.name as client_name, c.company, c.email as client_email,
                   (SELECT p.proof_file FROM payments p WHERE p.financial_transaction_id = t.id ORDER BY p.id DESC LIMIT 1) AS proof_file
            FROM financial_transactions t
            LEFT JOIN clients c ON t.client_id = c.id
            WHERE 1=1
        `;
        const params: any[] = [];

        if (search) {
            query += ` AND (t.description LIKE ? OR t.invoice_number LIKE ? OR c.name LIKE ? OR c.company LIKE ?)`;
            const s = `%${search}%`;
            params.push(s, s, s, s);
        }

        if (statusFilter) {
            query += ` AND t.status = ?`;
            params.push(statusFilter);
        }

        if (typeFilter) {
            query += ` AND t.type = ?`;
            params.push(typeFilter);
        }

        query += ` ORDER BY t.due_date DESC, t.created_at DESC`;

        const stmt = db.prepare(query);
        const [metricsRow, txRes, clientsRes] = await Promise.all([
            db.prepare(
                `SELECT
                    SUM(CASE WHEN type = 'income' AND status != 'canceled' THEN amount ELSE 0 END) as total_invoiced,
                    SUM(CASE WHEN type = 'income' AND status = 'paid' THEN amount ELSE 0 END) as total_received,
                    SUM(CASE WHEN type = 'income' AND status IN ('pending', 'reviewing') THEN amount ELSE 0 END) as total_pending,
                    SUM(CASE WHEN type = 'income' AND status = 'pending' AND due_date < date('now') THEN amount ELSE 0 END) as total_overdue
                 FROM financial_transactions`
            ).first<{ total_invoiced: number; total_received: number; total_pending: number; total_overdue: number }>(),
            (params.length ? stmt.bind(...params) : stmt).all(),
            db.prepare(`SELECT id, name, company FROM clients ORDER BY company ASC, name ASC`).all()
        ]);

        const transactions = txRes.results || [];
        const clients = clientsRes.results || [];

        return c.html(
            <AdminFinanceView
                currentUser={user}
                transactions={transactions}
                clients={clients}
                metrics={{
                    totalInvoiced: metricsRow?.total_invoiced || 0,
                    totalReceived: metricsRow?.total_received || 0,
                    totalPending: metricsRow?.total_pending || 0,
                    totalOverdue: metricsRow?.total_overdue || 0
                }}
                statusFilter={statusFilter}
                typeFilter={typeFilter}
                search={search}
                successMessage={successMessage}
                errorMessage={errorMessage}
            />
        );
    });

    routes.post('/financeiro', async (c) => {
        const db = c.env.DB;
        const body = await getRequestBody(c);
        const wantsJson =
            String(c.req.header('accept') || '').toLowerCase().includes('application/json') ||
            String(c.req.header('x-requested-with') || '').toLowerCase() === 'xmlhttprequest';
        const fail = (msg: string, field?: string) =>
            wantsJson
                ? c.json({ ok: false, error: msg, field: field || null }, 422)
                : c.redirect('/admin/financeiro?error=' + encodeURIComponent(msg));

        const clientId = Number(body.client_id);
        const typeRaw = String(body.type || 'income').trim();
        const txType = typeRaw === 'expense' ? 'expense' : 'income';
        const description = String(body.description || '').trim();
        const amount = Number(body.amount);
        const dueDate = String(body.due_date || '').trim();
        const currency = normalizeCurrency(String(body.currency || 'BRL'));
        const rawMethod = String(body.payment_method || '').trim();
        const paymentMethod = rawMethod || (currency === 'AOA' ? 'Transferência IBAN (Angola)' : 'PIX');
        const invoiceNumber = String(body.invoice_number || '').trim() || null;

        if (!Number.isInteger(clientId) || clientId <= 0 || !description || !Number.isFinite(amount) || amount <= 0 || !dueDate) {
            const badField = !clientId ? 'client_id' : !description ? 'description' : !Number.isFinite(amount) || amount <= 0 ? 'amount' : 'due_date';
            return fail('Preencha todos os campos obrigatórios com um valor positivo válido.', badField);
        }

        let insertRes: any;
        try {
            insertRes = await db.prepare(
                `INSERT INTO financial_transactions (client_id, type, category, description, amount, currency, status, due_date, payment_method, invoice_number, created_at, updated_at)
                 VALUES (?, ?, 'contract', ?, ?, ?, 'pending', ?, ?, ?, datetime('now'), datetime('now'))`
            ).bind(clientId, txType, description, amount, currency, dueDate, paymentMethod, invoiceNumber).run();
        } catch {
            insertRes = await db.prepare(
                `INSERT INTO financial_transactions (client_id, type, category, description, amount, status, due_date, payment_method, invoice_number, created_at, updated_at)
                 VALUES (?, ?, 'contract', ?, ?, 'pending', ?, ?, ?, datetime('now'), datetime('now'))`
            ).bind(clientId, txType, description, amount, dueDate, paymentMethod, invoiceNumber).run();
        }

        const newTxId = Number(insertRes.meta?.last_row_id || 0);
        await logActivity(db, {
            userId: c.get('user')?.id ?? null,
            action: 'admin.invoice_created',
            modelType: 'FinancialTransaction',
            modelId: newTxId || null,
            ...getRequestAuditMeta(c),
            metadata: { client_id: clientId, type: txType, amount, currency, due_date: dueDate }
        });

        if (txType === 'income') {
            try {
                const client = await db.prepare(`SELECT name, company, email, phone FROM clients WHERE id = ?`).bind(clientId).first<any>();
                if (client) {
                    await dispatchInvoiceNotifications(c.env, {
                        mode: 'created',
                        transactionId: newTxId,
                        description,
                        amount,
                        currency,
                        dueDate,
                        invoiceNumber: invoiceNumber || null,
                        clientId,
                        clientName: client.company || client.name || 'Cliente',
                        email: client.email || null,
                        phone: client.phone || null
                    });
                }
            } catch (mailErr) {
                console.error('Erro ao despachar notificação de fatura:', mailErr);
            }
        }

        const okUrl = '/admin/financeiro?success=' + encodeURIComponent('Fatura cadastrada com sucesso');
        if (wantsJson) return c.json({ ok: true, redirect: okUrl }, 201);
        return c.redirect(okUrl);
    });

    routes.get('/financeiro/:id/comprovante', async (c) => {
        const db = c.env.DB;
        const txId = Number(c.req.param('id'));

        const row = await db.prepare(
            `SELECT proof_file FROM payments
             WHERE financial_transaction_id = ? AND proof_file IS NOT NULL
             ORDER BY id DESC LIMIT 1`
        ).bind(txId).first<{ proof_file: string }>();

        if (!row?.proof_file || !c.env.UPLOADS_BUCKET) {
            return c.text('Comprovante não encontrado', 404);
        }

        const obj = await c.env.UPLOADS_BUCKET.get(row.proof_file);
        if (!obj) return c.text('Arquivo não encontrado', 404);

        const headers = new Headers();
        headers.set('Content-Type', obj.httpMetadata?.contentType || 'application/octet-stream');
        headers.set('Content-Disposition', `inline; filename="comprovante-fatura-${txId}"`);
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('Content-Security-Policy', 'sandbox');
        headers.set('Cache-Control', 'private, no-store');
        return new Response(obj.body, { headers });
    });

    routes.get('/financeiro/:id/recibo', async (c) => {
        const db = c.env.DB;
        const txId = Number(c.req.param('id'));

        const tx = await db.prepare(
            `SELECT * FROM financial_transactions WHERE id = ? AND status = 'paid'`
        ).bind(txId).first<any>();

        if (!tx) {
            return c.text('Recibo disponível apenas para lançamentos quitados.', 404);
        }

        const client = tx.client_id
            ? await db.prepare(`SELECT * FROM clients WHERE id = ?`).bind(tx.client_id).first<any>()
            : null;
        const bankSettings = await loadBankPaymentSettings(db);
        return c.html(renderOfficialPaymentReceiptHtml({ tx, client, bankSettings }));
    });

    routes.post('/financeiro/:id/recusar-comprovante', async (c) => {
        const db = c.env.DB;
        const txId = Number(c.req.param('id'));
        const body = await getRequestBody(c);
        const reason = String(body.reason || 'Comprovante ilegível ou divergente. Por favor, envie novamente.').trim().slice(0, 200);

        await db.prepare(
            `UPDATE financial_transactions
             SET status = 'pending', notes = ?, updated_at = datetime('now')
             WHERE id = ? AND status = 'reviewing'`
        ).bind(`[COMPROVANTE RECUSADO] ${reason}`, txId).run();

        try {
            await db.prepare(
                `UPDATE payments SET status = 'rejected', updated_at = datetime('now')
                 WHERE financial_transaction_id = ? AND status = 'reviewing'`
            ).bind(txId).run();
        } catch { }

        await logActivity(db, {
            userId: c.get('user')?.id ?? null,
            action: 'admin.invoice_proof_rejected',
            modelType: 'FinancialTransaction',
            modelId: txId,
            ...getRequestAuditMeta(c),
            metadata: { reason }
        });

        return c.redirect('/admin/financeiro?success=Comprovante recusado e fatura devolvida ao cliente como Pendente.');
    });

    routes.post('/financeiro/:id/pagar', async (c) => {
        const db = c.env.DB;
        const id = c.req.param('id');

        const row = await db.prepare(`SELECT * FROM financial_transactions WHERE id = ?`).bind(id).first<any>();
        if (!row) {
            return c.redirect('/admin/financeiro?error=' + encodeURIComponent('Lançamento financeiro não encontrado.'));
        }
        if (row.status === 'paid') {
            return c.redirect('/admin/financeiro?error=' + encodeURIComponent('Esta fatura já foi liquidada anteriormente.'));
        }
        if (row.status === 'canceled') {
            return c.redirect('/admin/financeiro?error=' + encodeURIComponent('Não é possível liquidar uma fatura cancelada.'));
        }

        const txType = row.type || 'income';
        const txClientId = row.client_id ? Number(row.client_id) : null;
        const txDesc = String(row.description || '');
        const txAmount = Number(row.amount || 0);

        const updRes = await db.prepare(
            `UPDATE financial_transactions SET status = 'paid', paid_at = datetime('now'), notes = NULL, updated_at = datetime('now') WHERE id = ? AND status NOT IN ('paid', 'canceled')`
        ).bind(id).run();

        if (!updRes.meta?.changes) {
            return c.redirect('/admin/financeiro?error=' + encodeURIComponent('Esta fatura já foi processada.'));
        }

        try {
            await db.prepare(
                `UPDATE payments SET status = 'completed', updated_at = datetime('now')
                 WHERE financial_transaction_id = ? AND status = 'reviewing'`
            ).bind(id).run();
        } catch { }

        if (txType === 'income' && txClientId) {
            try {
                const client = await db.prepare(`SELECT name, company, email, phone FROM clients WHERE id = ?`).bind(txClientId).first<any>();
                if (client) {
                    await dispatchInvoiceNotifications(c.env, {
                        mode: 'paid',
                        transactionId: Number(id) || 0,
                        description: txDesc,
                        amount: txAmount,
                        currency: row.currency || 'BRL',
                        clientId: txClientId,
                        clientName: client.company || client.name || 'Cliente',
                        email: client.email || null,
                        phone: client.phone || null
                    });
                }
            } catch (mailErr) {
                console.error('Erro ao enviar confirmação/recibo de pagamento:', mailErr);
            }
        }

        if (txClientId) {
            try {
                await deps.autoRevokeIdlePortalUser(db, c.env, txClientId);
            } catch { }
        }

        await logActivity(db, {
            userId: c.get('user')?.id ?? null,
            action: 'admin.invoice_marked_paid',
            modelType: 'FinancialTransaction',
            modelId: Number(id) || null,
            ...getRequestAuditMeta(c),
            metadata: { type: txType, client_id: txClientId, amount: txAmount }
        });

        const msg = txType === 'expense' ? 'Despesa marcada como paga com sucesso' : 'Recebimento confirmado em caixa com sucesso';
        return c.redirect(`/admin/financeiro?success=${encodeURIComponent(msg)}`);
    });

    routes.post('/financeiro/:id/cancelar', async (c) => {
        const db = c.env.DB;
        const id = c.req.param('id');

        const row = await db.prepare(`SELECT status, client_id FROM financial_transactions WHERE id = ?`).bind(id).first<{ status?: string; client_id?: number }>();
        if (!row) {
            return c.redirect('/admin/financeiro?error=' + encodeURIComponent('Lançamento financeiro não encontrado.'));
        }
        if (row.status === 'paid') {
            return c.redirect(
                `/admin/financeiro?error=${encodeURIComponent('Trava Contábil: Faturas já pagas não podem ser canceladas para preservar o Recibo Oficial de Quitação e a auditoria financeira.')}`
            );
        }

        const txClientId = row.client_id ? Number(row.client_id) : null;

        await db.prepare(
            `UPDATE financial_transactions SET status = 'canceled', updated_at = datetime('now') WHERE id = ? AND status != 'paid'`
        ).bind(id).run();

        if (txClientId) {
            try {
                await deps.autoRevokeIdlePortalUser(db, c.env, txClientId);
            } catch { }
        }

        await logActivity(db, {
            userId: c.get('user')?.id ?? null,
            action: 'admin.invoice_canceled',
            modelType: 'FinancialTransaction',
            modelId: Number(id) || null,
            ...getRequestAuditMeta(c),
            metadata: { client_id: txClientId }
        });

        return c.redirect('/admin/financeiro?success=Fatura cancelada');
    });

    routes.post('/financeiro/:id/excluir', async (c) => {
        const db = c.env.DB;
        const id = Number(c.req.param('id'));

        if (id > 0) {
            const tx = (await db.prepare(`SELECT status FROM financial_transactions WHERE id = ?`).bind(id).first()) as { status?: string } | null;
            if (tx?.status === 'paid') {
                return c.redirect(
                    `/admin/financeiro?error=${encodeURIComponent('Trava Contábil: Faturas já pagas não podem ser excluídas para preservar o Recibo Oficial de Quitação e a auditoria financeira.')}`
                );
            }
            const delPaymentsStmt = db.prepare(
                `DELETE FROM payments
                 WHERE financial_transaction_id = ?
                   AND EXISTS (SELECT 1 FROM financial_transactions WHERE id = ? AND status != 'paid')`
            ).bind(id, id);
            const delTxStmt = db.prepare(
                `DELETE FROM financial_transactions WHERE id = ? AND status != 'paid'`
            ).bind(id);
            if (typeof db.batch === 'function') {
                await db.batch([delPaymentsStmt, delTxStmt]);
            } else {
                try { await delPaymentsStmt.run(); } catch { }
                await delTxStmt.run();
            }
            await logActivity(db, {
                userId: c.get('user')?.id ?? null,
                action: 'admin.invoice_deleted',
                modelType: 'FinancialTransaction',
                modelId: id,
                ...getRequestAuditMeta(c)
            });
        }

        return c.redirect('/admin/financeiro?success=Lançamento financeiro excluído com sucesso.');
    });

    return routes;
}
