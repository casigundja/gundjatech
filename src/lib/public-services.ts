export interface PublicServiceRecord {
    id: number;
    name: string;
    slug?: string | null;
    category?: string | null;
    description?: string | null;
    base_price?: number | null;
    is_active?: number | null;
}

function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatPriceBRL(amount?: number | null): string | null {
    const num = Number(amount || 0);
    if (!Number.isFinite(num) || num <= 0) return null;
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num);
}

function pickServiceVideo(service: PublicServiceRecord, index: number): string {
    const key = `${service.category || ''} ${service.slug || ''} ${service.name || ''}`.toLowerCase();
    if (key.includes('tráfego') || key.includes('trafego') || key.includes('ads') || key.includes('marketing')) {
        return '/video/sinnapse-marketing-digital.mp4';
    }
    if (key.includes('domínio') || key.includes('dominio') || key.includes('dns') || key.includes('segur') || key.includes('ciber')) {
        return '/video/blur.mp4';
    }
    if (key.includes('opera') || key.includes('hosped') || key.includes('manuten')) {
        return '/video/sinnapse-operacao-de-sites.mp4';
    }
    if (key.includes('design') || key.includes('landing') || key.includes('marca')) {
        return '/video/sinnapse-design.mp4';
    }
    const fallbackVideos = [
        '/video/projeto-ccaa.mp4',
        '/video/sinnapse-design.mp4',
        '/video/sinnapse-operacao-de-sites.mp4',
        '/video/blur.mp4',
        '/video/sinnapse-marketing-digital.mp4'
    ];
    return fallbackVideos[index % fallbackVideos.length];
}

function buildServiceRequestUrl(service: PublicServiceRecord): string {
    if (String(service.slug || '').trim().toLowerCase() === 'negomil-erp') {
        return '/negomil-erp';
    }
    const param = encodeURIComponent(service.slug || service.name || String(service.id));
    return `/solicitar-servico?servico=${param}`;
}

export async function getActivePublicServices(db?: D1Database | null): Promise<PublicServiceRecord[]> {
    if (!db) return [];
    try {
        const res = await db.prepare(
            `SELECT id, name, slug, category, description, base_price, is_active
             FROM services
             WHERE is_active = 1
             ORDER BY id ASC`
        ).all<PublicServiceRecord>();
        return (res?.results || []).filter((s) => Boolean(s && s.name));
    } catch {
        return [];
    }
}

export function renderHomeServicesSectionHtml(services: PublicServiceRecord[]): string {
    const cardsHtml = services
        .map((service, idx) => {
            const name = escapeHtml(service.name);
            const category = escapeHtml(service.category || 'Serviço GundjaTech');
            const description = escapeHtml(
                service.description || 'Solução sob medida desenvolvida pela equipe especializada da GundjaTech.'
            );
            const priceText = formatPriceBRL(service.base_price);
            const href = buildServiceRequestUrl(service);
            const num = String(idx + 1).padStart(2, '0');

            return `<a class="gt-dyn-sv-card" href="${href}">
        <div class="gt-dyn-sv-top">
          <span class="gt-dyn-sv-cat">${category}</span>
          <span class="gt-dyn-sv-num">${num}</span>
        </div>
        <h3>${name}</h3>
        <p>${description}</p>
        <div class="gt-dyn-sv-foot">
          ${priceText ? `<span class="gt-dyn-sv-price">A partir de <b>${escapeHtml(priceText)}</b></span>` : `<span class="gt-dyn-sv-price">Sob consulta</span>`}
          <span class="gt-dyn-sv-cta">Solicitar <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" width="15" height="15" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11"/></svg></span>
        </div>
      </a>`;
        })
        .join('\n');

    return `<section class="sv" id="servicos" aria-labelledby="servicos-titulo">
  <style>
    .gt-dyn-sv-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:24px}
    .gt-dyn-sv-card{position:relative;display:flex;flex-direction:column;gap:14px;padding:26px;border-radius:20px;background:linear-gradient(155deg,#094970 0%,#063B5C 65%,#042840 100%);border:1px solid rgba(22,116,154,.45);color:#FFFFFF;text-decoration:none;transition:transform .22s ease,border-color .22s ease,box-shadow .22s ease;min-height:240px}
    .gt-dyn-sv-card:hover{transform:translateY(-4px);border-color:#F2C230;box-shadow:0 18px 36px rgba(4,24,40,.42)}
    .gt-dyn-sv-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .gt-dyn-sv-cat{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;background:rgba(242,194,48,.14);border:1px solid rgba(242,194,48,.35);color:#F2C230;font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase}
    .gt-dyn-sv-num{font-size:12px;font-weight:800;color:rgba(231,240,245,.45)}
    .gt-dyn-sv-card h3{margin:0;font-size:20px;line-height:1.25;font-weight:800;color:#FFFFFF}
    .gt-dyn-sv-card p{margin:0;font-size:14px;line-height:1.55;color:#E7F0F5;opacity:.9;flex:1}
    .gt-dyn-sv-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:14px;border-top:1px solid rgba(231,240,245,.12);margin-top:auto}
    .gt-dyn-sv-price{font-size:12px;color:#E7F0F5;opacity:.85}
    .gt-dyn-sv-price b{color:#F2C230;font-weight:800}
    .gt-dyn-sv-cta{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:800;color:#F2C230}
    .gt-dyn-sv-all{background:linear-gradient(135deg,#F2C230 0%,#E0B020 100%);border-color:#F2C230;color:#063B5C;justify-content:space-between}
    .gt-dyn-sv-all h3,.gt-dyn-sv-all p,.gt-dyn-sv-all .gt-dyn-sv-cta{color:#063B5C}
    .gt-dyn-sv-all .gt-dyn-sv-cat{background:rgba(6,59,92,.12);border-color:rgba(6,59,92,.25);color:#063B5C}
    .gt-dyn-sv-all .gt-dyn-sv-foot{border-top-color:rgba(6,59,92,.18)}
    @media (max-width:1024px){.gt-dyn-sv-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media (max-width:640px){.gt-dyn-sv-grid{grid-template-columns:1fr;gap:14px}.gt-dyn-sv-card{padding:20px;min-height:auto}}
  </style>
  <div class="container">
    <h2 id="servicos-titulo" class="sv-kicker">Serviços</h2>
    <div class="gt-dyn-sv-grid">
${cardsHtml}
      <a class="gt-dyn-sv-card gt-dyn-sv-all" href="/servicos">
        <div class="gt-dyn-sv-top">
          <span class="gt-dyn-sv-cat">Catálogo Completo</span>
          <span class="gt-dyn-sv-num" style="color:rgba(6,59,92,.6)">+${services.length}</span>
        </div>
        <h3>Conheça todos os serviços</h3>
        <p>Veja detalhes, escopo e solicite um orçamento personalizado para o momento da sua empresa.</p>
        <div class="gt-dyn-sv-foot">
          <span class="gt-dyn-sv-price" style="color:#063B5C;opacity:.85">Atendimento especializado</span>
          <span class="gt-dyn-sv-cta">Explorar catálogo <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" width="15" height="15" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11"/></svg></span>
        </div>
      </a>
    </div>
  </div>
</section>`;
}

