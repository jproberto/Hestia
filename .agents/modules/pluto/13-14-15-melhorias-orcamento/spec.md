# Especificação — Melhorias de Orçamento e Visibilidade do Extrato (itens 13, 14 e 15)

**Status:** Revisão pós-feedback (rodada 2) — delta completo na §13; atualização de spec/plan/tasks autorizada pelo humano nesta rodada, sem checkpoints intermediários
**Itens do Backlog:** #13 (Ordenação alfabética no Orçamento Anual), #14 (Checklist de contas a pagar: mostrar/esconder), #15 (Mostrar/esconder lançamentos por conta ou cartão) — **escopo FECHADO em 3 itens**, nenhum outro item do backlog entra
**Feature:** `pluto/13-14-15-melhorias-orcamento`
**Branch:** `feature/pluto/13-14-15-melhorias-orcamento`
**Módulo:** Pluto (Finanças Familiares)
**Data:** 2026-11-22 (descoberta) · **Revisão:** 2026-11-26 (feedback da 1ª homologação incorporado — delta na §13)
**Agente:** Hera (Discovery & Spec — Olympus)
**Sessão OpenCode:** ses_e0a909a75ffeO9gHIMSuM0LA6E (11 decisões do discovery, encerrado em 2026-11-22)

---

## 1. Contexto/Dor e Objetivos

**Dor (decisão do discovery, turno 3 — objetivo prático confirmado pelo humano):**

1. No Orçamento Anual, as listas de Receitas e Despesas não seguem ordem alfabética — achar uma categoria depende de varrer a lista inteira (item 13).
2. Na tela de Lançamentos, o checklist de contas a pagar e os lançamentos de cada conta/cartão ocupam muito espaço vertical; quem não precisa consultar uma lista específica hoje é obrigado a rolar por ela (itens 14 e 15).

**Objetivo prático (decisão 3):** a ordem alfabética do item 13 **facilita achar informação**; os toggles dos itens 14/15 **reduzem rolagem ocultando temporariamente listas não consultadas**. O valor da feature é espaço de tela e velocidade de achar algo — ocultar é temporário e **só de apresentação**.

**Invariante obrigatório (kickoff, 2026-11-19):** ocultar **NUNCA** apaga, altera ou deixa de processar lançamentos/dados — puramente visual; dados e cálculos intactos. Este invariante vale para todos os três itens e está formalizado em RF1.

**Objetivo geral:** entregar os itens 13 + 14 + 15 numa única entrega (uma sessão, uma branch, uma FEATURE_DIR, um ciclo Olympus — determinação explícita do humano no kickoff de 2026-11-19), sem tocar em regras de domínio, banco de dados ou cálculos.

**Dor adicional registrada na 1ª homologação (feedback verbatim do humano, 2026-11-26):**

1. **Ajustes de layout:** seletores de Ano/Mês de Lançamentos fora da linha do título; cabeçalho do checklist espremido (título + "Adicionar Item" + controle textual na mesma linha); controles de visibilidade textuais (quer-se ícone de olho/olho riscado acessível); aviso de extrapolação abaixo da lista (deve ficar acima); áreas roláveis pequenas (checklist "mal comporta dois itens"; extrato deve dobrar de altura); botões de ação ("Adicionar Item" e "+ Nova Transação") fora dos painéis.
2. **Correção de comportamento (PRIORIDADE):** os toggles individuais só funcionam quando o controle geral está em "mostrar" — semântica incorreta; o humano determina a regra nova (independência total dos individuais; controle geral como ação em massa; rótulo derivado), detalhada em D12/RF15.

---

## 2. Escopo Detalhado por Item (decisões do discovery)

Todas as decisões abaixo foram tomadas **pelo humano** no discovery (context.json, `decisions` — turnos 1 a 11 de 2026-11-19 a 2026-11-22). Nenhuma foi inferida pelo agente. **[Rodada 2 — 2026-11-26:** as decisões **D12** e **D13** (§13) vieram do feedback verbatim da 1ª homologação; **D14–D21** (§13) são decisões delegadas à Hera nesta rodada de correção, com justificativa. As decisões D1–D11 abaixo permanecem como registro histórico do discovery — **D2, D7, D8 e D9** receberam marcadores de substituição/atualização com data; nada foi apagado.**]**

### Item 13 — Ordenação alfabética no Orçamento Anual

- **Regra (backlog):** as listas de Receitas e Despesas exibidas na tela do Orçamento Anual passam a ser ordenadas em ordem alfabética.
- **D5 (turno 5, alternativa A escolhida):** a chave de comparação é o **`normalizeName` reaproveitado** (`lib/pluto/utils.ts`, linhas 24–30: NFD, remoção de marcas combinantes, caixa minúscula, trim) — "á" = "a", caixa ignorada, batendo com a identidade de categorias da Pluto 11 —, com **desempate estável** para empates. *Descartadas:* B (collator locale pt-BR) e C (ordem bruta de código de caracteres).
- **D6 (turno 6):** a ordenação é **APENAS apresentação** (regra de tela, não do dado): vale só para como as listas de Receitas/Despesas aparecem no Orçamento Anual; o repositório `getBudgets` (`lib/pluto/repositories/budget.ts`) **não é tocado**; **nenhuma leitura futura** passa a esperar essa ordem.
- **Alcance:** exclusivamente as listas de Receitas e Despesas do Orçamento Anual (`components/pluto/BudgetTables.tsx`, linhas 137 e 141, renderizada pela `app/pluto/budget/page.tsx`, linhas 89–100).

### Item 14 — Toggle mostrar/esconder do checklist de contas a pagar

- **Regra (backlog):** um toggle mostra ou esconde a lista do checklist de contas a pagar; quando visível, a lista ganha barra de rolagem.
- **D1 (turno 1):** a preferência de visibilidade é lembrada ao sair e voltar da tela via **localStorage**, **restrito exclusivamente a preferências de interface** — proibido armazenar dados financeiros, lançamentos ou qualquer conteúdo de dado.
- **D4 (turno 4):** estado inicial na primeira visita (sem chave): **TUDO FECHADO** — o checklist nasce **oculto**; padrão único, sem misto.
- **D7 (turno 7, alternativa B escolhida):** `ChecklistOverflowAlerts` passa para **DENTRO da área rolável** — roda junto com as linhas e some junto quando o toggle oculta a lista. *Descartadas:* A (alertas fixos abaixo da área) e C (alerta fora do toggle, visível com a lista oculta). *(Atualizada em 2026-11-26 — D13: mantém "dentro da área rolável" (roda e some); muda SÓ A ORDEM — os alertas passam para ACIMA da lista de itens.)*
- **D8 (turno 8, alternativa A escolhida):** **teto único de altura** das áreas roláveis: `max-h-40` (~10rem, ~8 linhas; precedente `components/pluto/BudgetForecastForm.tsx`, linha 64), aplicado **igual** ao checklist. *Descartadas:* B (teto maior único) e C (valores distintos). *(Atualizado em 2026-11-26 — D13/D15: o valor do teto único subiu de `max-h-40` para `max-h-80` — dobrar no extrato, escolha da rodada no checklist; o critério único mantém-se.)*
- **D9 (turno 9, alternativa A escolhida):** **uma chave SEPARADA por preferência** no localStorage com **booleano puro** (o checklist tem sua própria chave, independente das do extrato); valor **ausente OU inválido/corrompido → padrão OCULTO**; outro navegador/dispositivo → também inicia oculto. *Descartada:* chave única com objeto. *(Atualizada em 2026-11-26 — D14: a chave do controle GERAL do extrato foi REMOVIDA (o geral virou ação em massa sem estado próprio); checklist e individuais mantêm-se exatamente como decidido; nenhuma migração — chave órfã inofensiva, edge 17.)*
- **D10 (turno 10, alternativa A escolhida):** o toggle aparece **SEMPRE, inclusive com a lista vazia**, e **esconde também a mensagem de estado vazio**, que volta ao reabrir. *Descartadas:* B (toggle só nasce com itens) e C (mensagem de vazio fora da área ocultável).
- **D11 (turno 11):** ocultação/reabertura **diretas no clique, sem modal** (d); **foco permanece no botão toggle**, nunca no body (b); em **carregando/erro o toggle fica visível e INERTE** (i); **contador de itens nos cabeçalhos = não-objetivo** (f, YAGNI).

### Item 15 — Toggle mostrar/esconder de lançamentos por conta ou cartão (dois níveis)

- **Regra (backlog):** cada conta/cartão do extrato ganha um toggle para mostrar ou esconder os próprios lançamentos; a lista visível também usa barra de rolagem.
- **D2 (turno 2):** **DOIS NÍVEIS** —
  1. **controle global no topo do extrato** (mostrar/ocultar lançamentos de **todas** as contas e cartões), cujo ponto é o cabeçalho "Contas e Cartões" (`components/pluto/AccountCardGrid.tsx`, linhas 37–42);
  2. **toggle individual no cabeçalho de cada bloco** (mesmo arquivo, linhas 71–95).
  O global **comanda a visibilidade geral preservando o controle individual por bloco**: com o global fechado nenhuma lista de bloco aparece; com o global aberto, cada bloco segue o estado do **seu próprio** toggle individual, que nunca é sobrescrito nem apagado pelo global. *Descartadas:* somente-global e somente-por-bloco.
  *(Substituída em 2026-11-26 — D12, feedback da 1ª homologação: a semântica "global como estado-pai" (efetiva `global && individual`; global nunca sobrescrevia) foi refutada pelo humano. O texto acima permanece como registro do discovery; a regra vigente está em RF15 e no delta da §13.)*
- **D1, D4, D8, D9, D10, D11** aplicam-se ao item 15 da mesma forma que ao item 14 (preferência só de UI; primeira visita com **global e individuais fechados**; `max-h-40` em **cada lista visível de bloco**; uma chave separada **para o controle global** e **uma chave por conta/cartão**; toggle sempre visível inclusive bloco vazio escondendo a mensagem de vazio; clique direto sem modal, foco no toggle, inerte em carregando/erro (distinção global × individuais em RF7: global sempre; individual só com bloco renderizado), sem contador). *(Atualizado em 2026-11-26: D2 substituída por D12 (geral = ação em massa), D9 sem chave geral por D14, D8 com `max-h-80` por D15 — ver §13.)*
- **Intocados por decisão:** o agrupamento e a ordenação do extrato (item 16 já concluído — dois maps, roteamento por `account_id` e desempate por `created_at` em `lib/pluto/hooks/useAccountAggregation.ts`, linhas 17–64) **não recebem nenhum alteração** nesta feature.

### Transversais aos itens 14 e 15

- **Invariante (kickoff):** ocultar nunca apaga/altera/processa dados (RF1).
- **Persistência:** só booleanos de preferência de UI (D1/D9, RF2/RF4).
- **UX de fechamento:** D11 — sem modal, foco no toggle, inerte em carregando/erro (distinção global × individuais em RF7), sem contador (RF5–RF8).

---

## 3. Modelo de Domínio (diagrama textual de entidades)

**Nenhuma entidade de dado nova.** Não há tabela, coluna, tipo de domínio ou regra de persistência nova — o banco e o domínio do Pluto permanecem exatamente como estão. O único estado novo é **preferência de visibilidade de UI** gravado no `localStorage` do navegador, sempre como **booleano puro** (D1/D9).

**Entidades existentes — INTOCADAS:**

