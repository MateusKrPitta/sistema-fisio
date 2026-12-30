---
description: Regras obrigatórias de UI e código do frontend FisMovie (sistema-fisio)
---

# Regras Obrigatórias — Frontend (`sistema-fisio`)

Antes de **qualquer nova criação ou modificação** em `sistema-fisio`, consulte e siga integralmente o arquivo `DESIGN_SYSTEM.md` na raiz deste repositório.

## Checklist Obrigatório antes de finalizar alterações
- [ ] Consultar `DESIGN_SYSTEM.md` para cores (`slate` + `blue`/`cyan`/`emerald`/`amber`/`rose`), tipografia (`Geist`/`Geist_Mono`), espaçamento, bordas (`rounded-2xl`/`rounded-xl`/`rounded-lg`), tabelas, modais/drawers, accordions e animações (`framer-motion`).
- [ ] Garantir suporte completo a **Light Mode e Dark Mode** (contraste legível em tabelas, cards, modais e estados vazios).
- [ ] Usar altura padrão `h-9 rounded-lg text-[13px]` nos inputs, labels em sentence-case, `<CustomSelect />` (nunca `<select>` nativo), `<CurrencyInput />` e `<BackButton />`.
- [ ] Validar todos os campos obrigatórios (`*`) e desabilitar o botão de salvar/enviar (`disabled:opacity-45 disabled:cursor-not-allowed`) quando houver pendências.
- [ ] Garantir `relative` em todo `<label>` com `<input className="sr-only">` e `overflow-clip` em todo wrapper/janela de modal ou drawer.
- [ ] Usar exclusivamente `framer-motion` (nunca `animate-in` / `fade-in` / `zoom-in-95`).
- [ ] Executar `.\node_modules\.bin\tsc.cmd --noEmit` (ou `npx tsc --noEmit`) com **0 erros**.
