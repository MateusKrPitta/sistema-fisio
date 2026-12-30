# FisMovie — Guia Oficial de Regras & Padrões de UI (`DESIGN_SYSTEM.md`)

> **Objetivo:** Garantir consistência visual, acessibilidade (Light + Dark), previsibilidade de interação e qualidade de código em todas as telas, modais, formulários e componentes novos ou refatorados do `sistema-fisio`.

---

## 1. Cores & Tema (Light / Dark Mode)

Toda interface deve funcionar com contraste WCAG AA (`>= 4.5:1`) tanto no tema claro quanto no tema escuro (`dark:` via `@custom-variant dark (&:is(.dark *))`).

### Escala Neutra (Obrigatório usar `slate`)
- **Proibido** usar `gray-*`, `zinc-*` ou `neutral-*`. Use exclusivamente a escala `slate`.
- **Fundos (Surfaces):**
  - Fundo da página: `bg-slate-50 dark:bg-slate-950`
  - Cards e modais: `bg-white dark:bg-slate-900`
  - Sub-cards / inputs / cabeçalhos de tabela: `bg-slate-50/80 dark:bg-slate-950/90` ou `dark:bg-slate-800/60`
  - Rodapé de modais/formulários: `bg-slate-50/70 dark:bg-slate-950/50`
- **Bordas:**
  - Padrão de cards/modais: `border-slate-200/90 dark:border-slate-800`
  - Divisores internos: `border-slate-100 dark:border-slate-800/80`
  - Inputs: `border-slate-200 dark:border-slate-700/80` (hover: `hover:border-slate-300 dark:hover:border-slate-600`)
- **Textos (Regra de Contraste no Dark Mode):**
  - Primário (títulos, nomes, valores): `text-slate-900 dark:text-slate-100`
  - Secundário principal (dados de tabela, labels): `text-slate-600 dark:text-slate-300` ou `text-slate-700 dark:text-slate-200`
  - Metadados / subtítulos discretos: `text-slate-500 dark:text-slate-400`
  - **Proibido** usar `text-slate-500`/`600`/`700` sem variante `dark:text-*`, e **evitar `dark:text-slate-500`** em textos legíveis (contraste insuficiente sobre `bg-slate-900`).
  - **Exceção controlada para `bg-white` fixo:** apenas QR Codes (PIX/WhatsApp) e canvas de assinatura digital (que exigem contraste preto-no-branco para leitura/impressão).

### Paleta Semântica
| Papel | Light | Dark | Uso |
| :--- | :--- | :--- | :--- |
| **Primária (Ação)** | `blue-600` (hover `blue-700`) | `blue-600` / destaque `cyan-400` | Botões principais, links ativos, foco |
| **Sucesso / Confirmado** | `emerald-600` / `emerald-50` | `emerald-400` / `emerald-950/40` | Concluído, baixado, assinatura ok, WhatsApp |
| **Atenção / Pendente** | `amber-600` / `amber-50` | `amber-400` / `amber-950/40` | Evolução pendente, avisos |
| **Erro / Destrutivo** | `rose-600` / `rose-50` | `rose-400` / `rose-950/40` | **Padronizar em `rose-*`** (evitar misturar `red-*` e `rose-*`) |
| **Destaque Secundário** | `indigo-600` / `purple-600` | `indigo-400` / `purple-400` | IA Copilot, lateralidade esquerda, categorias |

---

## 2. Tipografia & Fontes

Configuradas em `src/app/layout.tsx`:
- **Sans (interface):** `Geist` (`font-sans`)
- **Mono (dados tabulares e códigos):** `Geist_Mono` (`font-mono`) — **obrigatório** em CPF, telefone, horários (`14:00`), datas em tabela, valores monetários (`tabular-nums`), IDs e chaves PIX.