- **`transactions` (lançamento)** — `id`, `date`, `description`, `amount`, `type`, `is_refund`, `category_id`, `account_id`, `period_year`, `period_month`, `created_at`, `created_by`. *Nenhuma leitura, escrita ou regra nova.*
- **`budget_items` (item de orçamento)** — ligado a `categories` e a `budget_adjustments`; ordem de leitura continua definida pelo repositório (D6 — intocado).
- **`checklist_items` (item do checklist)** — ligado a `categories`; lista exibida no `ChecklistCard`. *Nenhuma alteração.*
- **`financial_accounts` (conta/cartão)** — `id`, `name`, `type` (`conta` | `cartao`); identidade `(nome normalizado, tipo)` fixada pela Pluto 11 (migração 0019). *Nenhuma alteração.*
- **`categories`** — identidade `(nome normalizado, tipo)` (Pluto 11). *Nenhuma alteração.*

**Novo estado de apresentação (localStorage — só booleanos de UI):**

- **Preferência do checklist (item 14)** — 1 chave própria, valor booleano: lista do checklist visível (verdadeiro) ou oculta (falso).
- ~~**Preferência global do extrato (item 15, nível 1)** — 1 chave própria, valor booleano: lançamentos de todas as contas/cartões visíveis ou ocultos.~~ **REMOVIDA em 2026-11-26 (D14):** o controle geral do extrato deixou de ter estado próprio e passou a ser **ação em massa derivada** das preferências individuais (RF15). Registro histórico: existiu na v1 aprovada como chave `pluto.visibility.statement.global` (plano DT-P2); nesta rodada nenhum código a lê e **nenhuma migração** é necessária (chave órfã inofensiva — edge 17).
- **Preferências individuais do extrato (item 15, nível 2)** — 1 chave própria **por bloco de conta/cartão**, valor booleano: lista daquele bloco visível ou oculta.
- Regra comum a todas: ausente ou inválido/corrompido → **oculto** (D9); nenhuma chave guarda mês, ano, valor, descrição ou qualquer outro dado (D1).

**Relações (apresentação):**

- Tela de **Orçamento Anual** (`/pluto/budget`) → `BudgetTables` → listas de Receitas/Despesas ordenadas por apresentação (item 13) — ordenação derivada na renderização, sem relação com o repositório (D6).
- Tela de **Lançamentos** (`/pluto/transactions`) → `ChecklistCard` (item 14: cabeçalho com título + ícone + painel ocultável com alertas acima, área rolável e botão "Adicionar Item") e → `AccountCardGrid` (item 15: cabeçalho "Contas e Cartões" com o **controle geral — ação em massa, sem chave própria** → blocos, cada um com cabeçalho + ícone toggle individual + painel ocultável com área rolável e botão "+ Nova Transação").
- Cada preferência de UI aponta para **um único elemento visual**; preferências não se misturam (chave separada por preferência — D9).

**Diagrama textual (quem contém o quê):**

- Checklist (item 14): Card do checklist → cabeçalho (título + subtítulo + **ícone de olho**, sempre visível; sem "Adicionar Item" no cabeçalho) → **painel ocultável** contendo: alertas de estouro **acima** da lista (`ChecklistOverflowAlerts` dentro do rolável — D7/D13) → área rolável (teto `max-h-80`) com linhas OU mensagem de vazio → botão "Adicionar Item" (só com mês aberto; fora da rolagem, dentro do painel — D18) → `ChecklistCardModals` fora do ocultável.
- Extrato (item 15): Cabeçalho "Contas e Cartões" (**controle geral** = ação em massa com rótulo dinâmico, sempre visível, sem chave própria) → lista de blocos → cada bloco: cabeçalho (nome + badge + total + **ícone toggle individual**) → **painel ocultável** contendo: área rolável (teto `max-h-80`) com a tabela de lançamentos OU a mensagem de vazio do bloco + botão "+ Nova Transação" dentro do painel (rodapé anterior removido — D18).

---

## 4. Premissas Técnicas Validadas (evidência lida em disco; "Leitura" = verificado por mim nesta spec, "Plano" = Atena deve confirmar/decidir no `plan.md`)

| # | Premissa | Status | Evidência em disco |
|---|---|---|---|
| 1 | `normalizeName` existe, é exportada e aplica NFD + remoção de marcas + caixa + trim | ✅ Leitura (re-verificada em 2026-11-22) | `lib/pluto/utils.ts`, linhas 24–30 |
| 2 | `normalizeName` é a **única** implementação da regra no código cliente e já é usada por repositórios, fakes e hooks (reaproveitamento seguro, sem duplicar regra) | ✅ Leitura | grep `normalizeName` em `*.{ts,tsx}`: definição em `utils.ts:24`; consumidores em `repositories/categories.ts:28,39`, `repositories/accounts.ts:39,50`, fakes, `TransactionModal.tsx`, `useTransactionForm.ts`, `useBudgetItemEditor.ts`; comentário "É a ÚNICA implementação desta regra no código cliente" em `utils.ts:21–22` |
| 3 | As listas de Receitas/Despesas do Orçamento Anual hoje **não** são ordenadas alfabeticamente no ponto de renderização | ✅ Leitura | `components/pluto/BudgetTables.tsx:95–132` (`renderTable` faz `rows.map` sem sort); `lib/pluto/hooks/useBudgetOverview.ts:176–177` (`filter` sem sort) |
| 4 | A ordem atual vem do repositório: `.order("category_id")` + dedup que mantém a primeira ocorrência; ajuste vigente por `start_month` desc — **intocado pela feature** | ✅ Leitura | `lib/pluto/repositories/budget.ts:51` (order), `:65–69` (sort start_month desc), `:71–88` (dedup por `category_id` mantendo a primeira) |
| 5 | As listas alvo são exatamente as do Orçamento Anual, renderizadas por `BudgetTables` na página de orçamento | ✅ Leitura | import em `app/pluto/budget/page.tsx:9`; uso em `:89–100`; títulos "Receitas"/"Despesas" em `BudgetTables.tsx:137,141`; nome da categoria em `:112`; estado vazio em `:105–108` |
| 6 | `BudgetTables` só é importada pela página do orçamento (fora testes) — nenhum outro consumidor da ordenação | ✅ Leitura | grep de imports: só `app/pluto/budget/page.tsx:9` + `__tests__/components/pluto/BudgetTables.test.tsx:3` |
| 7 | Na descoberta (2026-11-22) **não havia nenhum uso de `localStorage`/`sessionStorage`** — namespace inédito, sem convenção prévia. **[Atualizado 2026-11-26:** desde a T1 a única casa do storage é `lib/pluto/visibility-prefs.ts`; nenhum outro arquivo de produção cita `localStorage`**]** | ✅ Leitura | grep de 2026-11-22 em `*.{ts,tsx,js,jsx}`: **0 matches**; leitura de 2026-11-26: acesso ao storage só via hook `lib/pluto/hooks/useVisibilityPreference.ts` |
| 8 | Em 2026-11-22 o **único** `max-h` do repositório era o precedente `max-h-40` citado na decisão D8. **[Atualizado 2026-11-26:** hoje há `max-h-40` em `ChecklistCard.tsx:127` e `AccountCardGrid.tsx:206` (implementação T5/T7) além do precedente; **todos** passam a `max-h-80` — D15**]** | ✅ Leitura | grep `max-h-` em `*.{ts,tsx,css}` (2026-11-26): 3 matches — `BudgetForecastForm.tsx:64`, `ChecklistCard.tsx:127`, `AccountCardGrid.tsx:206` |
| 9 | **Estado pós-implementação (re-verificado em 2026-11-26):** `ChecklistCard` tem cabeçalho com título+subtítulo e ações espremidas na mesma linha ("Adicionar Item" + toggle textual); o painel visível é uma área rolável `max-h-40` com mensagem de vazio, lista e alertas **abaixo** da lista; modais fora **[Rodada 2:** este é o estado que a revisão deve corrigir — D13/D7/D15 (§13)**]** | ✅ Leitura | `components/pluto/ChecklistCard.tsx:91–124` (cabeçalho; título `:92–100`, ações `:102–123` com Adicionar `:103–108` e toggle textual `:112–122`), `:126–158` (painel: `max-h-40` `:127`, vazio `:128–131`, lista `:133–153`, alertas `:156`), `:160–174` (modais) |
| 10 | `ChecklistOverflowAlerts` retorna `null` quando não há estouro | ✅ Leitura | `components/pluto/ChecklistOverflowAlerts.tsx:9–28` (early return na linha 10) |
| 11 | A página de Lançamentos monta `YearMonthSelector` (hoje como primeira linha do conteúdo, abaixo do título), `ChecklistCard` e `AccountCardGrid` — os controles nascem nessas telas; o título "Lançamentos" é renderizado pelo layout, não pela página | ✅ Leitura (re-verificado 2026-11-26) | `app/pluto/transactions/page.tsx:71–78` (seletores), `:80–94` (ChecklistCard), `:137–148` (AccountCardGrid, condição em `:137`); título em `components/layout/ModuleLayout.tsx:91–102`, invocado via `PlutoLayout` (`page.tsx:212`) |
| 12 | **Estado pós-implementação (re-verificado em 2026-11-26):** `AccountCardGrid` tem cabeçalho "Contas e Cartões" com controle geral **textual** (`aria-expanded` próprio, chave global), estado de loading, cabeçalho de cada bloco com toggle individual **textual**, área rolável `max-h-40`, estado vazio por bloco e rodapé "+ Nova Transação" **fora** do ocultável **[Rodada 2:** este é o estado que a revisão deve corrigir — D12/D14/D18/D19/D20 (§13)**]** | ✅ Leitura | `components/pluto/AccountCardGrid.tsx:62–82` (cabeçalho; h2 `:63`, geral `:67–77`, "+ Nova Conta / Cartão" `:78–80`), `:84–87` (loading), `:88–102` (blocos), `:103–106` (vazio suprimido em erro), `:107–114` (vazio), `:163–202` (cabeçalho do bloco; toggle `:179–189`, total `:190–200`), `:205–206` (rolável `max-h-40`), `:281–290` (rodapé) |
| 13 | O extrato é composto por `useAccountAggregation` (dois maps, roteamento por `account_id`, desempate por `created_at`) — **item 16 já concluído, intocado** | ✅ Leitura | `lib/pluto/hooks/useAccountAggregation.ts:17–64`; backlog do Pluto, linha do item 16: "Concluído (2026-11-15 …)" |
| 14 | Item 20 é outra tela (par Receitas/Despesas da tela Lançamentos) — **fora de escopo** | ✅ Leitura | `components/pluto/BudgetComparisonSection.tsx:29–90` (grid Receitas/Despesas); `lib/pluto/hooks/useBudgetComparison.ts:30–31,77–78`; backlog do Pluto, linha do item 20 |
| 15 | A Pluto 12 declarou os itens 13/14/15 como não-objetivo dela — nada naquela spec é reaberto | ✅ Leitura | `.agents/modules/pluto/12-navegacao-extrato/spec.md`, §7 item 1 |
| 16 | O `ChecklistCard` e o `AccountCardGrid` têm consumidor único cada (a página de Lançamentos), além dos testes espelhados | ✅ Leitura | grep de imports: `transactions/page.tsx:5,7` + `__tests__/components/pluto/ChecklistCard.test.tsx:3` e `AccountCardGrid.test.tsx:3` |
| 17 | **Nenhuma migração de banco é aparentemente necessária** (só UI + localStorage) e o inteiro `0020` segue livre | ⚠️ **Plano (Atena deve validar — premissa, não certeza)** | Escopo sem DDL; AGENTS.md item 7: "Próximo inteiro livre: 0020"; `context.json` da feature: `"migrations": {}` |
| 18 | Convenção de **nome/namespace das chaves** do localStorage e **identificação do bloco** na chave individual (id vs nome da conta) não existem em disco e são decisão de plano | ⚠️ **Plano (Atena)** | grep `localStorage` = 0 (premissa 7) — nenhum padrão prévio; decisão D9 fixa "chave separada por preferência", não o string |
| 19 | Testes existentes que possam assumir checklist sempre visível, alertas sempre montados ou a ordem atual das tabelas do orçamento precisam de varredura | ⚠️ **Plano (Atena varrer `__tests__/` antes de fechar tasks)** | Espelhos conhecidos: `__tests__/components/pluto/BudgetTables.test.tsx`, `ChecklistCard.test.tsx`, `AccountCardGrid.test.tsx` (imports confirmados); demais casos a mapear no plano |
| 20 | O cabeçalho da página (h1 + subtítulo) é renderizado pelo `ModuleLayout` e é **compartilhado** com Mílon e Hestia — a linha do título vive no layout, não na página | ✅ Leitura | `components/layout/ModuleLayout.tsx:91–102` (header; h1 `:93–97`, subtítulo `:98–100`); consumidores do `ModuleLayout`: `PlutoLayout.tsx:4`, `MilonLayout.tsx:4`, `HestiaLayout.tsx:4` |
| 21 | Em Lançamentos os seletores de Ano/Mês são hoje a primeira linha do conteúdo, **abaixo** do título, com divisória própria | ✅ Leitura | `app/pluto/transactions/page.tsx:71–78` (`YearMonthSelector`); `components/pluto/YearMonthSelector.tsx:29` (`border-b pb-4`), selects em `:36` (Ano) e `:56` (Mês) |
| 22 | As demais abas do Pluto também têm seletores no topo do conteúdo; a raiz do módulo é redirect neutro | ✅ Leitura | `app/pluto/budget/page.tsx:31–37` (`BudgetSelectors`; selects em `components/pluto/BudgetSelectors.tsx:28` e `:47`); `app/pluto/months/page.tsx:25–37` (select de Ano); `app/pluto/page.tsx:8` (`redirect` para `/pluto/transactions`) |
| 23 | Nenhuma aba de **outro** módulo tem combo de ano/mês na linha de título — "outras abas" do feedback são as do Pluto | ✅ Leitura | grep `<select` em `app/`: 1 match (`app/pluto/months/page.tsx:27`); os `<select>` do Mílon estão em listas/formulários de conteúdo (`components/milon/ProgramList.tsx:57`, `ExerciseList.tsx:60,87`) e o módulo é outro (escopo fechado) |
| 24 | A percepção "o checklist mal comporta dois itens" é consistente com a geometria das linhas | ✅ Leitura (estimativa a partir das classes reais) | `components/pluto/ChecklistItemRow.tsx:29` (`py-3 px-2` = 1.5rem de padding vertical) + duas linhas de texto (`:40–64`) → linha de ~60–70 px; `max-h-40` = 160 px ≈ 2 itens |

