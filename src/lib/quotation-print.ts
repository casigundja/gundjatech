import { formatMoney, isNegomilErpContext, normalizeCurrency } from './erp';
import type { BankPaymentSettings } from './pix';

function esc(val: unknown): string {
    return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDatePtBr(raw?: string | null): string {
    if (!raw) return '—';
    const s = String(raw).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
        const [y, m, d] = s.slice(0, 10).split('-');
        return `${d}/${m}/${y}`;
    }
    const dt = new Date(s);
    if (Number.isNaN(dt.getTime())) return s;
    return dt.toLocaleDateString('pt-BR');
}

const STATUS_LABELS: Record<string, string> = {
    draft: 'Rascunho',
    sent: 'Aguardando Aprovação',
    approved: 'Aprovada',
    rejected: 'Em Revisão',
    expired: 'Expirada'
};

export interface PrintableQuotationOptions {
    quotation: any;
    items: Array<{ description: string; quantity?: number; unit_price?: number; total_price?: number }>;
    client?: any;
    bankSettings?: BankPaymentSettings | null;
    appUrl?: string;
    backHref: string;
}

/**
 * Renderiza a Proposta Comercial / Orçamento em layout executivo A4 pronto para "Imprimir / Salvar em PDF".
 * Alinhado à identidade oficial GundjaTech (Preto Profundo #05060F + Dourado Ouro #E4A318 + Branco #FFFFFF).
 */