### Hierarquia de Tamanhos e Pesos
| Elemento | Classes Padrão |
| :--- | :--- |
| Título de página (`Header`) | `text-lg sm:text-xl font-bold tracking-tight` |
| Título de seção / modal | `text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100` |
| Título de card interno | `text-[13px] sm:text-sm font-semibold` |
| Corpo / textos de apoio | `text-xs sm:text-[13px] font-normal` |
| Labels de formulário | `text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5` *(Sentence case — sem `uppercase`)* |
| Cabeçalho de tabela (`thead`) | `text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300` |
| Badges / Chips | `text-[10px] sm:text-[11px] font-semibold` |
| Números de KPI | `text-2xl sm:text-3xl font-extrabold tabular-nums` |

> **Regra de peso:** Reservar `font-extrabold` apenas para grandes números de KPI e evitar `font-black` (`900`) em rótulos, títulos pequenos e botões.

---

## 3. Espaçamento, Layout, Bordas & Sombras

### Contêiner de Página (`<main>`)
- **Páginas de dashboard/listas/formulários largos:** `flex-1 p-4 sm:p-6 md:p-8 pb-20 overflow-y-auto` com wrapper interno `w-full` (ou `max-w-7xl mx-auto w-full`).
- **Páginas focadas (ex.: perfil, preenchimento de avaliação):** wrapper interno `max-w-4xl mx-auto w-full` ou `max-w-5xl mx-auto w-full`.
- **Proibido** combinar `max-w-4xl max-w-full` no mesmo elemento (`max-w-full` anula o limite).

### Escala de Border Radius (Padronizada)
- **Cards principais e Modais:** `rounded-2xl` *(evitar misturar `rounded-3xl` e `rounded-2xl` na mesma tela)*
- **Sub-cards internos / alertas / banners:** `rounded-xl`
- **Inputs, Selects, Botões padrão (`h-9`):** `rounded-lg`
- **Mini-badges / chips / ícones pequenos:** `rounded-md` ou `rounded-full` (status pills)

### Sombras
- Cards de conteúdo: `shadow-xs` (ou `shadow-sm`)
- Botões primários / controles: `shadow-2xs`
- Modais, Drawers e Dropdowns: `shadow-2xl`

---

## 4. Formulários, Campos & Validação

### Padrão de Inputs
- **Altura única:** `h-9` (`36px`) em inputs de texto, data, hora, número, `CustomSelect` (`size="md"`) e `CurrencyInput`.
- **Classe base de `<input>`:**
  ```tsx
  "w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg px-3 py-1.5 text-[13px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
  ```
- **Labels:** Sentence case (`Nome completo`), sem `uppercase tracking-wider`, com asterisco `<span className="text-rose-500">*</span>` apenas nos campos realmente obrigatórios.
- **Grade proporcional:** Usar `grid-cols-1 sm:grid-cols-12 gap-3` para distribuir campos conforme o tamanho real do dado (ex.: Nome `col-span-7`, Fisioterapeuta `col-span-5`, Valor `col-span-4`) — nunca esticar campos curtos (CPF, Data, Valor) em largura total.
- **Componentes obrigatórios:**
  - Sempre usar `<CustomSelect />` — **nunca `<select>` nativo** do navegador.
  - Sempre usar `<CurrencyInput />` para valores em `R$`.

### Regras de Validação e Obrigatoriedade
1. **Todo campo marcado com `*` deve ser validado de fato** (não confiar apenas em `required` do HTML, especialmente em modais sem `<form>` ou campos com `<CustomSelect />`).
2. **Botão `Salvar` / `Enviar` sempre desabilitado quando inválido:**
   - `disabled={saving || !isFormValid}`
   - Estilo obrigatório: `disabled:opacity-45 disabled:cursor-not-allowed`
   - Sempre incluir `title` explicando o que falta quando desabilitado.
3. **Validação de formato mínimo:**
   - CPF obrigatório: exatamente **11 dígitos numéricos**.
   - Telefone obrigatório: mínimo **10 dígitos numéricos** (DDD + número).
   - E-mail obrigatório: conter `@` e domínio válido.
   - Valores monetários obrigatórios em lançamentos/faturas: `> 0`.