**Validada com Humano?** O escopo, as 11 decisões (D1–D11, turnos 1–11) e o invariante do kickoff foram confirmados pelo próprio humano no discovery encerrado em 2026-11-22 (context.json, `decisions`); a tabela acima é leitura direta dos arquivos listados (Accuracy > Completeness). As premissas 17–19 são as únicas marcadas como pendência de plano e **não são decisões de escopo** — nenhuma delas altera requisito desta spec. **[Rodada 2 — 2026-11-26:** as premissas 7–9, 11–12 foram re-verificadas pós-implementação (T0–T10) e as premissas 20–24 são leituras novas desta rodada (layout da linha do título, abas e geometria das linhas); todos os arquivos citados foram lidos por mim antes de escrever o delta da §13.**]**

---

## 5. Requisitos Funcionais (numerados e rastreáveis aos itens 13/14/15)

### Transversais (invariante e itens 14 + 15)

- **RF1 — Invariante (kickoff):** ocultar ou reabrir qualquer lista (checklist ou blocos do extrato) é **puramente visual**: nunca apaga, altera, exclui ou deixa de processar lançamentos, itens de checklist, categorias, orçamentos ou qualquer dado; todos os cálculos (saldo do mês, totais por bloco, orçado × realizado, alertas de estouro) permanecem intactos e continuam processados com a lista oculta. *(Itens 13/14/15 — invariante do kickoff)*
- **RF2 — Persistência só de UI (D1):** o `localStorage` guarda exclusivamente preferências de visibilidade booleanas dos toggles dos itens 14 e 15 (lembradas ao sair e voltar). **Proibido** armazenar dados financeiros, lançamentos, valores, descrições ou qualquer conteúdo de dado. *(Itens 14 e 15)*
- **RF3 — Estado inicial tudo fechado (D4, atualizado D12):** na primeira visita (sem chave gravada), o checklist do item 14 nasce **oculto** e, no item 15, **todos os toggles individuais** nascem **ocultos** — padrão único, sem misto; o controle geral, derivado desse estado, exibe **"Mostrar todos"**. As preferências passam a valer a partir do primeiro clique. *(Itens 14 e 15)*
- **RF4 — Contrato de chaves (D9, atualizado D14):** uma chave **separada** por preferência no `localStorage` (checklist; um controle individual por conta/cartão), cada uma com **booleano puro**; cada configuração pode ser redefinida sem afetar as demais; valor **ausente ou inválido/corrompido → padrão OCULTO**; em outro navegador/dispositivo também inicia oculto. **Não existe chave para o controle geral** (D14 — ação em massa sem estado próprio; qualquer valor legado é ignorado, sem migração — edge 17). *(Itens 14 e 15)*
- **RF5 — Sem modal (D11d):** ocultação e reabertura acontecem **direto no clique** do toggle, sem modal de confirmação (reversível e só visual). *(Itens 14 e 15)*
- **RF6 — Foco no toggle (D11b):** após ocultar ou reabrir, o **foco permanece no próprio botão toggle** e nunca cai no `body`. *(Itens 14 e 15)*
- **RF7 — Inerte em carregando/erro (D11i):** em estado de carregando ou de erro, vale a intenção de D11(i) — **qualquer controle que esteja disponível permanece visível e inerte** (não responde a clique — não há lista para esconder) — aplicada conforme o que existe efetivamente montado na tela:
  - o **toggle do checklist** (item 14) e o **controle geral** do extrato (item 15, cabeçalho "Contas e Cartões", montado antes do loading — `AccountCardGrid.tsx:62–82` antes de `:84–87`) permanecem **visíveis e inertes** durante carregando/erro — **sem blocos renderizados, com o rótulo fixo** do RF22/D16;
  - os **toggles individuais** do extrato (item 15) permanecem visíveis e inertes **apenas quando seus respectivos blocos estão efetivamente renderizados** — não se exige nem se cria toggle individual para bloco ainda não carregado ou inexistente;
  - em **erro**, aplica-se a mesma distinção conforme os blocos que de fato estiverem renderizados — nenhum controle é inventado para dados indisponíveis. *(Itens 14 e 15)*
- **RF8 — Sem contador (D11f):** nenhum contador de itens nos cabeçalhos (não-objetivo, YAGNI). *(Itens 14 e 15)*
- **RF9 — Estado vazio (D10):** o toggle aparece **sempre, inclusive com a lista vazia**, e a ocultação **também esconde a mensagem de estado vazio**, que volta a aparecer ao reabrir — mesma regra para o checklist (14) e para **cada bloco** do extrato (15). *(Itens 14 e 15)*

### Item 13 — Ordenação alfabética no Orçamento Anual

- **RF10 — Chave de comparação (D5):** as listas de Receitas e Despesas do Orçamento Anual são ordenadas em ordem alfabética cuja chave é a **string retornada por `normalizeName`** (`lib/pluto/utils.ts:24–30`) de cada nome — "á" = "a", caixa ignorada (mesma regra de identidade da Pluto 11) —; essas strings são comparadas **lexicograficamente** entre si, com **desempate estável** para empates (mesma chave normalizada preserva a ordem original). *Descartados:* ordenar pelos **nomes originais sem normalização** e aplicar regra **locale-specific / collator pt-BR**. *(Item 13)*
- **RF11 — Só apresentação (D6):** a ordenação é regra **de tela**: aplicada apenas às listas de Receitas/Despesas do Orçamento Anual (`components/pluto/BudgetTables.tsx`); o repositório `getBudgets`/`lib/pluto/repositories/budget.ts` **não é alterado**; nenhuma leitura futura passa a esperar essa ordem; nenhum outro componente/tela recebe a ordenação. *(Item 13)*

### Item 14 — Toggle do checklist

- **RF12 — Toggle + rolagem + alertas (backlog 14 + D7 + D13):** um toggle no card do checklist mostra/esconde **todo o painel** de conteúdo do checklist; quando visível, a lista rola com barra de rolagem; `ChecklistOverflowAlerts` fica **dentro da área rolável** e é montado **ACIMA da lista de itens** (ordem nova da rodada 2 — roda junto com as linhas e some junto quando o toggle oculta o painel). *(Item 14)*
- **RF13 — Teto único (D8, valor atualizado D15):** a área rolável do checklist usa `max-h-80` (20rem — dobro do `max-h-40` anterior), o mesmo teto aplicado às listas do extrato. *(Item 14)*

### Item 15 — Toggle por conta/cartão (dois níveis)

- **RF14 — Dois níveis (D2, atualizado D12/D13):** existe um **controle geral no topo do extrato** (cabeçalho "Contas e Cartões", `AccountCardGrid.tsx:62–82`) — botão de **texto** com rótulo dinâmico "Mostrar todos"/"Ocultar todos" (D20), cuja função é **ação em massa** —, e um **toggle individual no cabeçalho de cada bloco** (`:163–202`) — **ícone de olho/olho riscado** (RF20) — que mostra/oculta só os lançamentos daquele bloco. *(Item 15)*
- **RF15 — Independência total + ação em massa (D12 — SUBSTITUI a composição aprovada na v1):**
  1. **Independência:** cada toggle individual alterna e controla **exclusivamente** a visibilidade do **seu próprio bloco**, independentemente do estado dos demais blocos e de qualquer controle geral. A visibilidade **efetiva** de um bloco é **apenas a sua própria preferência individual** — **não existe** a regra de visibilidade efetiva `global && individual` (proibida nesta rodada).
  2. **Controle geral = ação em massa:** ele **não é estado-pai**; ao ser acionado, grava o **estado-alvo em CADA chave individual dos blocos renderizados** — "Mostrar todos" grava visível em todas; "Ocultar todos" grava oculta em todas. Não há chave própria do geral (D14/RF17).
  3. **Rótulo derivado:** havendo **pelo menos um bloco oculto** → o controle geral oferece **"Mostrar todos"**; estando **todos os blocos visíveis** → oferece **"Ocultar todos"**. Sem blocos renderizados → rótulo fixo e controle inerte (RF22/D16).
  4. **Independência pós-massa:** depois da ação em massa, cada toggle individual permanece livre — um clique individual seguinte altera **só** o próprio bloco (e recalcula o rótulo do geral), sem depender dos demais nem disparar nova massa.
  5. **Sobrescrita deliberada:** a ação em massa **atualiza** cada preferência individual para o estado-alvo (substitui o valor anterior — determinação explícita do humano); a reversibilidade é a nova ação em massa seguinte ou cliques individuais. *(Item 15)*
