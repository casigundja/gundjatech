import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import app from '../src/index';
import { hmacSign } from '../src/lib/crypto';

const TEST_SECRET = 'p2_sprint3_test_secret_32bytes_hmac!';

async function makeCookie(sessionId: string): Promise<string> {
    const sig = await hmacSign(sessionId, TEST_SECRET);
    return `gt_session=${sessionId}.${sig}`;
}

describe('Auditoria Sprint 3 (P2/P3) — Site Público, Dashboard Real, Responsividade, Portal e Higiene', () => {
    it('Site Público: fotos corretas da diretoria, links de Cibersegurança/Operação e SVGs oficiais GundjaTech', async () => {
        const res = await app.request('https://gundjatech.com/');
        expect(res.status).toBe(200);
        const html = await res.text();

        // Fotos corretas de Lourenço e José Gundja na Home e em /sobre (arquivos reais alinhados + cache-buster v=2)
        expect(html).toContain('src="/img/time/LourencoGundja.webp?v=2" alt="Lourenço Gundja');
        expect(html).toContain('src="/img/time/JoseGundja.webp?v=2" alt="José Gundja');
        const aboutRes = await app.request('https://gundjatech.com/sobre');
        expect(aboutRes.status).toBe(200);
        const aboutHtml = await aboutRes.text();
        expect(aboutHtml).toContain('src="/img/time/LourencoGundja.webp?v=2" alt="Lourenço Gundja');
        expect(aboutHtml).toContain('src="/img/time/JoseGundja.webp?v=2" alt="José Gundja');

        // Links corrigidos de Cibersegurança e Operação de sites
        expect(html).toContain('href="/ciberseguranca"><b>Cibersegurança</b>');
        expect(html).toContain('href="/operacao"><b>Operação de sites</b>');

        // Logotipo oficial GundjaTech no cabeçalho (SVG transparente compatível com filter: brightness(0)) e JSON-LD (sem logo-sinnapse-*)
        expect(html).toContain('/img/logo-gundjatech-branco.svg');
        expect(html).toContain('/images/logo/logo-horizontal-fundo-claro.svg');
        expect(html).not.toContain('/img/logo-sinnapse-branco.svg');
        expect(html).not.toContain('/img/logo-sinnapse-azul.svg');
        const headerLogoSvg = fs.readFileSync('public/img/logo-gundjatech-branco.svg', 'utf8');
        expect(headerLogoSvg).not.toContain('<rect');
    });

    it('Redirects & 404: redireciona artigo legado do blog (301) e inclui viewport na página 404', async () => {
        const redir = await app.request('https://gundjatech.com/a-importancia-de-um-site-profissional-para-empresas-de-medio-e-grande-porte');
        expect(redir.status).toBe(301);
        expect(redir.headers.get('location')).toBe('/blog/a-importancia-de-um-site-profissional-para-empresas-de-medio-e-grande-porte');

        const notFound = await app.request('https://gundjatech.com/rota-inexistente-xyz');
        expect(notFound.status).toBe(404);
        const html = await notFound.text();
        expect(html).toContain('<meta name="viewport"');
    });

    it('SEO & Observability: robots.txt protege rotas privadas e wrangler.jsonc habilita observability.traces', () => {
        const robots = fs.readFileSync('public/robots.txt', 'utf8');
        expect(robots).toContain('Disallow: /admin');
        expect(robots).toContain('Disallow: /portal');
        expect(robots).toContain('Disallow: /api/');
        expect(robots).toContain('Disallow: /uploads/');
        expect(robots).toContain('Sitemap: https://gundjatech.com/sitemap.xml');

        const wrangler = JSON.parse(fs.readFileSync('wrangler.jsonc', 'utf8'));
        expect(wrangler.observability?.enabled).toBe(true);
        expect(wrangler.observability?.traces?.enabled).toBe(true);
    });

    it('Dashboard Executivo: respeita ?period=90, remove data hardcoded e não carrega bundle morto gt-alpine.js', async () => {
        const adminSession = { id: 1, name: 'Super', email: 's@gundjatech.com', role: 'superadmin', is_active: true };
        const mockDb: any = {
            prepare: () => ({
                first: async () => ({ total: 5, active: 3, leads: 2, pending: 1, approved: 2, open_count: 1, open_val: 4000, paid_rev: 8000, pend_rev: 2000 }),
                all: async () => ({ results: [] }),
                bind: () => ({
                    first: async () => ({ total: 2 }),
                    all: async () => ({ results: [] })
                })
            })
        };
        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(adminSession) }
        } as any;
        const cookie = await makeCookie('sess_dash_p2');

        const res = await app.request('https://gundjatech.com/admin/dashboard?period=90', {
            headers: { Cookie: cookie }
        }, env);
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).not.toContain('22 out 2026 - 21 nov 2026');
        expect(html).toContain('Receita Recebida (90d)');
        expect(html).not.toContain('gt-alpine.js');
        expect(html).toContain('initMobileTableLabels');
    });

    it('Exportação Excel: neutraliza Excel Formula Injection (=, +, -, @) e sanitiza período inválido', async () => {
        const adminSession = { id: 1, name: 'Super', email: 's@gundjatech.com', role: 'superadmin', is_active: true };
        const mockDb: any = {
            prepare: (sql: string) => ({
                first: async () => ({ total: 1, active: 1, leads: 0, pending: 1, approved: 0, open_count: 0, open_val: 0, paid_rev: 0, pend_rev: 0 }),
                all: async () => {
                    const q = sql.toLowerCase();
                    if (q.includes('from service_requests')) {
                        return {
                            results: [{ id: 1, protocol: 'GNDJ-1', service_title: "=CMD|' /C calc'!A0", name: 'Atacante', company: 'Corp', email: 'a@b.com', status: 'new', created_at: '2026-12-01' }]
                        };
                    }
                    if (q.includes('from clients')) {
                        return {
                            results: [{ id: 1, name: 'Atacante', company: '+EVIL()', email: 'a@b.com', status: 'active', created_at: '2026-12-01' }]
                        };
                    }
                    return { results: [] };
                },
                bind: () => ({
                    first: async () => ({ total: 1 }),
                    all: async () => ({ results: [] })
                })
            })
        };
        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(adminSession) }
        } as any;
        const cookie = await makeCookie('sess_xls_p2');

        const res = await app.request('https://gundjatech.com/admin/relatorio/exportar?period=NaN', {
            headers: { Cookie: cookie }
        }, env);
        expect(res.status).toBe(200);
        const disp = res.headers.get('content-disposition') || '';
        expect(disp).not.toContain('NaN');
        expect(disp).toContain('30d');
        const body = await res.text();
        expect(body).toContain("'=CMD|");
        expect(body).toContain("'+EVIL()");
    });

    it('Portal do Cliente: formata domínios expirados corretamente (pt-BR, sem falso SSL Ativo) e traduz plataformas em Campanhas', async () => {
        const clientSession = { id: 10, name: 'Cliente', email: 'c@test.com', role: 'client', is_active: true };
        const mockDb: any = {
            prepare: (sql: string) => ({
                bind: () => ({
                    first: async () =>
                        sql.toLowerCase().includes('from clients')
                            ? { id: 1, user_id: 10, name: 'Cliente', company: 'Empresa', email: 'c@test.com', status: 'active', is_active: 1 }
                            : null,
                    all: async () => {
                        const q = sql.toLowerCase();
                        if (q.includes('from domains')) {
                            return { results: [{ id: 1, domain_name: 'expirado.com.br', registrar: 'Registro.br', expires_at: '2025-05-10', auto_renew: 0, status: 'expired' }] };
                        }
                        if (q.includes('from advertising_campaigns')) {
                            return { results: [{ id: 1, name: 'Busca SP', platform: 'google_ads', status: 'paused', budget: 2000, spent_amount: 950 }] };
                        }
                        return { results: [] };
                    }
                })
            })
        };
        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(clientSession) }
        } as any;
        const cookie = await makeCookie('sess_portal_p2');

        const domRes = await app.request('https://gundjatech.com/portal/dominios', { headers: { Cookie: cookie } }, env);
        expect(domRes.status).toBe(200);
        const domHtml = await domRes.text();
        expect(domHtml).toContain('10/05/2025');
        expect(domHtml).toContain('Expirado');
        expect(domHtml).toContain('SSL Inativo');
        expect(domHtml).not.toContain('SSL Ativo');
        expect(domHtml).not.toContain('gt-alpine.js');

        const campRes = await app.request('https://gundjatech.com/portal/campanhas', { headers: { Cookie: cookie } }, env);
        expect(campRes.status).toBe(200);
        const campHtml = await campRes.text();
        expect(campHtml).toContain('Google Ads');
        expect(campHtml).toContain('Pausada');
    });

    it('Identidade Visual Oficial & UX: elimina azul legado/petróleo no site público, unifica rodapé Angola, dock e links', async () => {
        const publicCssFiles = [
            'public/css/sinnapse.css',
            'public/css/sinnapse-criacao.css',
            'public/css/sinnapse-ciber.css',
            'public/css/sinnapse-interna.css',
            'public/css/sinnapse-cases.css',
            'public/css/sinnapse-servicos.css',
            'public/css/gt-auth.css'
        ];
        for (const rel of publicCssFiles) {
            const css = fs.readFileSync(rel, 'utf8');
            expect(css, `${rel} não deve conter azul elétrico legado #121AFF`).not.toMatch(/#121AFF|#0B10C9/i);
            expect(css, `${rel} não deve conter azul petróleo #063B5C/#16749A`).not.toMatch(/#063B5C|#16749A/i);
            if (rel.includes('sinnapse')) {
                expect(css, `${rel} não deve deixar .menu-mais a clicável quando fechado`).not.toContain('.menu-mais a{display:block!important;pointer-events:auto!important');
                expect(css, `${rel} deve bloquear cliques no .menu-mais fechado`).toContain('.menu-mais a{display:block!important;pointer-events:none!important');
                expect(css, `${rel} deve liberar cliques apenas no .menu-mais.on a`).toContain('.menu-mais.on a{pointer-events:auto!important}');
            }
        }

        const homeRes = await app.request('https://gundjatech.com/');
        expect(homeRes.status).toBe(200);
        const homeHtml = await homeRes.text();
        expect(homeHtml).toContain('<meta name="theme-color" content="#05060F">');
        expect(homeHtml).toContain('WhatsApp Angola +244 935 229 296');
        expect(homeHtml).toContain('© 2027 GundjaTech');
        expect(homeHtml).not.toContain('href="https://www.linkedin.com/" aria-label="LinkedIn"');
        expect(homeHtml).toContain('href="/solicitar-servico?servico=seo" data-servico="SEO"');
        expect(homeHtml).toContain('href="/solicitar-servico?servico=design" data-servico="Design"');
        expect(homeHtml).toContain('href="/solicitar-servico?servico=marketing-digital" data-servico="Marketing digital"');

        const aboutRes = await app.request('https://gundjatech.com/sobre');
        expect(aboutRes.status).toBe(200);
        const aboutHtml = await aboutRes.text();
        expect(aboutHtml).toContain('WhatsApp Angola +244 935 229 296');
        expect(aboutHtml).toMatch(/id="menu-mais"[\s\S]{0,600}\/negomil-erp/);

        const quoteRes = await app.request('https://gundjatech.com/solicitar-orcamento');
        expect(quoteRes.status).toBe(200);
        const quoteHtml = await quoteRes.text();
        expect(quoteHtml).not.toContain('#063B5C');
        expect(quoteHtml).not.toContain('#16749A');

        const loginRes = await app.request('https://gundjatech.com/login');
        expect(loginRes.status).toBe(200);
        const loginHtml = await loginRes.text();
        expect(loginHtml).toContain('/css/gt-auth.css?v=12');
        expect(loginHtml).not.toContain('#063B5C');
    });
});
