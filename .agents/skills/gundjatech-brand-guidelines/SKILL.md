---
name: gundjatech-brand-guidelines
description: >-
  MANDATORY brand reference skill for GundjaTech digital, marketing, and frontend assets.
  Aligned with the official GundjaTech website identity (https://gundjatech.com/servicos/criacao-de-sites):
  Deep Black #000000/#05060F, Golden Yellow #E4A318/#F5CA5C, Warm Bronze #5C3D04/#2C1D02,
  Pure White #FFFFFF, Neutral Gray #F6F7FB, and Soft Gold Cream #FDF4DA. For building or editing
  website layouts, pages, and components, also load gundjatech-site-design.
---

# GundjaTech • Diretrizes Oficiais de Identidade Visual

Este runbook define a identidade visual oficial da **GundjaTech** alinhada ao site em produção (`https://gundjatech.com/servicos/criacao-de-sites`).

Para procedimentos práticos de criação de páginas, shells HTML, chatbox e checklist de CSS no repositório, consulte também a skill **`gundjatech-site-design`** (`../gundjatech-site-design/SKILL.md`).

---

## 1. Pilares da Empresa e Posicionamento

A **GundjaTech** atua em tecnologia e engenharia digital para empresas em Angola, Brasil, Portugal e África do Sul:
1. **Criação de sites & plataformas sob medida** (alta performance, SEO técnico e conversão).
2. **Negomil ERP & Faturação Eletrónica (V7.1)** (consultoria, instalação, ativação de 9 módulos, formação e suporte técnico em Angola e remoto).
3. **Cibersegurança & Operação contínua** (GundjaTech Web Security, WAF, backups, hospedagem e domínios).
4. **Consultoria TI, Design & Tráfego Pago**.

**Conceito Visual**: Sofisticado, tecnológico e de alto contraste (**Preto Profundo + Dourado Ouro + Branco/Cinza Neutro**).

---

## 2. Tokens Oficiais de Cores (Site Público)

| Cor | Nome Técnico | HEX | Função de Uso |
| :--- | :--- | :--- | :--- |
| **Preto Profundo** | Deep Black | `#000000` / `#05060F` | Fundos escuros, Heros, cabeçalho rolado, seções `.escuro`, rodapé `#020311` |
| **Dourado Ouro** | Brand Gold | `#E4A318` | **Cor de Ação / CTA**: botões principais, destaques `<em>`, bordas ativas e acentos |
| **Dourado Brilho** | Light Gold | `#F5CA5C` | Hover de CTAs dourados, destaques luminosos sobre fundo escuro |
| **Bronze / Ouro Escuro** | Deep Gold | `#B87A0B` / `#5C3D04` / `#2C1D02` | Gradientes quentes no Hero, rótulos/tags sobre fundo claro |
| **Branco Puro** | Pure White | `#FFFFFF` | Textos sobre fundo escuro e cards claros |
| **Cinza Neutro** | Surface Light | `#F6F7FB` | Seções claras editoriais e fundo de listas (bordas `#E4E8F2`, texto `#0B1020` / `#5A6175`) |
| **Creme Dourado** | Soft Gold | `#FDF4DA` | Realce suave de badges e fundos de ícones |

```css
:root {
  --azul: #E4A318;
  --eletrico: #E4A318;
  --marinho: #5C3D04;
  --ciano: #F5CA5C;
  --roxo-fundo: #2C1D02;
  --preto: #05060F;
  --cinza: #F6F7FB;
  --texto: #0B1020;
  --suave: #5A6175;
  --borda: #E4E8F2;
  --lilas: #FDF4DA;
}
```

---

## 3. Logotipos Oficiais e Regras de Aplicação

O símbolo oficial da marca é o **"G-Nexus"** (`public/img/simbolo-branco.svg`, `public/img/favicon.svg`).

- **Cabeçalho do site público (`.topo-logo`):** usar **SEMPRE** `/img/logo-gundjatech-branco.svg?v=4` (SVG transparente, **sem `<rect>` de fundo sólido**), compatível com o `filter: brightness(0)` do cabeçalho claro.
- **Ícone de navegador / PWA:** `/img/favicon.svg?v=gt-icon4`.
- **Painel Admin & Portal (`/admin/*`, `/portal/*`):** mantêm seu design system dedicado em `public/css/gt-admin.css` e `public/css/gt-tailwind.css` (versionados em `src/lib/assets.ts`).