export function renderServicesCatalogSectionHtml(services: PublicServiceRecord[]): string {
    const rowsHtml = services
        .map((service, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            const isFirst = idx === 0;
            return `<button type="button" class="s3-row${isFirst ? ' ativo' : ''}" data-i="${idx}" aria-pressed="${isFirst ? 'true' : 'false'}">
        <span class="s3-n">${num}</span><span class="s3-nome">${escapeHtml(service.name)}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>
      </button>`;
        })
        .join('');

    const videosHtml = services
        .map((service, idx) => {
            const videoSrc = pickServiceVideo(service, idx);
            const isFirst = idx === 0;
            return `<video class="${isFirst ? 'ativo' : ''}" src="${videoSrc}" muted loop playsinline preload="${isFirst ? 'auto' : 'none'}" aria-hidden="true"></video>`;
        })
        .join('');

    const dados = services.map((service) => {
        const priceText = formatPriceBRL(service.base_price);
        const category = String(service.category || 'Solução GundjaTech').trim();
        const desc = String(
            service.description || 'Solução profissional desenvolvida sob medida pela equipe da GundjaTech.'
        ).trim();
        const itens: string[] = [
            `Categoria: ${category}`,
            priceText ? `Investimento base: a partir de ${priceText}` : 'Investimento sob medida conforme escopo',
            'Acompanhamento completo pelo Portal do Cliente'
        ];
        return {
            tag: category,
            desc,
            itens,
            link: buildServiceRequestUrl(service),
            cta: `Solicitar ${service.name}`
        };
    });

    const first = dados[0];
    const safeJson = JSON.stringify(dados).replace(/<\//g, '<\\/');

    return `<section class="s3-indice js-sem-dock" id="servicos-lista" aria-labelledby="s3-ind-tit">
  <div class="container s3-indice-grid js-s3">
    <div class="s3-lista">
      <h2 id="s3-ind-tit" class="s3-kicker s3-kicker-cinza">Escolha um serviço</h2>
      ${rowsHtml}
    </div>
    <div class="s3-detalhe">
      <div class="s3-janela">
        ${videosHtml}
        <div class="s3-janela-sombra"></div>
        <span class="s3-tag js-s3-tag">${escapeHtml(first.tag)}</span>
        <div class="s3-grade" aria-hidden="true">
          <i class="c2"></i><i></i><i></i><i></i><i class="alta"></i><i class="c2"></i>
        </div>
      </div>
      <p class="s3-desc js-s3-desc">${escapeHtml(first.desc)}</p>
      <ul class="s3-itens js-s3-itens">${first.itens.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
      <a class="btn s3-cta js-s3-cta" href="${escapeHtml(first.link)}">${escapeHtml(first.cta)} <svg><use href="#i-seta"/></svg></a>
    </div>
  </div>
  <script type="application/json" id="s3-dados">${safeJson}</script>
</section>`;
}