- **RF16 — Teto por bloco (D8, valor atualizado D15):** **cada área rolável de bloco** usa `max-h-80`, o mesmo teto do checklist. *(Item 15)*
- **RF17 — Chaves do extrato (D9, atualizado D14):** cada bloco de conta/cartão tem a **sua própria** chave individual (booleana e independente das demais — redefinir uma não afeta as outras); **nenhuma chave existe para o controle geral** (RF15.2); o checklist mantém a sua chave própria (RF4). *(Item 15)*

### Layout — rodada 2 do feedback (2026-11-26, D13)

- **RF18 — Seletores na linha do título (D13 bloco 1 + D17):** em **cada aba do Pluto que tenha seletores de período**, os combos passam a integrar a **mesma linha do título da página** (h1), alinhados à direita (padrão já usado nos cabeçalhos internos do módulo — `AccountCardGrid.tsx:62`, `app/pluto/budget/page.tsx:51`), com o subtítulo permanecendo abaixo; deixam de existir como linha separada no topo do conteúdo:
  - **Lançamentos** (`/pluto/transactions`): seletores de **Ano** e **Mês** (pedido explícito do humano);
  - **Orçamento Anual** (`/pluto/budget`): seletores de **Ajuste** e **Ano**;
  - **Meses e Períodos** (`/pluto/months`): seletor de **Ano**;
  - a raiz `/pluto` é redirect neutro (sem título nem seletores) e as abas dos demais módulos (Mílon/Hestia) ficam fora do escopo fechado (D17). Sem seletores disponíveis (primeira carga), a linha do título permanece apenas com título e subtítulo — nenhum seletor nem artefato de linha vazia é inventado.
- **RF19 — Cabeçalho do checklist corrigido (D13 bloco 2):** o cabeçalho do card do checklist passa a conter **apenas** o bloco de título (título + subtítulo) e o **controle de visibilidade em ícone** — sem espreitamento em nenhuma largura; o botão **"Adicionar Item" sai do cabeçalho** e passa a ficar **dentro do painel** do checklist (RF21).
- **RF20 — Ícones de olho acessíveis (D13 + D19):** os controles textuais de mostrar/ocultar do **checklist** e de **cada bloco** do extrato são substituídos por **ícones de olho / olho riscado** com: `aria-label` **e** tooltip (atributo `title`) usando os **rótulos acessíveis fixos** já definidos ("Mostrar ou ocultar lista do checklist"; "Mostrar ou ocultar lançamentos de <nome da conta>"), `aria-expanded` refletindo a **própria** preferência, e ícone espelhando o **estado atual** (lista visível → olho aberto; oculta → olho riscado). **Sem contador e sem número** (RF8). O controle **geral** permanece botão de **texto** (D20) e **não** recebe `aria-expanded` (não tem estado próprio).
- **RF21 — Botões de ação dentro dos painéis (D13 + D18):** o botão **"Adicionar Item"** (condicionado ao mês aberto) e o botão **"+ Nova Transação"** de **cada bloco** do extrato passam a ficar **dentro do respectivo painel ocultável**, **abaixo da área rolável** (fora da rolagem): somem quando o painel está oculto e voltam ao reabrir. O rodapé anterior de "+ Nova Transação" (fora do ocultável) deixa de existir.
- **RF22 — Estados do controle geral (D12 + D16 + D21):** com **blocos renderizados**, o rótulo do geral é o derivado (RF15.3); **sem blocos renderizados** — primeira carga (loading), erro sem blocos ou extrato vazio — o controle permanece **visível e inerte** com o **rótulo fixo** "Mostrar ou ocultar lançamentos de todas as contas e cartões" (D16); **hidratação/SSR:** o primeiro render (servidor e cliente) é **idêntico** e nasce do padrão oculto (rótulo "Mostrar todos" quando há blocos; rótulo fixo quando não há) — a leitura pós-mount pode trocar o rótulo (ex.: um revisitante com tudo visível passa a "Ocultar todos" após montar), efeito aceito (D21); a persistência continua **só** de preferências individuais de UI com leitura estrita preservada (RF2/RF4).

---

## 6. Critérios de Aceite (Dado / Quando / Então — cobrem cada comportamento decidido)

| # | Rastreio | Critério (Dado / Quando / Então) |
|---|---|---|
| CA1 | Item 13, D5 | **Dado** que o Orçamento Anual tem categorias "Alimentação", "aluguel" e "Zebra" (Receitas e Despesas), **Quando** a tela renderizar, **Então** as duas listas aparecem em ordem alfabética cuja chave é a string de `normalizeName` de cada nome (caixa e acento ignorados), comparada lexicograficamente — sem collator pt-BR e sem ordenar pelos nomes originais sem normalização |
| CA2 | Item 13, D5 | **Dado** duas linhas cujos nomes caem na mesma chave normalizada, **Quando** a lista ordenar, **Então** a ordem original entre elas é preservada (desempate estável) |
| CA3 | Item 13, D6 | **Dado** o repositório `getBudgets` (`lib/pluto/repositories/budget.ts`), **Quando** a feature for implementada, **Então** o arquivo permanece **inalterado** e nenhuma leitura futura passa a esperar ordem alfabética (busca por alteração em `budget.ts` retorna 0) |
| CA4 | Item 13, D6 | **Dado** a tela de Lançamentos (ou qualquer outra fora do Orçamento Anual), **Quando** a feature for implementada, **Então** nenhuma lista além das Receitas/Despesas do Orçamento Anual recebe a nova ordenação |
| CA5 | Item 14, D4 + RF3 | **Dado** navegador sem nenhuma chave gravada (primeira visita), **Quando** a tela de Lançamentos abrir, **Então** a lista do checklist nasce **oculta** |
| CA6 | Item 14, D9 + RF4 | **Dado** o toggle do checklist visível e o usuário reabrindo a tela, **Quando** ele voltar, **Então** a preferência gravada é aplicada (booleano na chave própria do checklist); **Dado** o valor ausente ou inválido/corrompido, **Então** a lista nasce oculta (fallback); **Dado** outro navegador/dispositivo, **Então** nasce oculta |
| CA7 | Item 14, D7/D13 + RF12 | **Dado** o checklist com pelo menos uma categoria em estouro (alertas renderizados), **Quando** a lista for exibida, **Então** os alertas aparecem **ACIMA da lista de itens**, dentro da área rolável (rolam junto com as linhas); **Dado** o toggle ocultando o painel, **Então** linhas e alertas somem juntos |
| CA8 | Item 14, D8/D15 + RF13 | **Dado** o checklist aberto com muitas linhas, **Quando** a área rolável exceder ~20rem, **Então** ela para de crescer (`max-h-80`) e passa a rolar com barra de rolagem — o dobro do teto anterior, comportando ~4–5 itens consultáveis |
| CA9 | Item 14, D10 + RF9/RF20 | **Dado** o checklist sem itens, **Quando** a tela abrir, **Então** o controle de visibilidade está **visível** (ícone de olho); com ele oculto a mensagem "Nenhum item no checklist para este mês." **não** aparece; ao reabrir, a mensagem volta |
| CA10 | Item 15, D12 + RF14/RF15 | **Dado** o extrato com blocos e **pelo menos um** deles oculto, **Quando** o usuário acionar o controle geral ("Mostrar todos"), **Então** **cada** chave individual dos blocos renderizados é gravada como visível e todos os blocos exibem suas listas (o rótulo passa a "Ocultar todos"); **Dado** todos os blocos visíveis, **Quando** acionar "Ocultar todos", **Então** cada chave individual é gravada como oculta e todos somem (o rótulo volta a "Mostrar todos") |
| CA11 | Item 15, D12 + RF15 | **Dado** todos os blocos visíveis após "Mostrar todos", **Quando** o usuário ocultar apenas um bloco pelo toggle individual, **Então** só aquele bloco some (os demais permanecem intactos) e o controle geral passa a oferecer "Mostrar todos"; a **independência dos individuais é preservada após a ação em massa** — nenhum outro bloco é alterado pela massa anterior |
| CA12 | Item 15, D12 + RF15 | **Dado** o extrato com blocos em qualquer combinação de estados e o controle geral em qualquer rótulo, **Quando** o usuário clicar no toggle individual de um bloco, **Então** ele alterna **exclusivamente** o próprio bloco — independentemente dos demais e do geral — e **nenhuma** regra de visibilidade efetiva `global && individual` é aplicada (busca por `global &&` em `components/pluto/AccountCardGrid.tsx` retorna 0) |
| CA13 | Item 15, D4/D12 + RF3 | **Dado** navegador sem chaves gravadas com o extrato carregado, **Quando** a tela de Lançamentos abrir, **Então** **todos** os toggles individuais nascem ocultos e o controle geral exibe **"Mostrar todos"** (tudo fechado, padrão único) |
| CA14 | Item 15, D9/D14 + RF4/RF17 | **Dado** um bloco com lista visível, **Quando** o usuário fechar só aquele bloco, **Então** apenas a chave **daquele bloco** muda — checklist e demais blocos permanecem como estavam e **nenhuma chave do controle geral** existe ou é lida; valor ausente/inválido em qualquer chave → oculto; dispositivo novo → tudo oculto |
| CA15 | Item 15, D8/D15 + RF16 | **Dado** um bloco com muitos lançamentos, **Quando** a área rolável exceder ~20rem, **Então** ela para de crescer (`max-h-80`) e rola — o mesmo teto do checklist |
| CA16 | Item 15, D10 + RF9/RF20 | **Dado** um bloco sem lançamentos no mês, **Quando** a tela abrir, **Então** o toggle individual do bloco está **visível** (ícone de olho); com ele oculto a mensagem "Nenhum lançamento nesta conta no mês…" não aparece; ao reabrir, ela volta |
| CA17 | Itens 14/15, D11d + RF5 | **Dado** qualquer controle (checklist, geral, individual), **Quando** o usuário clicar, **Então** a ocultação/reabertura é imediata, **sem modal** de confirmação |
| CA18 | Itens 14/15, D11b + RF6 | **Dado** o toggle em foco, **Quando** o usuário ocultar ou reabrir a lista, **Então** o foco permanece no botão toggle (nunca salta para o `body`) |
| CA19 | Itens 14/15, D11i + RF7/RF22 | **Dado** a tela em carregando ou com erro, **Quando** ela renderizar, **Então** o toggle do checklist e o controle geral do extrato permanecem **visíveis e inertes** (clique não altera estado; **sem blocos renderizados, com o rótulo fixo** — D16); os toggles individuais permanecem visíveis e inertes **apenas quando seus respectivos blocos estão efetivamente renderizados** — bloco ainda não carregado ou inexistente não tem toggle individual e nenhum é criado; em erro, mesma distinção conforme os blocos que de fato estiverem renderizados (nenhum controle inventado para dados indisponíveis) |
| CA20 | Itens 14/15, D11f + RF8 | **Dado** qualquer cabeçalho (checklist, "Contas e Cartões", bloco), **Quando** a feature for implementada, **Então** **nenhum** contador de itens aparece |
| CA21 | Itens 14/15, D1 + RF2/RF4 | **Dado** o `localStorage` após usar os controles, **Quando** o conteúdo for inspecionado, **Então** só existem booleanos de preferência de UI (chave do checklist e chaves individuais) — **zero** valores financeiros, lançamentos ou dados de conteúdo e **nenhuma chave do controle geral** (D14) |
| CA22 | Invariante (kickoff) + RF1 | **Dado** uma lista oculta (checklist ou bloco), **Quando** o usuário reabrir, **Então** todos os lançamentos, itens, totais e alertas continuam exatamente como estavam — nada foi apagado, alterado ou deixado de processar durante a ocultação (totais por bloco, saldo do mês e estouros calculados com os mesmos dados) |
| CA23 | Escopo fechado | **Dado** o diff da feature, **Quando** revisto, **Então** itens 16, 19, 20 e o restante do backlog permanecem **sem alteração**; `useAccountAggregation.ts` intocado; nenhuma migração criada (inteiro `0020` segue livre) |
| CA24 | Gate | **Dado** a spec, **Então** está em texto natural com **zero blocos de código** e zero pontos abertos (gate do guardian); suite completa verde com cobertura ≥ 80% (gate de TESTING → REVIEW) |
| CA25 | D13 bloco 1 + RF18 | **Dado** a aba Lançamentos (`/pluto/transactions`) com anos e meses disponíveis, **Quando** a tela renderizar, **Então** os seletores de **Ano** e **Mês** aparecem na **mesma linha do título** "Lançamentos" (alinhados à direita) e **não** existe mais uma linha separada de seletores no topo do conteúdo; o subtítulo permanece abaixo do título |
| CA26 | D13 bloco 1 + RF18/D17 | **Dado** as abas Orçamento Anual e Meses e Períodos, **Quando** cada uma renderizar, **Então** seus seletores (Ajuste + Ano; Ano) aparecem na mesma linha do respectivo título, sem linha separada de seletores no conteúdo; **Dado** a raiz `/pluto`, **Então** continua sendo redirect neutro sem título nem seletores |
| CA27 | D13 bloco 2 + RF19 | **Dado** o card do checklist em qualquer largura, **Quando** a tela renderizar, **Então** o cabeçalho contém **apenas** o bloco de título (título + subtítulo) e o controle de visibilidade em ícone — sem espreitamento — e o botão "Adicionar Item" **não** está no cabeçalho (está dentro do painel — CA30) |
| CA28 | D13 + RF20 | **Dado** o toggle do checklist ou qualquer toggle individual do extrato, **Quando** a tela renderizar, **Então** o controle é um **ícone de olho** (lista visível) ou **olho riscado** (lista oculta) com `aria-label` **e** tooltip (`title`) iguais ao rótulo acessível fixo ("Mostrar ou ocultar lista do checklist" / "Mostrar ou ocultar lançamentos de <nome da conta>"), `aria-expanded` da **própria** preferência, **sem** texto rotulador visível e **sem** contador |
| CA29 | D13 + D7 + RF12 | **Dado** o checklist com estouro e o painel visível, **Quando** a tela renderizar, **Então** os alertas de extrapolação aparecem **acima** da lista de itens, dentro da área rolável; **Dado** o toggle ocultando, **Então** alertas e lista somem juntos |
| CA30 | D13/D18 + RF21 | **Dado** o mês aberto e o painel do checklist visível, **Quando** a tela renderizar, **Então** o botão "Adicionar Item" está **dentro do painel**, abaixo da área rolável; **Dado** o painel oculto, **Então** o botão não está no DOM; ao reabrir o painel, ele volta; **Dado** o mês fechado, **Então** o botão não existe (condição preservada) |
| CA31 | D13/D18 + RF21 | **Dado** um bloco do extrato com o painel visível, **Quando** a tela renderizar, **Então** o botão "+ Nova Transação" está **dentro do painel do bloco**, abaixo da área rolável (não há mais rodapé fora do ocultável); **Dado** o painel oculto, **Então** o botão não está no DOM; ao reabrir, ele volta |
| CA32 | D12 + RF15.3 | **Dado** o extrato com blocos renderizados, **Quando** **pelo menos um** bloco estiver oculto, **Então** o controle geral oferece **"Mostrar todos"**; **Dado** **todos** os blocos visíveis, **Então** ele oferece **"Ocultar todos"**; **Dado** o rótulo "Mostrar todos", **Quando** o usuário acionar, **Então** todos os blocos ficam visíveis e o rótulo passa a "Ocultar todos" |
| CA33 | D12/D14 + RF15.2/RF17 | **Dado** o controle geral acionado, **Quando** a ação em massa executar, **Então** **cada** chave individual dos blocos renderizados é gravada com o estado-alvo (visível em "Mostrar todos"; oculta em "Ocultar todos") e **nenhuma** chave geral é lida ou gravada — busca por `statement.global` em `app/`, `components/` e `lib/` retorna **0** em código vivo |
| CA34 | D12 + RF15.4/15.5 | **Dado** todos os blocos visíveis após "Mostrar todos", **Quando** o usuário ocultar um bloco pelo toggle individual, **Então** só aquele bloco some, os demais permanecem visíveis, nenhuma ação em massa é disparada e o rótulo do geral volta a "Mostrar todos" |
| CA35 | D4/D12 + RF3 | **Dado** navegador sem chaves gravadas e o extrato carregado, **Quando** a tela renderizar, **Então** todos os blocos estão ocultos e o controle geral exibe **"Mostrar todos"** (1ª visita: tudo fechado) |
| CA36 | D16 + RF22 | **Dado** o extrato sem blocos renderizados (primeira carga, erro sem blocos ou nenhuma conta cadastrada), **Quando** a tela renderizar, **Então** o controle geral permanece **visível e inerte** com o **rótulo fixo** "Mostrar ou ocultar lançamentos de todas as contas e cartões" — nenhum rótulo derivado é exibido sem blocos |
| CA37 | D21 + RF22 | **Dado** a página de Lançamentos renderizada no servidor e no primeiro render do cliente (antes do efeito de montagem), **Quando** comparar, **Então** os dois renders são **idênticos** e o rótulo do controle geral deriva do padrão oculto ("Mostrar todos" quando há blocos; rótulo fixo quando não há); a leitura pós-mount pode trocar o rótulo (efeito aceito, sem divergência de hidratação) |
| CA38 | D9/D14 + RF2/RF4 | **Dado** o `localStorage` após usar todos os controles, **Quando** o conteúdo for inspecionado, **Então** existem apenas as chaves booleanas do checklist e as individuais por bloco (leitura estrita preservada: ausente/inválido → oculto), **nenhuma** chave do controle geral e nenhum valor de dado financeiro |

