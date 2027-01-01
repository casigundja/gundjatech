# Regra Obrigatória de Identidade Visual • GundjaTech

Esta é uma regra **sempre ativa** para qualquer criação ou edição realizada neste projeto.

---

## ⚡ Diretiva Principal
Sempre que você criar, editar ou gerar qualquer layout, página web, landing page, componente de interface, CSS ou alteração visual no site da **GundjaTech**, você **DEVE seguir estritamente a identidade visual oficial do site** (referência oficial: **`https://gundjatech.com/servicos/criacao-de-sites`** / `public/css/sinnapse-criacao.css`) e consultar a skill **`gundjatech-site-design`**:

1. **Símbolo & Logotipo Oficial**:
   - Utilize sempre o símbolo **"G-Nexus"** (`public/img/simbolo-branco.svg`, `public/img/favicon.svg`).
   - **No cabeçalho público (`.topo-logo`), use SEMPRE `/img/logo-gundjatech-branco.svg?v=4`** (SVG **sem `<rect>` de fundo sólido**, para funcionar corretamente com `filter: brightness(0)` no cabeçalho claro e branco no cabeçalho escuro rolado).

2. **Paleta Oficial do Site Público (Preto Profundo + Dourado Ouro + Branco/Cinza Neutro)**:
   - **Preto Profundo**: `#000000` / `#05060F` (Heros escuros, cabeçalho rolado, seções `.escuro`, cabeçalho do chatbox e rodapé `#020311`).
   - **Dourado Ouro**: `#E4A318` (hover `#F5CA5C`) — Cor de ação, botões de CTA, destaques `<em>`, bordas ativas e acentos da marca.
   - **Bronze / Ouro Escuro**: `#B87A0B` / `#5C3D04` / `#2C1D02` — Gradientes quentes, rótulos sobre fundo claro e profundidade.
   - **Branco Puro & Cinza Neutro**: `#FFFFFF` e `#F6F7FB` — Fundos claros limpos, cards e superfícies editoriais (bordas `#E4E8F2`, realce suave `#FDF4DA`, texto `#0B1020` / `#5A6175`).
   - **Não aplicar azul petróleo (`#063B5C` / `#16749A` / `#E7F0F5`)** em páginas públicas do site, pois isso quebra a harmonia visual com `/servicos/criacao-de-sites` e a Home.

3. **Tipografia Padrão**:
   - Títulos / Display: **`Zalando Sans Expanded`** (`"ZSE"`).
   - Leitura densa, formulários e Chatbox: **`Plus Jakarta Sans`**, `system-ui, sans-serif`.

4. **Botões de Ação (CTAs) e Contraste**:
   - Botões principais dourados (`#E4A318` / `#F5CA5C`) devem usar texto escuro **`#05060F`** com peso `700`/`800` para contraste máximo.
   - Nunca usar texto branco sobre superfícies claras (`#FFFFFF` / `#F6F7FB`).

5. **Skills de Referência Técnica**:
   - Para criação/edição de layouts, páginas, componentes, shells e tokens CSS do site: consulte **`gundjatech-site-design`** (`.agents/skills/gundjatech-site-design/SKILL.md`).
   - Para diretrizes gerais de marca: **`gundjatech-brand-guidelines`**.

---

## 🧭 Regra Obrigatória de Comunicação e Transparência

Sempre que realizar qualquer alteração, correção, auditoria, migration ou deploy neste projeto, **explique claramente ao usuário em português**:

1. **O que está sendo feito / foi feito:** resumo objetivo das mudanças e arquivos tocados.
2. **O porquê das decisões e por que tal coisa é assim:** contexto técnico/arquitetural que justifica a escolha.
3. **O que a ação pode quebrar (efeitos colaterais):** dependências, impactos em fluxos existentes ou comportamentos que mudam.
4. **O que o usuário deve verificar:** checklist prático de validação manual ou operacional após a mudança.