export function renderPrintableQuotationHtml(opts: PrintableQuotationOptions): string {
    const { quotation, items, client, bankSettings, backHref } = opts;
    const appUrl = (opts.appUrl || 'https://gundjatech.com').replace(/\/+$/, '');
    const currency = normalizeCurrency(quotation?.currency || 'BRL');
    const refCode = String(quotation?.reference_code || `ORC-${quotation?.id || ''}`);
    const title = String(quotation?.title || 'Proposta Comercial GundjaTech');
    const statusLabel = STATUS_LABELS[String(quotation?.status || 'draft')] || String(quotation?.status || 'Proposta');
    const isErp = isNegomilErpContext({
        title: quotation?.title,
        description: quotation?.notes
    });

    const totalRaw = Number(quotation?.total_amount ?? 0);
    const discountRaw = Number(quotation?.discount_amount ?? 0);
    const finalRaw = Number(quotation?.final_amount ?? Math.max(0, totalRaw - discountRaw));

    const clientName = client?.company || client?.name || quotation?.company || quotation?.client_name || 'Cliente GundjaTech';
    const clientContact = client?.name && client?.company ? client.name : null;
    const clientEmail = client?.email || quotation?.client_email || '';
    const clientPhone = client?.phone || quotation?.client_phone || '';
    const clientDoc = client?.document || client?.tax_id || '';
    const portalApproveUrl = `${appUrl}/portal/orcamentos/${quotation?.id}`;

    const rowsHtml =
        items && items.length > 0
            ? items
                  .map((it, idx) => {
                      const qty = Number(it.quantity ?? 1) || 1;
                      const unit = Number(it.unit_price ?? 0);
                      const lineTotal = Number(it.total_price ?? qty * unit);
                      return `<tr>
                        <td class="num">${String(idx + 1).padStart(2, '0')}</td>
                        <td>${esc(it.description)}</td>
                        <td class="num">${qty}</td>
                        <td class="money">${esc(formatMoney(unit, currency))}</td>
                        <td class="money strong">${esc(formatMoney(lineTotal, currency))}</td>
                      </tr>`;
                  })
                  .join('\n')
            : `<tr>
                <td class="num">01</td>
                <td>${esc(title)}</td>
                <td class="num">1</td>
                <td class="money">${esc(formatMoney(totalRaw || finalRaw, currency))}</td>
                <td class="money strong">${esc(formatMoney(totalRaw || finalRaw, currency))}</td>
              </tr>`;

    const paymentBlockHtml =
        currency === 'AOA'
            ? `<div class="pay-box">
                 <h4>Dados para Pagamento em Kwanzas (Angola · AOA)</h4>
                 <div class="pay-grid">
                   <div><small>Banco</small><strong>${esc(bankSettings?.aoaBankName || 'A confirmar com coordenação Angola')}</strong></div>
                   <div><small>Titular</small><strong>${esc(bankSettings?.aoaHolder || 'GundjaTech / J. Gundja — Consultoria & TI')}</strong></div>
                   ${bankSettings?.aoaIban ? `<div class="full"><small>IBAN</small><strong class="mono">${esc(bankSettings.aoaIban)}</strong></div>` : ''}
                   ${bankSettings?.aoaMulticaixa ? `<div class="full"><small>Multicaixa Express</small><strong class="mono">${esc(bankSettings.aoaMulticaixa)}</strong></div>` : ''}
                 </div>
               </div>`
            : `<div class="pay-box">
                 <h4>Dados para Pagamento (${esc(currency)})</h4>
                 <div class="pay-grid">
                   <div><small>Beneficiário</small><strong>${esc(bankSettings?.pixHolder || 'GundjaTech Tecnologia')}</strong></div>
                   ${bankSettings?.pixKey ? `<div><small>Chave PIX</small><strong class="mono">${esc(bankSettings.pixKey)}</strong></div>` : ''}
                   ${bankSettings?.bankName ? `<div><small>Banco</small><strong>${esc(bankSettings.bankName)}</strong></div>` : ''}
                   ${bankSettings?.bankAgency || bankSettings?.bankAccount ? `<div><small>Agência / Conta</small><strong class="mono">${esc([bankSettings?.bankAgency, bankSettings?.bankAccount].filter(Boolean).join(' · '))}</strong></div>` : ''}
                 </div>
               </div>`;

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Proposta ${esc(refCode)} • ${esc(title)} | GundjaTech</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: #F1F3F8;
    color: #0B1020;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .toolbar {
    position: sticky;
    top: 0;
    z-index: 20;
    background: #05060F;
    color: #FFFFFF;
    padding: 12px 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px solid rgba(228,163,24,.32);
  }
  .toolbar a, .toolbar button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 16px;
    border-radius: 999px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    text-decoration: none;
    cursor: pointer;
    border: 1px solid rgba(255,255,255,.22);
    background: transparent;
    color: #FFFFFF;
  }
  .toolbar .btn-gold {
    background: #E4A318;
    border-color: #E4A318;
    color: #05060F;
    font-weight: 800;
  }
  .sheet {
    max-width: 820px;
    margin: 24px auto 40px;
    background: #FFFFFF;
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 18px 50px rgba(5,6,15,.12);
  }
  .hero {
    background: linear-gradient(135deg, #05060F 0%, #1C1304 100%);
    color: #FFFFFF;
    padding: 28px 34px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
    border-bottom: 3px solid #E4A318;
  }
  .hero img { height: 28px; width: auto; display: block; margin-bottom: 10px; }
  .hero-sub { font-size: 12px; color: #C9CCE0; line-height: 1.5; }
  .ref-box { text-align: right; }
  .ref-kicker { font-size: 10px; text-transform: uppercase; letter-spacing: .1em; color: #F5CA5C; font-weight: 800; }
  .ref-code { font-size: 20px; font-weight: 800; color: #FFFFFF; margin-top: 3px; font-family: ui-monospace, monospace; }
  .ref-badge {
    display: inline-block;
    margin-top: 8px;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgba(228,163,24,.18);
    border: 1px solid rgba(228,163,24,.55);
    color: #F5CA5C;
    font-size: 11px;
    font-weight: 700;
  }
  .body { padding: 28px 34px 34px; }
  .meta-grid {
    display: grid;
    grid-template-columns: 1.25fr 1fr;
    gap: 18px;
    padding-bottom: 20px;
    border-bottom: 1px solid #E4E8F2;
    margin-bottom: 22px;
  }
  .meta-box h3 { margin: 0 0 8px; font-size: 10.5px; text-transform: uppercase; letter-spacing: .08em; color: #5C3D04; }
  .meta-box p { margin: 0 0 4px; font-size: 13px; color: #0B1020; line-height: 1.45; }
  .meta-box .muted { color: #5A6175; font-size: 12px; }
  .prop-title { margin: 0 0 6px; font-size: 19px; font-weight: 800; color: #05060F; }
  .erp-pill {
    display: inline-block;
    margin-bottom: 14px;
    padding: 3px 10px;
    border-radius: 999px;
    background: #FDF4DA;
    border: 1px solid rgba(228,163,24,.5);
    color: #5C3D04;
    font-size: 11px;
    font-weight: 800;
  }
  table { width: 100%; border-collapse: collapse; margin: 14px 0 20px; font-size: 13px; }
  thead th {
    background: #F6F7FB;
    color: #5A6175;
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: .06em;
    text-align: left;
    padding: 10px 12px;
    border-top: 1px solid #E4E8F2;
    border-bottom: 1px solid #E4E8F2;
  }
  thead th.num, thead th.money { text-align: right; }
  tbody td { padding: 11px 12px; border-bottom: 1px solid #EEF1F7; vertical-align: top; }
  tbody td.num, tbody td.money { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  tbody td.strong { font-weight: 700; color: #05060F; }
  .totals {
    margin-left: auto;
    width: 300px;
    max-width: 100%;
    background: #F6F7FB;
    border: 1px solid #E4E8F2;
    border-radius: 12px;
    padding: 14px 16px;
  }
  .totals-row { display: flex; justify-content: space-between; font-size: 12.5px; color: #5A6175; margin-bottom: 6px; }
  .totals-final {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1.5px solid #E4E8F2;
    font-size: 16px;
    font-weight: 800;
    color: #05060F;
  }
  .totals-final span:last-child { color: #B87A0B; font-size: 19px; }
  .notes {
    margin-top: 22px;
    padding: 16px 18px;
    border-radius: 12px;
    background: #FAFAFC;
    border: 1px solid #E4E8F2;
  }
  .notes h4 { margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: .07em; color: #5C3D04; }
  .notes pre {
    margin: 0;
    white-space: pre-wrap;
    font-family: inherit;
    font-size: 12.5px;
    line-height: 1.6;
    color: #262C3F;
  }
  .pay-box {
    margin-top: 18px;
    padding: 16px 18px;
    border-radius: 12px;
    background: #FDF4DA;
    border: 1px solid rgba(228,163,24,.45);
  }
  .pay-box h4 { margin: 0 0 10px; font-size: 11px; text-transform: uppercase; letter-spacing: .07em; color: #5C3D04; }
  .pay-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 16px; }
  .pay-grid .full { grid-column: 1 / -1; }
  .pay-grid small { display: block; font-size: 10px; text-transform: uppercase; color: #7C5A16; font-weight: 700; }
  .pay-grid strong { font-size: 12.5px; color: #05060F; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .sign-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 28px;
    margin-top: 34px;
    padding-top: 18px;
    border-top: 1px solid #E4E8F2;
  }
  .sign-line { padding-top: 36px; border-bottom: 1px solid #0B1020; margin-bottom: 6px; }
  .sign-cap { font-size: 11.5px; color: #5A6175; }
  .foot {
    margin-top: 22px;
    font-size: 11px;
    color: #5A6175;
    display: flex;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }
  @media print {
    body { background: #FFFFFF; }
    .toolbar { display: none !important; }
    .sheet { margin: 0; box-shadow: none; border-radius: 0; max-width: 100%; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <a href="${esc(backHref)}">&larr; Voltar</a>
    <div style="display:flex;gap:10px;align-items:center;">
      <span style="font-size:12px;color:#C9CCE0;">Proposta ${esc(refCode)}</span>
      <button type="button" class="btn-gold" onclick="window.print()">Imprimir / Salvar PDF</button>
    </div>
  </div>

  <article class="sheet">
    <header class="hero">
      <div>
        <img src="/img/logo-gundjatech-branco.svg?v=4" alt="GundjaTech" />
        <div class="hero-sub">
          GundjaTech Engenharia Digital &amp; Tecnologia<br />
          contato@gundjatech.com · WhatsApp Angola +244 935 229 296 · Brasil +55 (19) 95324-8420
        </div>
      </div>
      <div class="ref-box">
        <div class="ref-kicker">Proposta Comercial</div>
        <div class="ref-code">${esc(refCode)}</div>
        <span class="ref-badge">${esc(statusLabel)}</span>
      </div>
    </header>

    <div class="body">
      <div class="meta-grid">
        <div class="meta-box">
          <h3>Preparada para</h3>
          <p><strong>${esc(clientName)}</strong></p>
          ${clientContact ? `<p class="muted">A/C: ${esc(clientContact)}</p>` : ''}
          ${clientDoc ? `<p class="muted">NIF / CNPJ: ${esc(clientDoc)}</p>` : ''}
          ${clientEmail ? `<p class="muted">${esc(clientEmail)}</p>` : ''}
          ${clientPhone ? `<p class="muted">${esc(clientPhone)}</p>` : ''}
        </div>
        <div class="meta-box">
          <h3>Dados da Proposta</h3>
          <p><strong>Emissão:</strong> ${esc(formatDatePtBr(quotation?.created_at))}</p>
          <p><strong>Validade:</strong> ${esc(formatDatePtBr(quotation?.expires_at))}</p>
          <p><strong>Moeda:</strong> ${esc(currency)}</p>
          <p class="muted">Aprovação online: ${esc(portalApproveUrl)}</p>
        </div>
      </div>

      <h1 class="prop-title">${esc(title)}</h1>
      ${isErp ? '<span class="erp-pill">Negomil ERP V7.1 · Faturação Eletrónica (Ref. FE/9/AGT/2025)</span>' : ''}

      <table>
        <thead>
          <tr>
            <th style="width:46px;">#</th>
            <th>Descrição do Item / Entregável</th>
            <th class="num" style="width:66px;">Qtd</th>
            <th class="money" style="width:130px;">Unitário</th>
            <th class="money" style="width:140px;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="totals">
        <div class="totals-row"><span>Subtotal</span><strong>${esc(formatMoney(totalRaw || finalRaw, currency))}</strong></div>
        ${discountRaw > 0 ? `<div class="totals-row"><span>Desconto comercial</span><strong>- ${esc(formatMoney(discountRaw, currency))}</strong></div>` : ''}
        <div class="totals-final">
          <span>Investimento Total</span>
          <span>${esc(formatMoney(finalRaw, currency))}</span>
        </div>
      </div>

      ${
          quotation?.notes
              ? `<section class="notes">
                   <h4>Escopo Técnico, Prazo &amp; Condições Comerciais</h4>
                   <pre>${esc(quotation.notes)}</pre>
                 </section>`
              : ''
      }

      ${paymentBlockHtml}

      <div class="sign-grid">
        <div>
          <div class="sign-line"></div>
          <div class="sign-cap"><strong>GundjaTech Engenharia Digital</strong><br />Diretoria Comercial &amp; Técnica</div>
        </div>
        <div>
          <div class="sign-line"></div>
          <div class="sign-cap"><strong>${esc(clientName)}</strong><br />De acordo / Aprovação do Cliente</div>
        </div>
      </div>

      <div class="foot">
        <span>Documento gerado eletronicamente em ${esc(formatDatePtBr(new Date().toISOString()))} · GundjaTech</span>
        <span>${esc(appUrl)}</span>
      </div>
    </div>
  </article>
</body>
</html>`;
}