4. **Feedback inline:** em formulários de edição, campos obrigatórios vazios/inválidos devem exibir borda `border-rose-500/80` e mensagem curta (`text-[10px] text-rose-500 dark:text-rose-400`).
5. **Regra crítica para `sr-only`:** Todo `<input className="sr-only">` (radio/checkbox/switch) **DEVE** estar dentro de um `<label>` com classe `relative`, para nunca deslocar o scroll de um modal ao receber foco.

---

## 5. Botões & Navegação

- **Voltar:** Sempre usar o componente oficial `<BackButton href="..." label="..." />` ou `<BackButton onClick={...} label="..." />` (`src/components/back-button.tsx`). Nunca criar links soltos de texto `← Voltar`.
- **Atributo `type`:** Todo `<button>` que não envia formulário **deve** ter `type="button"`.
- **Cursor:** Todos os botões interativos devem incluir `cursor-pointer` e `disabled:cursor-not-allowed`.
- **Hierarquia:**
  - **Primário:** `h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium` (apenas **1 ação principal** por bloco/rodapé).
  - **Secundário:** `h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[13px] font-medium`.
  - **Destrutivo:** `h-9 px-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100`.
  - **Ação de ícone (tabela/modal):** `p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800`, sempre com `title` e `aria-label`.

---

## 6. Tabelas

- **Container:** `bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-clip`
- **Cabeçalho (`thead`):**
  `bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300`
- **Linhas (`tbody`):**
  `divide-y divide-slate-100 dark:divide-slate-800`
  Hover: `hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors`
- **Células:**
  - Nome/título principal: `font-semibold text-slate-900 dark:text-slate-100`
  - Demais colunas de dados: `text-slate-700 dark:text-slate-200` ou `text-slate-600 dark:text-slate-300`
  - Datas, telefones, CPF, valores: `font-mono tabular-nums`
- **Mobile:** Em tabelas com 4+ colunas, oferecer cards mobile (`md:hidden`) com suporte completo a `dark:bg-slate-900 dark:border-slate-800`.
- **Empty state & Paginação:** Ambos devem ter classes `dark:` completas.

---

## 7. Modais & Drawers Laterais

### Matriz de Decisão: Drawer Lateral vs. Modal Central
| Cenário | Padrão | Largura |
| :--- | :--- | :--- |
| **Agenda** (detalhes do agendamento, remarcar, novo agendamento, histórico lateral) | **Drawer lateral à direita** | `max-w-md` (expande p/ `max-w-4xl` em evolução) |
| **Formulários curtos / edição rápida / criação** | **Modal central** | `max-w-lg` a `max-w-2xl` |
| **Avaliações clínicas / Relatórios completos (2 colunas, foco total)** | **Modal central largo** | `max-w-5xl` ou `max-w-6xl` |
| **Confirmação destrutiva (excluir)** | **Modal central compacto** | `max-w-md` |

### Regras Estruturais Obrigatórias de Modais/Drawers
1. **Sempre usar `overflow-clip`** (NUNCA `overflow-hidden`) no wrapper e na janela do modal — evita rolagem programática acidental por foco que desloca cabeçalho e rodapé.
2. **Estrutura de 3 faixas (`flex flex-col`):**
   - Header fixo (`shrink-0 border-b`)
   - Corpo rolável (`flex-1 min-h-0 overflow-y-auto overscroll-contain`)
   - Footer fixo (`shrink-0 border-t`)
3. **Altura inteligente:** Modais com listas curtas (ex.: histórico com poucos itens) devem usar altura adaptativa (`h-auto min-h-[380px] sm:max-h-[90dvh]`), reservando altura fixa (`sm:h-[92dvh]`) apenas para telas densas de preenchimento/relatório.
4. **Backdrop padronizado:**
   - Drawer lateral (mantém contexto atrás): `bg-slate-950/40 backdrop-blur-[1px]`
   - Modal central (foco): `bg-slate-950/70 backdrop-blur-xs`
   - Lightbox de imagem: `bg-slate-950/90 backdrop-blur-sm`