---

## 7. Cenários de Edge Case (Dado / Quando / Então)

1. **Primeira visita:** Dado um navegador que nunca abriu a tela, Quando a página carregar, Então checklist oculto e **todos** os blocos ocultos — tudo fechado, padrão único (D4) — e o controle geral do extrato exibe **"Mostrar todos"** (rótulo derivado do estado todo-oculto — D12/RF15.3).
2. **Chave inválida/corrompida:** Dado um valor que não é booleano verdadeiro/falso gravado numa chave, Quando a tela ler, Então o padrão é OCULTO — nenhum erro em tempo de execução (D9).
3. **Dispositivo novo / outro navegador:** Dado acesso em um navegador ou dispositivo sem as chaves, Quando a tela carregar, Então tudo nasce oculto (D9).
4. **Troca de mês/ano com preferência salva:** Dado o checklist com preferência "visível" gravada, Quando o usuário trocar de mês e/ou ano na tela, Então a preferência permanece (as chaves de D9 não têm dimensão de mês/ano) — mesma regra para as chaves individuais dos blocos do extrato (não existe chave do geral — D14) e para o rótulo do controle geral, que é recalculado.
5. **Checklist vazio:** Dado o mês sem itens de checklist, Quando a tela abrir, Então o toggle está visível; com ele oculto, a mensagem de vazio não aparece; ao reabrir, volta (D10).
6. **Bloco sem lançamentos:** Dado um cartão/conta sem lançamentos no mês, Quando a tela abrir, Então o toggle individual do bloco está visível; oculto, some a mensagem "Nenhum lançamento…"; ao reabrir, volta (D10).
7. **Sem contas cadastradas (extrato vazio):** Dado nenhum cartão/conta cadastrado, Quando a página carregar, Então o cabeçalho "Contas e Cartões" e o controle geral continuam visíveis (o cabeçalho renderiza também no estado vazio e no loading — `AccountCardGrid.tsx:62–82`), ficando **inerte** e com **rótulo fixo** durante o carregando e no vazio (D11i/D16/RF22); como não há blocos, **não existe toggle individual** e nenhum é criado para bloco inexistente (RF7); o CTA "Cadastrar Primeira Conta ou Cartão" permanece inalterado.
8. **Carregando/erro:** Dado a página em carregando ou com mensagem de erro, Quando renderizar, Então o toggle do checklist e o controle geral permanecem **visíveis e inertes** (sem blocos renderizados, com **rótulo fixo** — D16); os toggles individuais permanecem visíveis e inertes **apenas quando seus respectivos blocos estão efetivamente renderizados** — blocos ainda não carregados (ou inexistentes) não têm toggle individual e nenhum é inventado; em erro, mesma distinção conforme os blocos que de fato estiverem renderizados (D11i, RF7); a mensagem de erro da página (`app/pluto/transactions/page.tsx:96–100`) não é alterada.
9. **Alertas de estouro com lista oculta:** Dado o checklist com categorias em estouro, Quando a lista estiver oculta, Então os alertas também estão ocultos (estão dentro da área rolável/toggle — D7); ao reabrir, os alertas voltam junto com as linhas.
10. **Alertas sem estouro:** Dado `overflowCategories` vazio, Então `ChecklistOverflowAlerts` continua retornando `null` — comportamento inalterado (`ChecklistOverflowAlerts.tsx:10`).
11. **Clique individual em qualquer estado (SUBSTITUI "global fechado + clique no individual"):** Dado o extrato com blocos em qualquer combinação de estados e o controle geral em qualquer rótulo, Quando o usuário clicar no toggle individual de um bloco, Então apenas aquele bloco alterna — independentemente dos demais e do geral (a regra `global && individual` não existe mais) — e o rótulo do geral é recalculado a partir do novo conjunto (D12/RF15).
12. **Empate de ordenação (item 13):** Dado duas linhas com a mesma chave `normalizeName`, Quando a tabela ordenar, Então a ordem original entre elas é preservada (desempate estável — D5).
13. **Nomes com acento/caixa (item 13):** Dado "Alimentação" e "aluguel", Quando a lista ordenar, Então "Alimentação" vem antes de "aluguel" (caixa e acento ignorados na chave de comparação — D5).
14. **Ordenação só na tela (item 13):** Dado o retorno de `getBudgets` (que continua com `.order("category_id")`), Quando a página renderizar, Então a ordem **exibida** é alfabética sem que o repositório tenha sido alterado (D6).
15. **Ação em massa e independência posterior (SUBSTITUI "reabertura preserva o que estava aberto"):** Dado o extrato com três blocos (dois visíveis e um oculto), Quando o usuário acionar "Ocultar todos", Então os três são ocultados — as três chaves individuais são gravadas como ocultas (sobrescrita deliberada — RF15.5); Quando acionar "Mostrar todos", Então os três ficam visíveis; Quando então ocultar apenas um pelo toggle individual, Então os outros dois permanecem visíveis e o rótulo do geral volta a "Mostrar todos" — a massa define o estado-alvo de cada chave e a independência vale **depois** dela (D12/RF15.4).
16. **Hidratação/SSR do rótulo do geral:** Dado um revisitante com todas as preferências salvas como visíveis, Quando a página renderizar no servidor e no primeiro render do cliente (antes do efeito de montagem), Então o rótulo do controle geral é "Mostrar todos" nos dois (padrão oculto — primeiro render idêntico, CA37); Quando o efeito de montagem aplicar as preferências, Então o rótulo passa a "Ocultar todos" — troca pós-mount aceita (D21, mesma classe do piscar oculto→visível já aceito no plano).
17. **Chave legada do controle geral:** Dado um navegador que tenha gravada a chave `pluto.visibility.statement.global` (v1 aprovada não publicada ou ambiente de desenvolvimento), Quando a tela carregar, Então o valor é ignorado — nenhum efeito, nenhum erro em tempo de execução e **nenhuma migração**; o comportamento deriva exclusivamente das chaves individuais (D14/RF17).
18. **Recarga (troca de mês/ano) com preferências salvas:** Dado o extrato com blocos visíveis e o usuário trocando de mês ou ano, Durante o carregamento os blocos saem do ar (ramo de loading), Então o controle geral fica visível e inerte com **rótulo fixo** (D16/RF22); Quando a carga termina, Os blocos voltam, os individuais reaparecem com as preferências salvas (sem dimensão de mês/ano — edge 4) e o rótulo do geral é recalculado.

