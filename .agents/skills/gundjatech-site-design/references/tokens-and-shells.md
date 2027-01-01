# Tokens CSS, Shells e Referências Técnicas • GundjaTech

## 1. Variáveis `:root` Oficiais do Site Público (`sinnapse-criacao.css`)

```css
:root {
  --azul: #E4A318;        /* Dourado Ouro principal (CTAs, acentos, foco) */
  --eletrico: #E4A318;    /* Dourado Ouro ativo */
  --marinho: #5C3D04;     /* Bronze / Ouro escuro */
  --ciano: #F5CA5C;       /* Dourado claro (hover, brilho, texto sobre preto) */
  --roxo-fundo: #2C1D02;  /* Fundo quente escuro (profundidade do Hero) */
  --preto: #05060F;       /* Preto profundo (seções escuras, cards dark, chat header) */
  --cinza: #F6F7FB;       /* Fundo claro neutro */
  --texto: #0B1020;       /* Texto principal sobre fundo claro */
  --suave: #5A6175;       /* Texto secundário sobre fundo claro */
  --borda: #E4E8F2;       /* Bordas sutis em fundos claros */
  --lilas: #FDF4DA;       /* Creme dourado suave (tags, ícones, realce) */
  --f: "ZSE", system-ui, sans-serif;
  --max: 1252px;
}
```

### Gradientes Aprovados para o Site Público
- **Hero Escuro:**
  `radial-gradient(65% 58% at 78% 18%, rgba(228,163,24,.24), transparent 65%), linear-gradient(160deg, #000000 0%, #05060F 65%, #1A1203 100%)`
- **Card / Barra de Destaque Escura:**
  `linear-gradient(135deg, #05060F 0%, #2C1D02 100%)` com borda `1px solid rgba(228,163,24,.38)`
- **CTA Dourado Principal:**
  `background: #E4A318; color: #05060F; font-weight: 800;` (hover: `#F5CA5C`)
- **Rodapé Institucional:**
  `#020311` com texto `#C9D3F5` e arcos do globo em `#E4A318 → #FFFFFF → #B87A0B`.

---

## 2. Shells Disponíveis em `src/views/public-blade-templates.ts`

| Helper | Base | Quando Usar |
| :--- | :--- | :--- |
| `renderPublicBladePage(key, user)` | Template estático completo | Páginas institucionais já existentes (`home`, `about`, `services`, `portfolio`, `ciberseguranca`, `operacao`, `criacao-de-sites`, `blog`, `case-*`) |
| `renderPublicLayoutShell(opts)` | `__layout_public__` (`sinnapse-interna.css`) | Páginas dinâmicas simples que precisam do header/footer padrão (`/solicitar-servico`, `/acompanhar-solicitacao`, `/solicitar-orcamento`) |
| `renderCiberStyleLayoutShell(opts)` | `ciberseguranca` (`sinnapse-ciber.css` + `ciber.0a4f78b3e0.js`) | Landing pages de serviço de alto impacto com Hero com curva, anéis giratórios, radar interativo, órbita, linha do tempo e abas (`/negomil-erp`) |
| `renderContactLayoutShell(opts)` | `contact` (`sinnapse-interna.css`) | Página de contato limpa com formulário integrado ao CRM e dock customizada (`/contato`) |

---

## 3. Folhas CSS Públicas & Cache-Busters

Sempre que editar qualquer uma das folhas abaixo, incremente o `?v=gt-mobN` em `src/views/public-blade-templates.ts`:
- `public/css/sinnapse.css` (Home)
- `public/css/sinnapse-criacao.css` (`/servicos/criacao-de-sites`, `/desenvolvimento-de-sites`, etc.)
- `public/css/sinnapse-ciber.css` (`/ciberseguranca`, `/negomil-erp`)
- `public/css/sinnapse-interna.css` (`/sobre`, `/contato`, `/solicitar-servico`, `/acompanhar-solicitacao`)
- `public/css/sinnapse-cases.css` (`/portfolio`, `/cases/*`)
- `public/css/sinnapse-servicos.css` (`/servicos`)

E quando editar o script global do chat:
- `public/jsm/campanha.1fe0f2564d.js` → incrementar `?v=gt-mobN` em `src/views/public-blade-templates.ts`.

---

## 4. Diferença entre Site Público vs Painel Admin / Portal

- **Site Público (`/` e todas as páginas públicas):** segue estritamente a paleta **Preto `#000`/`#05060F` + Dourado `#E4A318`/`#F5CA5C` + Branco `#FFFFFF`/`#F6F7FB`** (referência `/servicos/criacao-de-sites`).
- **Painel Admin (`/admin/*`) e Portal do Cliente (`/portal/*`):** possuem seu próprio design system em `public/css/gt-admin.css` e `public/css/gt-tailwind.css` (tema claro padrão com acentos da marca e modo escuro alternável; versões centralizadas em `src/lib/assets.ts`). Não misture as folhas CSS do site público com as do Admin/Portal.

---

## 5. Contactos Oficiais & Canais

- **Angola (Negomil ERP & Suporte TI):** WhatsApp `+244 935 229 296` (`https://wa.me/244935229296`), E-mail `josegundja@hotmail.com`, Base `Cacuaco / Vidrul — Luanda, Angola`.
- **Brasil & Internacional (Sites / Projetos Web):** WhatsApp `+55 (19) 95324-8420` (`https://wa.me/5519953248420`), E-mail `contato@gundjatech.com`.