### Escala Oficial de `z-index`
| Camada | Classe | Uso |
| :--- | :--- | :--- |
| Conteúdo interno elevado | `z-10` / `z-20` | Sticky headers, controles internos |
| Sidebar fixa / Header | `z-30` | Navegação principal |
| Modal / Drawer primário | `z-50` | Modais padrão e drawers |
| Modal secundário (sobre modal) | `z-60` | Confirmação de exclusão, lightbox sobre modal |
| Dropdown / Popover / Select | `z-70` | `CustomSelect`, menus flutuantes |
| Toast / Loading global / Tour | `z-80` / `z-90` | Notificações e overlays globais *(evitar `z-[9999]`)* |

---

## 8. Accordions & Collapsibles

Todo bloco expansível (FAQ, onboarding, histórico de avaliações, filtros avançados) deve seguir o mesmo padrão:
- Envolver o conteúdo expansível em `<AnimatePresence initial={false}>`
- Animar `height: 0, opacity: 0` → `height: 'auto', opacity: 1` com `transition={{ duration: 0.2, ease: 'easeOut' }}` e `className="overflow-hidden"` no `motion.div` interno (para recorte suave da altura durante a transição).
- Ícone único `ChevronDown` com rotação suave: `className={\`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}\`}` (evitar trocar dois ícones separados sem animação).
- Cabeçalho clicável com `type="button"`, `aria-expanded={isOpen}` e `cursor-pointer`.

---

## 9. Animações & Framer Motion

- **Biblioteca única:** Usar exclusivamente `framer-motion` para entradas, saídas, accordions, drawers e modais.
- **Proibido** usar classes `animate-in` / `fade-in` / `zoom-in-95` (`tailwindcss-animate` **não está instalado** no projeto — essas classes não têm efeito).

### Presets Oficiais de Transição
| Tipo | Configuração Framer Motion |
| :--- | :--- |
| **Dropdown / Popover** | `initial={{ opacity: 0, y: -4, scale: 0.98 }}` · `transition={{ duration: 0.15, ease: 'easeOut' }}` |
| **Accordion / Collapse** | `initial={{ height: 0, opacity: 0 }}` · `transition={{ duration: 0.2, ease: 'easeOut' }}` |
| **Modal Central** | `initial={{ opacity: 0, scale: 0.96, y: 8 }}` · `transition={{ duration: 0.18, ease: 'easeOut' }}` *(em modais grandes com formulários longos/tablets, preferir apenas `opacity` sem `transform` permanente)* |
| **Drawer Lateral** | `initial={{ x: '100%' }}` · `animate={{ x: 0 }}` · `exit={{ x: '100%' }}` · `transition={{ type: 'spring', damping: 30, stiffness: 300 }}` |
| **Cards / Linhas de Lista** | `initial={{ opacity: 0, y: 8 }}` · `transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.25) }}` *(sempre limitar o `delay` máximo para listas longas não ficarem lentas)* |
| **Micro-interações** | Hover em CSS puro (`transition-colors duration-150`, `group-hover:translate-x-0.5`), evitando `whileHover` exagerado em tabelas. |

---

## 10. Notificações, Novidades da Versão & Web Push (PWA)

1. **Central de Notificações (`NotificationBell` + `/notifications`):**
   - O Header faz apenas polling leve (`GET /notifications/unread-count`); a lista paginada (`GET /notifications`) só é carregada sob demanda ao abrir o sininho ou acessar `/notifications`.
   - Categorias visíveis na UI devem espelhar o perfil (`user.role`) — nunca exibir abas de `Financeiro` para fisioterapeuta/secretária ou `Clínico` para secretária.
2. **Novidades da Versão (`WhatsNewModal`):**
   - Usar modal central compacto (`max-w-lg`, `overflow-clip`, `z-60`, `framer-motion`) exibido **no máximo uma única vez** para releases com `showModal: true`, com confirmação persistida no backend (`POST /notifications/releases/:version/seen`).