---

## 8. Pontos de Impacto na Codebase (orientação de plano — sem decisão de implementação)

**Item 13 (inalterado):**

- `components/pluto/BudgetTables.tsx` — ponto de aplicação da ordenação de apresentação do item 13 (`renderTable`, linhas 95–132; listas em 137 e 141).

**Layout da linha do título (RF18/RF19/RF21 — rodada 2):**

- `components/layout/ModuleLayout.tsx` — o cabeçalho da página (`:91–102`; h1 `:93–97` + subtítulo `:98–100`) é onde a linha do título ganha os seletores; é **compartilhado** por `PlutoLayout`, `MilonLayout` e `HestiaLayout` — qualquer slot/prop novo deve ser **opt-in**, sem efeito visual nos demais módulos (escolha de plano; alternativa = a página montar o próprio cabeçalho, com custo de duplicação de composição).
- `components/layout/PlutoLayout.tsx` — repasse do slot de linha do título para as três abas do Pluto.
- `app/pluto/transactions/page.tsx` — `YearMonthSelector` (`:71–78`) sai do conteúdo para a linha do título.
- `app/pluto/budget/page.tsx` — `BudgetSelectors` (`:31–37`) sai do conteúdo para a linha do título.
- `app/pluto/months/page.tsx` — o select de Ano (`:25–37`) sai do conteúdo para a linha do título.
- `components/pluto/YearMonthSelector.tsx` e `components/pluto/BudgetSelectors.tsx` — reposicionamento sem mudança de props; a divisória própria (`YearMonthSelector.tsx:29`, `border-b pb-4`) deixa de existir como linha separada (a divisória do cabeçalho do layout permanece).

**Itens 14/15 — visibilidade, alturas e botões (rodada 2):**

- `components/pluto/ChecklistCard.tsx` — cabeçalho (`:91–124`) reduzido a título + ícone (RF19/RF20); "Adicionar Item" (`:103–108`) sai do cabeçalho para dentro do painel (RF21); painel (`:126–158`) ganha alertas **no topo** (`:156` montado antes da lista), teto `max-h-40` → `max-h-80` (`:127`, D15) e o botão Adicionar abaixo da área rolável; mensagem de vazio (`:128–131`) permanece dentro do ocultável; `ChecklistCardModals` (`:160–174`) permanece fora.
- `components/pluto/ChecklistOverflowAlerts.tsx` — inalterado (early return `null` sem estouro — edge 10); só muda a ordem de montagem (D7/D13); o ajuste do seu espaçamento interno ao ser montado no topo é apresentação do plano.
- `components/pluto/AccountCardGrid.tsx` — controle geral (`:67–77`) vira **ação em massa** com rótulo dinâmico "Mostrar todos"/"Ocultar todos" (D12/D20 — sem chave própria, sem `aria-expanded`, inerte com rótulo fixo quando não há blocos); toggle individual (`:179–189`) vira **ícone** com `aria-label`/tooltip fixos (RF20); a composição `areaVisivel = globalVisible && blockVisible` (`:158`) é **eliminada** — visibilidade efetiva = só a preferência do bloco (RF15.1); área rolável `max-h-40` → `max-h-80` (`:206`); "+ Nova Transação" (`:281–290`) sai do rodapé para dentro do painel ocultável (RF21); `loading` (`:84–87`), ramos `:88–114`, nome/badge/total do bloco (`:163–202`) e "+ Nova Conta / Cartão" (`:78–80`) preservados.
- `lib/pluto/visibility-prefs.ts` — **remoção** de `statementGlobalVisibilityKey` (`:36–38`) e da constante (`:26`) (D14); `checklistVisibilityKey`, `statementAccountVisibilityKey` e a serialização estrita de booleano permanecem; namespace `pluto.visibility.*` definido no plano (DT-P2) segue valendo para as chaves restantes.
- `lib/pluto/hooks/useVisibilityPreference.ts` — permanece a porta por chave; o estado do controle geral passa a ser **derivado** dos individuais e a ação em massa grava várias chaves (leitura/escrita repetida — a forma exata é decisão de plano).
- `app/pluto/transactions/page.tsx` — composição atual inalterada em regra (`ChecklistCard` `:80–94`, `AccountCardGrid` `:137–148`, banner de erro `:96–100`); só muda a montagem dos seletores na linha do título (RF18). Página enxuta, sem regra nova de dados.
- `lib/pluto/utils.ts` — **reaproveitado** (import de `normalizeName`, já exportada) — **não alterado**.
- Testes: espelhos `__tests__/components/pluto/BudgetTables.test.tsx`, `ChecklistCard.test.tsx`, `AccountCardGrid.test.tsx` + varredura completa de `__tests__/` no plano (premissa 19); **casos que assumiam a semântica antiga (`global && individual`; CA10–CA12, edges 11 e 15), alertas abaixo da lista, botões no cabeçalho/rodapé e teto `max-h-40` são reescritos** (R5); testes novos: linha do título (uma por aba), ícones acessíveis, botões dentro dos painéis, massa/rótulo derivado, rótulo fixo sem blocos e hidratação do rótulo (CA25–CA38).
- **Intocados por decisão:** `lib/pluto/repositories/budget.ts` (D6), `lib/pluto/hooks/useBudgetOverview.ts`, `lib/pluto/hooks/useAccountAggregation.ts` (item 16 concluído), `lib/pluto/types.ts`, `BudgetComparisonSection.tsx`/`useBudgetComparison.ts` (item 20), `ChecklistItemRow`, modais, migrações.

---

## 9. Fora de Escopo (YAGNI)

1. **Item 16** (desempate do extrato por inclusão) — **já concluído** em 2026-11-15 (backlog do módulo); `useAccountAggregation.ts` não recebe nenhuma alteração.
2. **Item 19** (aba própria de manutenção de categorias) — fora.
3. **Item 20** (categorias alfabéticas nas caixas de Receita/Despesa da tela de **Lançamentos**) — outra superfície (`BudgetComparisonSection.tsx` + `useBudgetComparison.ts`), fora.
4. **Todos os demais itens do backlog de Pluto** — escopo fechado nos 3 itens; qualquer outro item é não-objetivo.
5. **Pluto 12** — os itens 13/14/15 foram declarados não-objetivo da spec 12 (§7.1); nada naquela spec é reaberto por esta.
6. **Contador de itens nos cabeçalhos** (D11f) — não-objetivo YAGNI.
7. **Qualquer persistência de dado financeiro/lanceamento** no `localStorage` (D1) — proibida; só booleanos de UI.
8. **Qualquer migração de banco** — sem DDL previsto; inteiro `0020` segue livre (premissa 17, a validar no plano).
9. **Collator locale pt-BR ou ordem bruta de código** para a ordenação do 13 (D5 — B e C descartadas).
10. **Modal de confirmação** em qualquer toggle (D11d) e **foco no body** pós-clique (D11b).
11. **Valores distintos de teto por lista** (D8 — alternativa C descartada): checklist e blocos usam o **mesmo** teto. *(Atualizado em 2026-11-26 — D15: o valor do teto único subiu de `max-h-40` para `max-h-80` por pedido do humano no feedback; o descarte de B/C valia para a escolha do discovery.)*
12. **Chave única com objeto** no `localStorage` (D9 — descartada).
13. **Toggle só nasce com itens** ou **mensagem de vazio fora da área ocultável** (D10 — B e C descartadas).
14. **Alertas fixos abaixo da área ou visíveis com a lista oculta** (D7 — A e C descartadas).
15. **Controle somente-global ou somente-por-bloco** no extrato (D2 — descartadas).
16. **Alterar o repositório `getBudgets`/`budget.ts` ou qualquer leitura de orçamento** (D6).
17. **Qualquer mudança em cálculos, regras de domínio, identidade de categorias/contas, ciclo de vida de mês, saldo, conciliação ou RLS.**
18. **Chave própria do controle geral do extrato** e qualquer regra de visibilidade efetiva `global && individual` (D12/D14 — revogados em 2026-11-26; o geral é ação em massa sem estado próprio).
19. **Alinhamento da linha de título em abas de outros módulos** (Mílon/Hestia — fora do escopo fechado desta feature; D17).

---

## 10. Alternativas Consideradas (registro histórico das escolhas do discovery — sem código)

Todas abaixo escolhidas **pelo humano**; registro histórico, nenhuma decisão nova nesta seção.

