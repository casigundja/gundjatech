---
name: gundjatech-site-design
description: >-
  MANDATORY skill whenever creating or modifying any layout, public page, landing page,
  section, UI component, CSS stylesheet, header, footer, modal, or chat widget in the
  GundjaTech project. Enforces the official GundjaTech public site visual identity
  (reference: https://gundjatech.com/servicos/criacao-de-sites — Deep Black #000000/#05060F,
  Golden Yellow #E4A318/#F5CA5C, Warm Bronze #5C3D04/#2C1D02, Pure White #FFFFFF,
  Neutral Light Gray #F6F7FB, Soft Gold Cream #FDF4DA), transparent header logo rules,
  minimalist editorial layout principles, and mandatory validation steps.
---

# GundjaTech • Skill Obrigatória de Layout & Identidade Visual

Use esta skill **antes** de criar qualquer página, seção, componente, landing page ou ajuste visual no projeto **GundjaTech**.

A referência visual oficial do site público é **`https://gundjatech.com/servicos/criacao-de-sites`** (`public/css/sinnapse-criacao.css`).

---

## 1. Paleta Oficial do Site Público (Obrigatória)

**NUNCA** introduza fundos azul petróleo (`#063B5C` / `#16749A` / `#E7F0F5`) em páginas do site público, cabeçalhos, rodapés, cards da Home ou chatbox — o site público segue estritamente **Preto + Dourado Ouro + Branco/Cinza Neutro**:

| Papel Visual | Token / HEX Oficial | Onde Usar |
| :--- | :--- | :--- |
| **Fundo Escuro Principal** | `#000000`, `#05060F`, `#020311` | Heros escuros, cabeçalho rolado (`rgba(0,0,0,.78)`), seções `.escuro`, rodapé, cabeçalho do chatbox |
| **Dourado Ouro (Ação / Marca)** | `#E4A318` (hover `#F5CA5C`) | CTAs principais, destaques `<em>`, bordas ativas, bolha enviada do chat, anéis/radars, ícones de destaque |
| **Bronze / Ouro Escuro** | `#B87A0B`, `#5C3D04`, `#2C1D02` | Gradientes quentes no Hero, rótulos/tags sobre fundo claro, sombras douradas e profundidade |
| **Superfícies Claras** | `#FFFFFF`, `#F6F7FB` | Fundo de páginas/seções claras, cards limpos, caixa do chatbox |
| **Realce Suave (Creme Dourado)** | `#FDF4DA` | Badges leves, fundo de ícones em cards claros, hover suave de chips |
| **Tipografia & Bordas Claras** | `#0B1020` (título), `#5A6175` (apoio), `#E4E8F2` (borda) | Textos de alto contraste e divisórias sutis sobre fundo claro |

> Para a lista completa de variáveis `:root`, snippets CSS e regras do Painel Admin/Portal (`/admin/*`, `/portal/*`), consulte [references/tokens-and-shells.md](./references/tokens-and-shells.md).

---

## 2. Regras Obrigatórias de Layout & Componentes

1. **Reaproveite os shells oficiais** de `src/views/public-blade-templates.ts` em vez de recriar `<head>`, `<header>`, `<footer>` ou `<nav class="dock">`:
   - Páginas no estilo editorial/interativo (Hero escuro + curva + seções alternadas + radar/órbita): `renderCiberStyleLayoutShell` (`sinnapse-ciber.css`).
   - Páginas institucionais/formulários limpos: `renderPublicLayoutShell` ou `renderContactLayoutShell` (`sinnapse-interna.css`).
2. **Logotipo no cabeçalho (REGRA CRÍTICA):**
   - Use **SEMPRE** `/img/logo-gundjatech-branco.svg?v=4` (SVG **sem `<rect>` de fundo sólido**).
   - Motivo: o cabeçalho claro aplica `filter: brightness(0)` no `<img>` do logo; qualquer `<rect>` sólido vira um bloco preto chapado.
3. **Tipografia:**
   - **Títulos e Display:** `"ZSE"` (`Zalando Sans Expanded`).
   - **Textos densos, formulários e Chatbox:** `"Plus Jakarta Sans", system-ui, -apple-system, sans-serif` (evita texto esticado/cortado em campos estreitos).
4. **Contraste obrigatório (WCAG):**
   - Botão dourado (`#E4A318` / `#F5CA5C`) → texto **escuro `#05060F`** com peso `700`/`800`.
   - Superfície clara (`#FFFFFF` / `#F6F7FB`) → texto **`#0B1020`** (nunca texto branco!).
   - Superfície escura (`#000` / `#05060F`) → texto **`#FFFFFF`** / `#D4D8E8` e acentos `#E4A318` / `#F5CA5C`.
5. **Minimalismo e clareza (anti-poluição):**
   - Evite repetir os mesmos canais/informações em 2 seções seguidas da mesma página.
   - Evite empilhar dezenas de badges/pills desnecessários acima da dobra.
   - Prefira 2–3 blocos limpos e bem espaçados a páginas sobrecarregadas.
6. **Personalização de contexto (modais, chatbox e links):**
   - Ao reutilizar um shell (ex.: `renderCiberStyleLayoutShell`), **sempre** substitua `title`, `description`, `canonicalPath`, `bodyTema`, `chatInviteText`, `dockHtml`, `cadastroModalHtml` e `janelaModalHtml` para não vazar textos de outra página.
7. **Cache-busting obrigatório:**
   - Ao alterar `public/css/sinnapse*.css` ou `public/jsm/*.js`, incremente o query param `?v=gt-mobN` em `src/views/public-blade-templates.ts`.
   - Ao alterar `public/css/gt-admin.css` ou `gt-tailwind.css`, incremente a versão em `src/lib/assets.ts`.

---

## 3. Procedimento Padrão ao Criar ou Alterar uma Página

1. **Inspecione primeiro:** abra a página de referência mais próxima (`sinnapse-criacao.css`, `sinnapse-ciber.css` ou `sinnapse-interna.css`) antes de escrever CSS novo.
2. **Crie/edite de forma modular:** prefira uma view dedicada em `src/views/<pagina>.tsx` usando um dos shells de `src/views/public-blade-templates.ts`.
3. **Verifique o checklist visual:**
   - Paleta estritamente `#000`/`#05060F` + `#E4A318`/`#F5CA5C`/`#B87A0B` + `#FFFFFF`/`#F6F7FB`/`#FDF4DA`?
   - Logo do cabeçalho sem `<rect>` (`/img/logo-gundjatech-branco.svg`)?
   - Contraste legível em todos os botões, pills e inputs (desktop e mobile `<= 760px`)?
   - Sem textos vazados de outros templates nos modais, chatbox ou metadados SEO?
   - Sem repetição excessiva de cards/blocos?
4. **Valide antes de finalizar (Windows PowerShell):**
   ```powershell
   npm run worker:typecheck; if ($LASTEXITCODE -eq 0) { npm test }
   ```
5. **Se alterou JS estático (`public/jsm/*.js`), valide sintaxe:**
   ```powershell
   node --check public/jsm/campanha.1fe0f2564d.js
   ```
