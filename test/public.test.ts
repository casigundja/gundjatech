import { describe, it, expect } from 'vitest';
import app from '../src/index';

describe('Fase 4 - Módulo 1: Website Público & Landing Pages (Estrutura Original GundjaTech)', () => {
    it('deve renderizar a Home page (GET /) com branding oficial GundjaTech e Cérebro 3D', async () => {
        const res = await app.request('/');
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('GundjaTech');
        expect(html).toContain('Ideias');
        expect(html).toContain('conectadas');
        expect(html).toContain('cerebro.63667b0ddd.js');
    });

    it('deve renderizar a listagem de Serviços (GET /servicos)', async () => {
        const res = await app.request('/servicos');
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('Serviços');
        expect(html).toContain('sinnapse-servicos.css');
    });

    it('deve renderizar a página de Portfólio (GET /portfolio)', async () => {
        const res = await app.request('/portfolio');
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('KLASSE');
        expect(html).toContain('sinnapse-cases.css');
    });

    it('deve renderizar o case detalhado (GET /cases/klasse)', async () => {
        const res = await app.request('/cases/klasse');
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('KLASSE');
        expect(html).toContain('Gestão Escolar');
    });

    it('deve renderizar a página de Blog (GET /blog)', async () => {
        const res = await app.request('/blog');
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('Blog');
        expect(html).toContain('GundjaTech');
    });

    it('deve renderizar um artigo de blog individual (GET /blog/:slug)', async () => {
        const res = await app.request('/blog/conteudo-tecnico-atraia-e-converta-clientes-com-expertise');
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('GundjaTech');
    });

    it('deve renderizar a página de Contato (GET /contato) na Paleta 3 com canais Angola + Brasil, assunto e FAQ', async () => {
        const res = await app.request('/contato');
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('GundjaTech');
        expect(html).toContain('pg-contato-gt');
        expect(html).toContain('95324-8420');
        expect(html).toContain('+244 935 229 296');
        expect(html).toContain('josegundja@hotmail.com');
        expect(html).toContain('Cacuaco / Vidrul');
        expect(html).toContain('name="assunto"');
        expect(html).toContain('Negomil ERP');
        expect(html).toContain('/acompanhar-solicitacao');
        expect(html).toContain('id="faq-contato"');
        expect(html).not.toContain('20 de novembro de 2026');

        const sentRes = await app.request('/contato?status=sent&protocol=GT-20270101-TEST1234');
        expect(sentRes.status).toBe(200);
        const sentHtml = await sentRes.text();
        expect(sentHtml).toContain('GT-20270101-TEST1234');
        expect(sentHtml).toContain('/acompanhar-solicitacao?protocol=GT-20270101-TEST1234');
    });

    it('deve renderizar landing page Sinnapse SEO (GET /criacao-de-sites)', async () => {
        const res = await app.request('/criacao-de-sites');
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('Criação de sites');
        expect(html).toContain('OneFlow');
    });

    it('deve renderizar landing page regional (GET /criacao-de-sites-alphaville)', async () => {
        const res = await app.request('/criacao-de-sites-alphaville');
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('Alphaville');
    });

    it('deve fornecer sitemap.xml com Content-Type XML correto', async () => {
        const res = await app.request('/sitemap.xml');
        expect(res.status).toBe(200);
        expect(res.headers.get('content-type')).toContain('application/xml');
        const text = await res.text();
        expect(text).toContain('<urlset');
        expect(text).toContain('https://gundjatech.com/criacao-de-sites');
    });

    it('deve fornecer feed.xml com Content-Type XML correto', async () => {
        const res = await app.request('/feed.xml');
        expect(res.status).toBe(200);
        expect(res.headers.get('content-type')).toContain('application/xml');
        const text = await res.text();
        expect(text).toContain('<rss version="2.0">');
    });

    it('deve aplicar redirects 301 para barra final, URLs legadas do blog, /about e /favicon.png', async () => {
        const trailing = await app.request('https://gundjatech.com/servicos/');
        expect(trailing.status).toBe(301);
        expect(trailing.headers.get('location')).toBe('https://gundjatech.com/servicos');

        const legacyBlog = await app.request('https://gundjatech.com/entenda-o-que-e-aplicacao-web');
        expect(legacyBlog.status).toBe(301);
        expect(legacyBlog.headers.get('location')).toBe('/blog/entenda-o-que-e-aplicacao-web');

        const about = await app.request('https://gundjatech.com/about');
        expect(about.status).toBe(301);
        expect(about.headers.get('location')).toBe('/sobre');

        const fav = await app.request('https://gundjatech.com/favicon.png');
        expect(fav.status).toBe(301);
        expect(fav.headers.get('location')).toBe('/img/favicon.svg');
    });

    it('deve servir ads.txt, app-ads.txt, /.well-known/security.txt e /cases/rachi', async () => {
        const ads = await app.request('/ads.txt');
        expect(ads.status).toBe(200);
        expect(await ads.text()).toContain('gundjatech.com');

        const appAds = await app.request('/app-ads.txt');
        expect(appAds.status).toBe(200);

        const sec = await app.request('/.well-known/security.txt');
        expect(sec.status).toBe(200);
        expect(await sec.text()).toContain('contato@gundjatech.com');

        const rachi = await app.request('/cases/rachi');
        expect(rachi.status).toBe(200);
        expect(await rachi.text()).toContain('RACHI');
    });

    it('deve manter o bento grid editorial original na Home (/) e sincronizar serviços ativos do banco D1 em /servicos', async () => {
        const mockDb = {
            prepare: (sql: string) => ({
                all: async () => ({
                    results: sql.includes('FROM services')
                        ? [
                            {
                                id: 10,
                                name: 'Loja Virtual & E-commerce Pro',
                                slug: 'loja-virtual-pro',
                                category: 'E-Commerce',
                                description: 'Checkout transparente e gestão de estoque sincronizados.',
                                base_price: 6500,
                                is_active: 1
                            }
                        ]
                        : []
                }),
                first: async () => null,
                bind: () => ({ all: async () => ({ results: [] }), first: async () => null })
            })
        } as any;

        const homeRes = await app.request('/', { method: 'GET' }, { DB: mockDb } as any);
        expect(homeRes.status).toBe(200);
        const homeHtml = await homeRes.text();
        expect(homeHtml).toContain('class="s2 js-sv"');
        expect(homeHtml).not.toContain('gt-dyn-sv-grid');

        const servRes = await app.request('/servicos', { method: 'GET' }, { DB: mockDb } as any);
        expect(servRes.status).toBe(200);
        const servHtml = await servRes.text();
        expect(servHtml).toContain('Loja Virtual &amp; E-commerce Pro');
        expect(servHtml).toContain('id="s3-dados"');
        expect(servHtml).toContain('/solicitar-servico?servico=loja-virtual-pro');
    });
});