| Turno | Alternativa escolhida | Alternativas descartadas (e por quê) |
|---|---|---|
| 2 (D2) — estrutura do item 15 | **Dois níveis**: global no topo + toggle individual por bloco (global comanda a visibilidade geral preservando o controle individual) | Somente-global (perde granularidade por bloco); somente-por-bloco (sem visão geral rápida) — **[Substituída em 2026-11-26 — D12:** dois níveis mantidos; o controle geral virou **ação em massa** sem estado-pai, com rótulo derivado (ver §13).**]** |
| 5 (D5) — comparação do item 13 | **(A) `normalizeName` como chave de comparação + desempate estável** — reaproveita a identidade da Pluto 11 | **(B)** collator locale pt-BR — regra de locale diferente da identidade do módulo; **(C)** ordem bruta de código — ignora acento/caixa, contradiz "á = a" |
| 6 (D6) — alcance do item 13 | **Ordenação apenas de apresentação** (regra de tela) | Ordenação persistida/na leitura — reabriria repositório e passaria a exigir ordem em toda leitura futura (critério mínimo do kickoff apresentação × persistida, fechado aqui) |
| 7 (D7) — geometria dos alertas | **(B) alertas DENTRO da área rolável** (rolam e somem com a lista) | **(A)** alertas fixos abaixo da área (não rolam com as linhas); **(C)** alerta fora do toggle (ficaria visível com a lista oculta, contradiz ocultar) — **[Atualizada em 2026-11-26 — D13:** mantém "dentro da área rolável"; muda só a ordem — alertas **acima** da lista.**]** |
| 8 (D8) — teto de altura | **(A) critério único `max-h-40`** para o checklist e para cada lista de bloco | **(B)** teto maior único; **(C)** valores distintos por lista — dois critérios sem necessidade — **[Atualizado em 2026-11-26 — D13/D15:** valor do teto único `max-h-40` → `max-h-80`; critério único mantido.**]** |
| 9 (D9) — persistência | **(A) uma chave separada por preferência, booleano puro** (redefinir uma não afeta as demais; fallback oculto) | **(B)** chave única com objeto (acoplaria preferências; corromperia tudo junto) — **[Atualizada em 2026-11-26 — D14:** chave do controle **geral** removida; checklist e individuais mantidas; sem migração.**]** |
| 10 (D10) — estado vazio | **(A) toggle sempre visível, inclusive vazio, escondendo também a mensagem de vazio** | **(B)** toggle só nasce com itens (sumiria o controle quando mais se precisa); **(C)** mensagem de vazio fora da área ocultável (ficaria visível com a lista oculta) |
| 11 (D11) — fechamento | **(d)** clique direto sem modal; **(b)** foco permanece no toggle; **(i)** toggle visível e inerte em carregando/erro; **(f)** contador = não-objetivo | Confirmação por modal (peso desnecessário para ação reversível/só visual); foco no body (perde o ponto de ação); contador de itens (YAGNI) |
| 1 (D1) e 4 (D4) | localStorage só de UI (booleanos de preferência) + estado inicial **tudo fechado** | Armazenar qualquer conteúdo de dado (proibido); estado inicial aberto ou misto (padrão único decidido pelo humano) |
| Rodada 2 (2026-11-26, D12 — feedback humano) — semântica do extrato | **Independência total dos toggles individuais + controle geral como ação em massa que grava o estado-alvo em cada chave individual + rótulo derivado ("Mostrar todos"/"Ocultar todos")** | Estado-pai `global && individual` (comportamento apontado como incorreto pelo humano); chave própria do geral (revogada — D14); rótulo fixo do geral com blocos renderizados |
| Rodada 2 (2026-11-26, D13 — feedback humano) — layout | Título + seletores na mesma linha (3 abas do Pluto); cabeçalho do checklist só título + ícone; "Adicionar Item" e "+ Nova Transação" dentro dos painéis; alertas acima da lista; teto `max-h-80`; ícones de olho acessíveis | Seletores em linha separada; botões no cabeçalho/rodapé; alertas abaixo da lista; teto `max-h-40`; controles textuais |

---

## 11. Riscos e Dependências

- **R1 — namespace de `localStorage` inédito:** o repositório nunca usou `localStorage`/`sessionStorage` (grep = 0) — não há convenção de nome, nem helper, nem padrão de teste a seguir; o namespace/chaves são decisão de plano (premissa 18) e podem vir a ser questionados na revisão de arquitetura.
- **R2 — migração:** a leitura atual é de que **nenhuma** migração é necessária (só UI + `localStorage`), mas isso é **premissa a validar pela Atena no plano** (premissa 17) — não é certeza da spec; se o plano detectar necessidade de DDL, o inteiro `0020` é o candidato e a decisão volta ao humano.
- **R3 — semântica dos toggles (refutada na homologação 2026-11-26):** a leitura inicial "global comanda a visibilidade geral preservando o controle individual" (`global && individual`) foi **refutada pelo humano na 1ª homologação** e sai daqui como leitura de RF15, CA10, CA11, CA12, edge 11, edge 15 e da premissa 12 (estado pós-implementação a corrigir — §4) (Δ da rodada 2 em §13). A implementação existente lega a semântica antiga e a suíte de visibilidade cobre exatamente ela — qualquer divergência da leitura nova (por exemplo, tentar "vencer" o visível individual com a ação em massa) volta a este ponto e é bloqueada; a regra nova está fixada como restrição testável (RF15.1) para ser refutada em teste, não em interpretação.
- **R4 — identificação do bloco na chave individual:** id vs nome da conta/cartão é decisão de plano; se escolhido nome, renomear a conta invalida a chave antiga → cai no fallback **oculto** (D9), sem perda de dado (só preferência).
- **R5 — testes existentes:** espelhos conhecidos (`BudgetTables`, `ChecklistCard`, `AccountCardGrid`) podem assumir a lista sempre visível, os alertas na posição atual (abaixo) ou a ordem atual das tabelas — e, na rodada 2, também a **semântica antiga `global && individual`**, o **botão geral com chave própria**, os **botões no cabeçalho/rodapé** e o **teto `max-h-40`**; varredura completa e reescrita desses casos são pendência do plano (premissa 19, R3 e §13).
- **R6 — escopo:** o maior risco é o deslize para itens 16/19/20 ou para "melhorias" não decididas — travado pelas seções 2 e 9 e pelo CA23.
- **R7 — impacto transversal do cabeçalho (rodada 2):** a linha do título (RF18–RF21) passa por `ModuleLayout`, **compartilhado** com Mílon e Hestia — se o slot novo virar obrigatório, os demais módulos ficam sem título (CA37) e a alteração sai do escopo fechado desta feature. Mitigação registrada: o cabeçalho é opt-in (`pageTitle` segue como fonte do texto e os demais módulos não montam a linha); alternativa descartada — cada aba da Pluto montar o próprio cabeçalho (duplicaria composição e afastaria o padrão do módulo, §8).
- **Dependências:** nenhuma feature bloqueante. A Pluto 11 (identidade `(nome normalizado, tipo)`, migração 0019 aplicada) é **pré-condição histórica** da chave `normalizeName` do item 13; a Pluto 12 (entregue 2026-11-15) fornece o extrato em coluna única e o item 16 concluído — esta feature não altera nada dela. Sem dependência de fase: para após `approve-spec` (checkpoint 1).

---

## 12. Checklist de Discovery (dimensões)

| Dimensão | Confirmação |
|---|---|
| (a) Dor, usuário e cenário real | Confirmada — objetivo prático do turno 3: alfabético facilita achar; toggles reduzem rolagem ocultando temporariamente (seção 1) |
| (b) Jornada passo a passo | Confirmada — Orçamento Anual com listas ordenadas; Lançamentos com **título + seletores na mesma linha** (rodada 2, D13) e checklist/extrato ocultáveis por clique direto; estados vazio/carregando/erro cobertos por D10/D11i e pelo controle geral inerte (D16) (seções 2, 6, 7) |
| (c) Regras de dados e validações | Confirmadas — `normalizeName` + desempate estável (D5); ordenação só de apresentação (D6); localStorage booleano com fallback oculto (D1/D9); invariante de ocultação visual (RF1) |
| (d) Destrutivas e cascata | Confirmadas — **nada destrutivo**: ocultar é reversível e só visual; sem exclusão, sem escrita de dado, sem modal (D11d, RF1) |
| (e) Limites e ordenação | Confirmadas — escopo exato dos 3 itens (seção 2), repositório e demais telas fora (D6, seção 9), teto único `max-h-80` (D8/D15) |
| (f) YAGNI explícito | Confirmado — os 19 itens da seção 9 (inclui contador, modal, chave única, chave do geral revogada, abas de outros módulos e alternativas B/C) |
| (g) Modelo de domínio | Confirmado — diagrama da seção 3: **nenhuma entidade nova**, só booleanos de UI em localStorage |
| (h) Premissas técnicas | Validadas — tabela da seção 4 (1–16 de leitura verificada nesta spec; 17–19 marcadas como pendência de plano, sem efeito em requisito; 20–24 acrescidas na rodada 2 como leitura desta revisão) |
| (i) Cenários de edge case | Confirmados — seção 7 (18 cenários: primeira visita, chave corrompida, dispositivo novo, vazios, carregando/erro, troca de mês/ano, semântica de massa × individual, empates, alertas, chave legada, rótulo fixo sem blocos e hidratação do rótulo) |

**Validada com Humano?** Sim — as 11 decisões (D1–D11), o escopo fechado nos itens 13/14/15 e o invariante do kickoff foram confirmados pelo humano no discovery de 2026-11-19 a 2026-11-22 (context.json, `decisions` e `history`, turnos 1–11), encerrado com autorização explícita para produção desta spec e **parada estrita no checkpoint 1 (`approve-spec`)** — sem planejamento nem implementação sem aprovação explícita. Nenhuma hipótese aberta permanece nesta spec; as três pendências de plano (premissas 17–19) são de confirmação técnica pela Atena e não alteram requisito algum.

**Revalidação da rodada 2 (2026-11-26):** o feedback verbatim da 1ª homologação foi incorporado com **novas confirmações por dimensão** — (b) com a linha do título (D13), (e) com o teto `max-h-80` (D15) e (f)/(i) com os itens e cenários acrescidos (§13); as dimensões (a), (c), (d), (g) e (h) permanecem confirmadas como na rodada 1, com (h) ampliada pelas premissas 20–24. As decisões D12–D21 (§13.3) são **novas rodadas de decisão do humano** sobre os pontos levantados pelo feedback; as decisões D1–D11 não-confirmadas continuariam sendo hipótese aberta — nenhuma permaneceu sem confirmação. Escopo segue fechado nos itens 13/14/15 e a parada obrigatória continua no checkpoint 1 (`approve-spec`), agora sobre esta versão revisada.

---

## 13. Delta da rodada de revisão (feedback da 1ª homologação — 2026-11-26)

Esta seção é o **registro explícito do que mudou e do que permanece** nesta versão da spec (v2 da rodada), incorporando o feedback verbatim da 1ª homologação de 2026-11-26. Nada foi apagado: toda decisão substituída está marcada **com data** no lugar onde existia (§3, §4, §5, §6, §7, §10) e o texto original continua visível como registro histórico. Nenhum arquivo além deste `spec.md` foi tocado nesta rodada (o `plan.md` permanece com a v1 aprovada e será reescrito pela Atena — §13.1, linha 7).

### 13.1 O que MUDA