3. **Web Push no Celular / Desktop (`PushToggleButton` + `public/sw.js`):**
   - Pedir permissão de push **apenas mediante ação explícita do usuário** (botão **Ativar alertas**), nunca automaticamente ao carregar a página.
   - Em iPhone/iPad (Safari fora do modo standalone), exibir orientação clara para **Adicionar à Tela de Início** antes de ativar alertas.
   - O botão **Instalar Aplicativo** na sidebar deve aparecer apenas no menu mobile (`isMobile` / `lg:hidden`).

---

## 11. Ergonomia Mobile & PWA (`mobile-design` + `impeccable`)

1. **Navegação na Zona do Polegar (`MobileBottomNav`):**
   - Em `< lg`, o `LayoutShell` exibe a barra inferior fixa (`MobileBottomNav`) com `pb-safe` (`env(safe-area-inset-bottom)`) e até **5 abas** adaptadas ao perfil (`user.role`), sendo a última **"Mais"** para abrir a gaveta completa (`Sidebar`).
   - O `viewport` em `layout.tsx` deve manter `viewportFit: "cover"` (sem bloquear zoom do usuário).
2. **Cabeçalho Mobile Limpo (`Header`):**
   - Em `< sm`, manter apenas **Menu**, **Título legível** (sem truncar excessivamente), **Notificações** e **Avatar**. Ações secundárias (Tema, Guia, Novo Paciente) ficam acessíveis no menu do perfil em `< sm` e visíveis na barra em `sm:`/`md:`.
   - Dropdowns (`NotificationBell` e Perfil) devem usar `fixed inset-x-3 top-[60px] sm:absolute ...` para nunca cortar nas bordas em telas estreitas (320px–390px).
3. **Alvos de Toque & Inputs Mobile:**
   - Botões/links móveis devem ter área mínima confortável (`min-h-[40px]` a `44px`), feedback tátil imediato (`active:scale-95` / `active:scale-[0.99]`) e nunca depender exclusivamente de `hover:` (ex.: botões de exclusão devem ser visíveis em touch).
   - Em `< 640px`, inputs e textareas mantêm `font-size: 16px` via `globals.css` para evitar zoom automático indesejado no iOS Safari.
4. **Tabelas, KPIs & Agenda no Celular:**
   - Toda tabela com 4+ colunas (Financeiro, Folha, Evoluções, Pacientes) **deve** ter cards dedicados em `md:hidden` com ações principais de fácil toque.
   - Grids de KPIs devem usar `grid-cols-2 lg:grid-cols-4` com padding compacto (`p-3.5 sm:p-5`) para leitura rápida sem rolagem excessiva.
   - Na Agenda, dispositivos `< 768px` iniciam na visão **Dia** acompanhada da faixa rápida semanal (`quickDays`) clicável.

---

## 12. Checklist Obrigatório (PR / Nova Tela)

Antes de considerar qualquer tela ou componente concluído:
- [ ] Testado em **Light Mode** e **Dark Mode** (nenhum `bg-white` ou `text-slate-600/700` solto sem `dark:`).
- [ ] Todos os campos com altura `h-9`, labels em sentence-case, `<CustomSelect />` e `<CurrencyInput />` (zero `<select>` nativo).
- [ ] Todos os campos obrigatórios (`*`) validados e desabilitando o botão `Salvar` (`disabled:opacity-45 disabled:cursor-not-allowed`).
- [ ] Nenhum `sr-only` sem `<label className="relative ...">`.
- [ ] Todos os modais/drawers com `overflow-clip`, cabeçalho/rodapé fixos e `z-index` dentro da escala.
- [ ] Navegação de retorno usando `<BackButton />`.
- [ ] Animações feitas com `framer-motion` (zero `animate-in` morto).
- [ ] `tsc --noEmit` passando com **0 erros**.