| # | De (v1, aprovada) | Para (rodada 2) | Onde está marcado |
|---|---|---|---|
| 1 | Semântica do extrato (D2/RF15): "global comanda a visibilidade geral preservando o controle individual", efetiva = `global && individual` | **Independência total** dos toggles individuais + controle geral como **ação em massa** que grava o estado-alvo em cada chave individual + rótulo derivado | D2 (§10), RF15 (§5), edge 11 e edge 15 (§7), premissa 12 (§4), R3 (§11) |
| 2 | Chave própria do controle geral `pluto.visibility.statement.global` (D9/RF17) | **Removida** — o geral não tem estado persistido; estado sempre derivado dos individuais | D9 (§10), RF4/RF17 (§5), §3, edge 17 (§7), CA33/CA38 (§6) |
| 3 | Rótulo do controle geral fixo em "Mostrar todos" (D11/RF14) | Rótulo **dinâmico** "Mostrar todos"/"Ocultar todos" (D20); `aria-label`/tooltip permanecem **fixos** | RF14 (§5), CA32 (§6), D11 (§10) |
| 4 | Alertas de estouro **abaixo** da lista (D7) | Alertas **acima** da lista, ainda dentro da área rolável (rolam e somem junto) | D7 (§10), RF12 (§5), CA7/CA29 (§6) |
| 5 | Teto único `max-h-40` (D8) | Teto único `max-h-80` (D15) — dobra exata no extrato e ~4–5 itens no checklist | D8 (§10), RF13/RF16 (§5), premissa 8 (§4), §9 item 11 |
| 6 | Layout: título da página; seletores como linha separada no conteúdo; "Adicionar Item" no cabeçalho do card; "+ Nova Transação" no rodapé do grid | **Título + seletores na mesma linha** nas 3 abas do Pluto (D13/D17); cabeçalho do card só título + ícone; botões de ação **dentro do painel ocultável**, abaixo da área rolável (D18) | RF18–RF21 (§5), CA25–CA31 (§6), §8, §2 |
| 7 | `plan.md` v1 vigente: **DT-P5** escolhe a visibilidade efetiva `global && individual` e o contrato de chaves (DT-P1/DT-P2) inclui `statementGlobalVisibilityKey()` | **Revogadas pela D12/D14** — o plano será reescrito pela Atena; **`plan.md` NÃO foi editado nesta rodada** (escopo restrito ao `spec.md`) | §13.3 (D12/D14), §8 |
| 8 | Testes existentes cobrindo a semântica antiga, alertas abaixo, botões no cabeçalho/rodapé e teto `max-h-40` | Casos **reescritos** para a leitura nova + testes novos (CA25–CA38) | §8, R5 (§11), premissa 19 (§4) |
| 9 | R3 = "outra semântica precisa ser refutada no `approve-spec`"; R5 = varredura de posição/ordem | R3 = semântica antiga **refutada pela homologação** (leitura de RF15/CA10–CA12/edges 11 e 15); R5 estendido para os testes legados; **R7 novo** (impacto transversal do cabeçalho) | §11 |
| 10 | Números: RF1–RF13, CA1–CA24, edges 1–15, D1–D11, 17 itens fora de escopo, 15 cenários, 19 premissas | RF1–RF22, CA1–CA38, edges 1–18, D1–D21, 19 itens fora de escopo, 18 cenários, 24 premissas | §4–§12 |

### 13.2 O que PERMANECE (preservado literalmente)

- **Escopo fechado** nos itens 13/14/15 e todas as entradas da seção 9 — a rodada **acrescentou** itens ao YAGNI (17 → 19), nunca reduziu.
- **Decisões intactas:** D1 (localStorage só de booleanos de UI), D4 (estado inicial tudo fechado), D5/D6 (chave `normalizeName` + ordenação só de apresentação — item 13 intocado), D10 (toggle sempre visível, inclusive vazio, escondendo a mensagem), D11 na essência (clique direto sem modal, foco permanece no toggle, controles visíveis e inertes em carregando/erro, contador fora) — com a única ressalva do rótulo do geral (D20).
- **D9 preservado no que resta:** uma chave separada por preferência, booleano puro, ausente/inválido → oculto; só a chave do **geral** saiu (D14).
- **D7 preservado na essência:** alertas continuam **dentro** da área rolável (rolam e somem com a lista); mudou apenas a ordem (D13).
- **D8 preservado no critério:** um **único** teto para todas as áreas roláveis; mudou apenas o valor (D15).
- **Requisitos não tocados:** RF1 (invariante do kickoff), RF2, RF5, RF6, RF8, RF9, RF10 e RF11 permanecem literalmente como na v1; RF14 preserva o desenho de **dois níveis** (mudou só o rótulo e a forma do geral — D20); RF18–RF22 são **acrescentos** de layout/estado do geral, não alterações de regra de dados.
- **Critérios intactos:** CA1–CA6, CA18, CA20, CA22–CA24; CA17/CA19/CA21 só ganharam o desdobramento do rótulo fixo e da ausência da chave geral.
- **Edges intactos na regra:** 2, 3, 5, 6, 9, 10, 12, 13 e 14 (chave inválida, dispositivo novo, vazios, alertas, empates, acento/caixa, ordenação só na tela) — o edge 4 perdeu apenas a menção obsoleta ao "global", mantida integralmente a regra de que as chaves não têm dimensão de mês/ano.
- **Decisões de processo:** sem escrita de dado financeiro no `localStorage`, **sem migração** (inteiro `0020` segue livre), sem alteração de repositório/domínio/RLS, sem modal, sem contador, sem coluna nova.
- **Padrões transversais:** async state centralizado, token `font-display` em títulos de conteúdo, `ModuleLayout` opt-in, caminho UI → `db`/`hooks` → `repositories`, testes espelhando o path.

### 13.3 Decisões novas da rodada (D12–D21) — escolha e justificativa

| Decisão | Escolha | Justificativa | Alternativas descartadas |
|---|---|---|---|
| **D12** — semântica do extrato (humano, verbatim) | Independência total dos individuais; geral = ação em massa gravando o estado-alvo em **cada** chave individual dos blocos renderizados; rótulo derivado (≥1 oculto → "Mostrar todos"; todos visíveis → "Ocultar todos"); massa sobrescreve deliberadamente e a independência vale **depois** dela | Correção determinada pelo humano na 1ª homologação (feedback verbatim): a semântica `global && individual` foi apontada como **incorreta** — o toggle individual não pode depender do geral | Estado-pai `global && individual` (refutado); chave própria do geral (revogada — D14); rótulo fixo com blocos renderizados |
| **D13** — layout (humano, verbatim) | 3 blocos: (1) título + seletores na mesma linha; (2) checklist = cabeçalho só título + ícone, alertas acima, altura; (3) extrato = ícones, botões nos painéis, altura | Feedback visual do humano: seletores em linha própria polui o topo; cabeçalho do card espreita com o botão "Adicionar Item"; botões no cabeçalho/rodapé ficam fora do que é "os painéis" | Seletores em linha separada; botões mantidos no cabeçalho/rodapé; alertas abaixo; controles textuais nos blocos |
| **D14** — chave do geral (delegada) | **Remoção** de `pluto.visibility.statement.global`; sem migração; chave órfã ignorada (edge 17) | Sem estado-pai não há o que persistir — manter a chave criaria estado que ninguém lê; menos uma chave = menos superfície de invalidação; a v1 aprovada **não foi publicada**, então o resíduo é só de ambiente de dev | Manter a chave gravada e ignorada; renomear/limpar via migração (desnecessária) |
| **D15** — teto de altura (delegada) | `max-h-80` em **todas** as áreas roláveis | Pedido direto do humano no feedback; linhas de checklist com `py-3` medem ~60–70px, então `max-h-40` (10rem = 160px) rendia ~2 itens — pouco para consulta; `max-h-80` (20rem) ≈ 4–5 itens; no extrato é **dobro exato** de `max-h-40`, mantendo a leitura "mesmo teto" | Mantido `max-h-40` (contraria o pedido); teto distinto por lista (quebra o critério único de D8) |
| **D16** — controle geral sem blocos (delegada) | **Visível e inerte** com rótulo fixo "Mostrar ou ocultar lançamentos de todas as contas e cartões" | Loading e vazio são ambos "sem blocos renderizados": decidir diferente em cada um criaria dessimetria (botão em um, ausente no outro); mantém RF7 ("qualquer controle disponível permanece visível e inerte") e CA19 sem redesenho | Oculto no vazio (dessimétrico do loading e contraria D11i); rótulo dinâmico sem blocos (indefinido — não há estado a derivar) |
| **D17** — abas alinhadas (delegada) | Alinhar as **3 abas do Pluto** (Lançamentos: Ano+Mês; Orçamento Anual: Ajuste+Ano; Meses e Períodos: Ano); raiz `/pluto` = redirect neutro (N/A) | O pedido "título + seletores na mesma linha" só faz sentido visual se as abas do mesmo módulo seguirem o mesmo padrão; deixar uma aba diferente seria a próxima homologação apontando | Só a aba de Lançamentos (ficaria inconsistente no módulo); todos os módulos do app (Mílon/Hestia não têm o pedido nem o padrão de seletores no título — escopo fechado) |
| **D18** — botões de ação (delegada) | **Dentro** do painel ocultável, **abaixo** da área rolável (fora da rolagem) | É a única localização que satisfaz ao mesmo tempo o feedback ("dentro dos painéis") e D13 ("a área rolável só lista"); fora da rolagem = nunca escondidos por rolar demais; consequência registrada em §13.4 | Dentro da rolagem (sumiria ao rolar — péssimo para ação); mantidos no cabeçalho/rodapé (fora do painel, contraria o feedback) |
| **D19** — ícones de olho (delegada) | Ícone **por estado** (visível → olho; oculto → olho riscado); `aria-label` e tooltip = os **rótulos fixos** de D11; `aria-expanded` próprio nos individuais; **geral sem `aria-expanded`** | O feedback pediu ícones de olho; o estado do individual reflete o **próprio bloco** (não a massa); reutilizar os textos de D11 como nome acessível evita inventar rótulo novo; `aria-expanded` só anuncia estado que existe (o geral é ação, não abre/fecha um região própria) | Ícone único (não comunica o estado atual); ícone derivado da massa no individual (mentiria sobre o bloco); `aria-expanded` no geral (não há expansão de região própria) |
| **D20** — forma do controle geral (delegada) | **Botão de texto** com o rótulo dinâmico "Mostrar todos"/"Ocultar todos" — sem ícone, sem seta | Com rótulo dinâmico o texto já diz a ação (mais claro que um ícone); ícone de olho ficaria ambíguo no geral (o que está oculto é a massa, não um bloco); sem seta porque não é menu | Ícone + texto (redundante com o rótulo dinâmico); ícone só (ambíguo); select/checkbox (peso desnecessário para ação imediata) |
| **D21** — hidratação do rótulo (delegada) | Primeiro render (servidor e cliente) **idêntico**, derivado do padrão oculto; troca pós-mount **aceita** | Sem estado-persistido síncrono no servidor, derivar do padrão é a única forma de não ter divergência servidor × cliente; a troca é a mesma classe do piscar oculto → visível ao carregar, já aceita no plano | Bloquear render até hidrar (atrasaria todo o conteúdo); renderizar aberto e fechar (piscaria aberto → oculto, pior) |

### 13.4 Consequências registradas (aceitas — não são defeitos)

1. **Botões de ação dentro do painel ocultável (D18):** na primeira visita tudo nasce fechado, então é preciso reabrir o bloco para usar "Adicionar Item" ou "+ Nova Transação". Aceito como preço literal de "dentro dos painéis"; se a homologação apontar, a correção é só reposicionar (não há estado a desfazer).
2. **Troca do rótulo do geral pós-mount (D21):** um revisitante com tudo visível vê "Mostrar todos" no primeiro frame e "Ocultar todos" logo após montar — aceito como a mesma classe do piscar já aprovado no plano.
3. **Chave legada `pluto.visibility.statement.global` (D14):** permanece gravada e **ignorada** em quem já a gravou; sem migração e sem limpeza (YAGNI — edge 17).
4. **Rótulo fixo em loading/erro/vazio (D16):** o controle geral não reflete estado algum nesses ramos porque não há blocos; permanece legível, inerte e sem `aria-expanded` (RF7/RF22).
5. **"Ocultar todos" com todos já ocultos (D12):** regrava oculto em todas as chaves — idempotente, sem efeito colateral e sem confirmação (D11d mantido).
6. **Ação em massa só alcança os blocos renderizados (RF15.2):** blocos ainda não carregados ou inexistentes não têm chave gravada — consistente com RF7/edge 8 (nenhum toggle é inventado para bloco inexistente).
