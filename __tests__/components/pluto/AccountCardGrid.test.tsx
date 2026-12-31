/**
 * Contrato RED da RODADA 2 — Pluto 13/14/15 (tasks.json T13 — reescrito):
 * semântica nova do extrato em `components/pluto/AccountCardGrid.tsx`
 * (independência, ação em massa, rótulo derivado, ícones e layout do bloco).
 *
 * Fonte da verdade: `.agents/modules/pluto/13-14-15-melhorias-orcamento/`
 * - `tasks.json` → task T13 (description itens (A)/(B) 1–13 + acceptanceCriteria);
 * - `plan.md` §Item 15 (geral = ação em massa com rótulo dinâmico/fixo e SEM
 *   `aria-expanded`; subcomponente recebe `visible`/`onToggle` — DT-P11;
 *   visibilidade efetiva = só a preferência do bloco, sem `global &&`;
 *   `max-h-80`; "+ Nova Transação" dentro do painel — DT-P13; ramos/DT-P3d),
 *   §Contratos (`useStatementVisibility` — DT-P10), §Código Legado/Removível
 *   (buscas `global &&`, `max-h-40`, `statementGlobalVisibilityKey`,
 *   `statement.global` → 0) e §Revogações sobre T0–T11 (linha T6/T7 → T13);
 * - `spec.md` RF14–RF16/RF20–RF22, CA10–CA16/CA28/CA31–CA37 e edges 1, 4, 6,
 *   11, 15, 17, 18 (D4/D12/D14/D15/D19/D20/D21).
 *
 * REGRAS DESTE RED (aceitas pelo plano):
 * - **Seeds só de chaves individuais** (`pluto.visibility.statement.account.<id>`)
 *   — a chave geral NÃO existe mais (D14); a legada
 *   (`pluto.visibility.statement.global`, montada por composição de
 *   segmentos para não legar o literal) só aparece como alvo de asserção de
 *   "nunca lida/gravada" (CA33/edge 17).
 * - **Casos verdes hoje** (regressão preservada): loading, vazio com CTA,
 *   empilhamento em coluna única, CA36 em loading (6a) e erro (6b).
 * - **Casos RED hoje** (motivo na linha do `it`): rótulo fixo do geral
 *   (DT-P6 revogada), `global &&` escondendo a lista mesmo com a chave
 *   individual verdadeira, `max-h-40`, rodapé "+ Nova Transação" sempre
 *   montado, geral habilitado no vazio (CA36), ícones de olho ausentes,
 *   `aria-label`/`title` ausentes, rodapé/chave geral citados na fonte.
 * - Guardas de fonte via `fs.readFileSync` (padrão do repo) — falham hoje
 *   pelos motivos certos (linhas indicadas) e travam o GREEN.
 * - `localStorage.clear()` em `beforeEach` (DT-P7); spies restaurados em
 *   `afterEach`. Nenhum arquivo de produção é tocado por esta task.
 *
 * SUBSTITUIÇÕES (plan §Revogações T6/T7 → T13 — nada apagado sem troca):
 *   caso antigo (1)→(1) CA35; (2)→(2) CA10; (3)→(3) CA11/CA34; (4)→(4a)
 *   CA12 + (4b) guarda `global &&`; (5)→(11a) CA14 byte-a-byte; (6)→(11b)
 *   renomeação; (7)→(9a) `max-h-80` + (9b) guarda; (8)→preservado CA16;
 *   (9a)→(6a); (9b)→(12); (10)→(6c) vazio INERTE (CA36 revoga "habilitado");
 *   (11)→(13) foco/dialog; (12)→(8a) nomes/contador; (13)→(13) handlers;
 *   (14)→preservado edge 4; (15a/15b)→(6b) DT-P3d.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AccountCardGrid from "@/components/pluto/AccountCardGrid";
import type { AccountCardGridProps } from "@/components/pluto/AccountCardGrid";
import type {
  Account,
  AccountCardData,
  TransactionWithDetails,
} from "@/lib/pluto/types";
import { MONTH_NAMES } from "@/lib/pluto/types";

// ---------------------------------------------------------------------------
// Chaves — individuais e checklist (D9/RF4/RF17); SEM chave geral (D14).
// A legada do geral é montada por composição para não legar o literal no
// teste (os guards de fonte usam regex) — vale só como alvo de asserção.
// ---------------------------------------------------------------------------
const CHECKLIST_KEY = "pluto.visibility.checklist";
const LEGACY_GLOBAL_KEY = ["pluto", "visibility", "statement", "global"].join(".");
const A1_KEY = "pluto.visibility.statement.account.a1";
const A2_KEY = "pluto.visibility.statement.account.a2";
const A3_KEY = "pluto.visibility.statement.account.a3";

// ---------------------------------------------------------------------------
// Rótulos — fixo sem blocos (RF22/CA36) e derivado com blocos (RF15.3/CA32)
// ---------------------------------------------------------------------------
const ROTULO_FIXO =
  "Mostrar ou ocultar lançamentos de todas as contas e cartões";
const ROTULO_MOSTRAR = "Mostrar todos";
const ROTULO_OCULTAR = "Ocultar todos";
const MSG_VAZIO_GERAL = /Nenhuma conta ou cartão cadastrado ainda/;
const CTA_VAZIO_GERAL = /Cadastrar Primeira Conta ou Cartão/;
const MSG_LOADING = /Carregando contas e lançamentos/;

function toggleIndividualName(nome: string): string {
  return `Mostrar ou ocultar lançamentos de ${nome}`;
}

/** Mensagem de estado vazio de um bloco — texto inalterado (RF9/D10). */
function msgVazioBloco(mes: number): string {
  return `Nenhum lançamento nesta conta no mês de ${MONTH_NAMES[mes - 1]}.`;
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------
const cards: AccountCardData[] = [
  {
    account: { id: "a1", name: "Itaú", type: "conta", created_at: null, created_by: null },
    txs: [
      {
        id: "t1",
        description: "Supermercado",
        amount: 200,
        type: "despesa",
        is_refund: false,
        date: "2026-03-15",
        category_id: "c1",
        account_id: "a1",
        period_year: 2026,
        period_month: 3,
        created_at: "2026-03-15T00:00:00Z",
        created_by: "t@t.com",
        category_name: "Alimentação",
        account_name: "Itaú",
      },
    ],
  },
];

function makeTx(overrides: Partial<TransactionWithDetails> = {}): TransactionWithDetails {
  return {
    id: "t1",
    description: "Supermercado",
    amount: 200,
    type: "despesa",
    is_refund: false,
    date: "2026-03-15",
    category_id: "c1",
    account_id: "a1",
    period_year: 2026,
    period_month: 3,
    created_at: "2026-03-15T00:00:00Z",
    created_by: "t@t.com",
    category_name: "Alimentação",
    account_name: "Itaú",
    ...overrides,
  };
}

const contaA1: Account = { id: "a1", name: "Itaú", type: "conta", created_at: null, created_by: null };
const contaA2: Account = { id: "a2", name: "Nubank", type: "cartao", created_at: null, created_by: null };
const contaA3: Account = { id: "a3", name: "Poupança", type: "conta", created_at: null, created_by: null };

const txA2 = makeTx({
  id: "t2",
  description: "Salário",
  amount: 5000,
  type: "receita",
  date: "2026-03-05",
  category_id: "c2",
  account_id: "a2",
  created_at: "2026-03-05T00:00:00Z",
  category_name: "Renda",
  account_name: "Nubank",
});

/** Três blocos: a1 e a2 com lançamentos, a3 sem lançamentos (edge 6). */
const cardsTres: AccountCardData[] = [
  { account: contaA1, txs: [makeTx()] },
  { account: contaA2, txs: [txA2] },
  { account: contaA3, txs: [] },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function defaultProps(overrides: Partial<AccountCardGridProps> = {}) {
  return {
    cards,
    loading: false,
    selectedMonth: 3,
    onOpenAccModal: vi.fn(),
    onOpenTxModal: vi.fn(),
    onOpenEditModal: vi.fn(),
    onOpenDeleteModal: vi.fn(),
    ...overrides,
  };
}

/** Controle geral por rótulo (derivado com blocos / fixo sem blocos). */
function controleGeral(rotulo: string): HTMLElement {
  return screen.getByRole("button", { name: rotulo });
}

/**
 * Toggles do nível 2 — prefixo individual, excluindo o geral (cujo rótulo
 * fixo também começa por "Mostrar ou ocultar lançamentos de").
 */
function togglesIndividuais(): HTMLElement[] {
  return screen.queryAllByRole("button", {
    name: /^Mostrar ou ocultar lançamentos de (?!todas as contas e cartões)/,
  });
}

function toggleIndividual(nome: string): HTMLElement {
  return screen.getByRole("button", { name: toggleIndividualName(nome) });
}

/** Elemento do bloco (ancestral `.rounded-lg` do cabeçalho `h3`). */
function blocoDe(nome: string): HTMLElement {
  const h = screen.getByRole("heading", { name: nome });
  const bloco = h.closest("div.rounded-lg") as HTMLElement | null;
  if (!bloco) throw new Error(`bloco de ${nome} não encontrado`);
  return bloco;
}

/** Total do cabeçalho do bloco — span `.font-bold` (sempre visível, RF1). */
function totalDoBloco(nome: string): string | null {
  return blocoDe(nome).querySelector(".font-bold")?.textContent ?? null;
}

/** Guarda de fonte (padrão fs.readFileSync do repo). */
function lerFonteGrid(): string {
  return fs.readFileSync(
    path.resolve(__dirname, "../../../components/pluto/AccountCardGrid.tsx"),
    "utf8",
  );
}

// Isolamento DT-P7 (T13 item A): todo caso começa com storage limpo; os
// casos que precisam de listas visíveis semeiam APENAS chaves individuais
// (a chave geral não existe mais — D14).
beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// Casos existentes da rodada 1 (T6), reescritos com seeds só individuais
// ---------------------------------------------------------------------------
describe("AccountCardGrid — casos preservados da rodada 1 (T13: reescritos com seeds só individuais — D14)", () => {
  it("mostra loading quando carregando", () => {
    render(
      <AccountCardGrid
        cards={[]}
        loading={true}
        selectedMonth={3}
        onOpenAccModal={vi.fn()}
        onOpenTxModal={vi.fn()}
        onOpenEditModal={vi.fn()}
        onOpenDeleteModal={vi.fn()}
      />
    );

    expect(screen.getByText(/Carregando contas/i)).toBeInTheDocument();
  });

  it("mostra estado vazio com CTA quando não há contas", () => {
    const onOpenAccModal = vi.fn();
    render(
      <AccountCardGrid
        cards={[]}
        loading={false}
        selectedMonth={3}
        onOpenAccModal={onOpenAccModal}
        onOpenTxModal={vi.fn()}
        onOpenEditModal={vi.fn()}
        onOpenDeleteModal={vi.fn()}
      />
    );

    expect(screen.getByText(/Nenhuma conta ou cartão/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Cadastrar Primeira Conta/i }));
    expect(onOpenAccModal).toHaveBeenCalled();
  });

  it("renderiza cartões com transações e dispara ações (seed só de a1 — RED hoje: a rodada 1 só monta a lista com a chave geral)", async () => {
    // T13 item A (D14): a visibilidade passa a derivar só da chave individual.
    localStorage.setItem(A1_KEY, "true");
    const onOpenTxModal = vi.fn();
    const onOpenEditModal = vi.fn();
    const onOpenDeleteModal = vi.fn();
    render(
      <AccountCardGrid
        {...defaultProps({
          cards,
          onOpenTxModal,
          onOpenEditModal,
          onOpenDeleteModal,
        })}
      />
    );

    expect(screen.getByText("Itaú")).toBeInTheDocument();
    // RED hoje: `globalVisible && blockVisible` mantém a lista oculta mesmo
    // com a chave individual verdadeira.
    expect(await screen.findByText("Supermercado")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /\+ Nova Transação/i }));
    expect(onOpenTxModal).toHaveBeenCalledWith(cards[0].account);

    fireEvent.click(screen.getByRole("button", { name: /Editar lançamento Supermercado/i }));
    expect(onOpenEditModal).toHaveBeenCalledWith(cards[0].txs[0]);

    fireEvent.click(screen.getByRole("button", { name: /Excluir lançamento Supermercado/i }));
    expect(onOpenDeleteModal).toHaveBeenCalledWith(cards[0].txs[0]);
  });

  it("empilha os blocos em coluna única — contêiner sem md:grid-cols-2 (cenário 16)", () => {
    const { container } = render(
      <AccountCardGrid
        cards={cards}
        loading={false}
        selectedMonth={3}
        onOpenAccModal={vi.fn()}
        onOpenTxModal={vi.fn()}
        onOpenEditModal={vi.fn()}
        onOpenDeleteModal={vi.fn()}
      />
    );

    const gridContainer = container.querySelector(".grid");
    expect(gridContainer).not.toBeNull();

    const className = gridContainer?.className ?? "";
    expect(className).toContain("grid-cols-1");
    expect(className).not.toContain("md:grid-cols-2");
  });

  it("(preservado CA16/edge 6) bloco sem lançamentos → individual visível; oculto → mensagem de vazio fora do DOM; reaberto → volta (RED hoje: sem chave geral a área não monta)", async () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    const t3 = toggleIndividual("Poupança");
    expect(t3).toBeVisible();

    // RED hoje: a1/a3 ocultos por `global &&` (chave geral ausente) — a
    // mensagem de vazio nunca monta nem com o clique no individual.
    fireEvent.click(t3);
    expect(await screen.findByText(msgVazioBloco(3))).toBeInTheDocument();
    expect(t3).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(t3);
    expect(screen.queryByText(msgVazioBloco(3))).not.toBeInTheDocument();
    expect(t3).toHaveAttribute("aria-expanded", "false");
  });

  it("(preservado edge 4) trocar selectedMonth preserva as preferências (chave sem dimensão de mês/ano) — RED hoje no findBy", async () => {
    localStorage.setItem(A1_KEY, "true");
    const props = { cards: cardsTres };
    const { rerender } = render(
      <AccountCardGrid {...defaultProps({ ...props, selectedMonth: 3 })} />
    );

    expect(await screen.findByText("Supermercado")).toBeInTheDocument();
    const t1 = toggleIndividual("Itaú");
    expect(t1).toHaveAttribute("aria-expanded", "true");

    rerender(<AccountCardGrid {...defaultProps({ ...props, selectedMonth: 4 })} />);

    expect(toggleIndividual("Itaú")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Supermercado")).toBeInTheDocument();
    // Preferências intactas e sem chave de mês/ano nem geral.
    expect(localStorage.getItem(A1_KEY)).toBe("true");
    expect(localStorage.length).toBe(1);
    // a2/a3 ocultos → rótulo derivado continua "Mostrar todos" (CA32).
    expect(controleGeral(ROTULO_MOSTRAR)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Semântica nova da rodada 2 (RED contra a produção da T7/T8)
// ---------------------------------------------------------------------------
describe("AccountCardGrid — semântica nova do extrato (T13 — RED contra a rodada 1)", () => {
  it("(1) CA35/edge 1: storage limpo → controle geral com texto exato 'Mostrar todos' (derivado do padrão oculto), individuais ocultos, cabeçalhos/totais visíveis e nenhuma linha de bloco", () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    // RED hoje: o rótulo é fixo (DT-P6 revogada) — getByRole lança.
    const geral = controleGeral(ROTULO_MOSTRAR);
    expect(geral).toBeVisible();
    // O geral é ação em massa: SEM estado próprio → sem aria-expanded (D19/D20).
    expect(geral).not.toHaveAttribute("aria-expanded");

    // Individuais ocultos na 1ª visita (D4) — exatamente cards.length.
    const individuais = togglesIndividuais();
    expect(individuais).toHaveLength(cardsTres.length);
    individuais.forEach((t) => {
      expect(t).toHaveAttribute("aria-expanded", "false");
    });

    // Nenhuma linha nem mensagem de bloco no DOM (tudo oculto — D4).
    expect(screen.queryByText("Supermercado")).not.toBeInTheDocument();
    expect(screen.queryByText("Salário")).not.toBeInTheDocument();
    expect(screen.queryByText(msgVazioBloco(3))).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    // Cabeçalhos com totais por bloco permanecem visíveis (RF1/CA22).
    expect(screen.getByRole("heading", { name: "Itaú" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Nubank" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Poupança" })).toBeVisible();
    expect(totalDoBloco("Itaú")).not.toBeNull();
    expect(totalDoBloco("Nubank")).not.toBeNull();
  });

  it("(2) CA10: 'Mostrar todos' grava 'true' em CADA chave individual dos blocos e o rótulo vira 'Ocultar todos'; 'Ocultar todos' grava 'false' em cada uma e o rótulo volta", async () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    // RED hoje: não existe rótulo derivado.
    fireEvent.click(controleGeral(ROTULO_MOSTRAR));

    // Cada chave individual dos blocos renderizados gravada como visível.
    expect(localStorage.getItem(A1_KEY)).toBe("true");
    expect(localStorage.getItem(A2_KEY)).toBe("true");
    expect(localStorage.getItem(A3_KEY)).toBe("true");
    // Só as individuais — nenhuma chave geral (CA33/D14).
    expect(localStorage.length).toBe(3);

    expect(await screen.findByText("Supermercado")).toBeInTheDocument();
    await screen.findByText("Salário");
    await screen.findByText(msgVazioBloco(3));

    // Rótulo recalculado: todos visíveis → "Ocultar todos" (CA32), sem aria-expanded.
    const ocultar = controleGeral(ROTULO_OCULTAR);
    expect(ocultar).not.toHaveAttribute("aria-expanded");

    fireEvent.click(ocultar);
    expect(localStorage.getItem(A1_KEY)).toBe("false");
    expect(localStorage.getItem(A2_KEY)).toBe("false");
    expect(localStorage.getItem(A3_KEY)).toBe("false");
    expect(localStorage.length).toBe(3);
    expect(screen.queryByText("Supermercado")).not.toBeInTheDocument();
    expect(screen.queryByText("Salário")).not.toBeInTheDocument();
    expect(screen.queryByText(msgVazioBloco(3))).not.toBeInTheDocument();
    expect(controleGeral(ROTULO_MOSTRAR)).toBeInTheDocument();
  });

  it("(3) CA11/CA34: após 'Mostrar todos', ocultar um bloco pelo individual some SÓ aquele bloco, os demais intactos e o rótulo do geral volta a 'Mostrar todos'", async () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    // RED hoje: não existe rótulo derivado.
    fireEvent.click(controleGeral(ROTULO_MOSTRAR));
    await screen.findByText("Supermercado");
    await screen.findByText("Salário");
    await screen.findByText(msgVazioBloco(3));

    fireEvent.click(toggleIndividual("Itaú"));
    // Só a1 some; a2 e a3 permanecem intactos (independência pós-massa).
    expect(screen.queryByText("Supermercado")).not.toBeInTheDocument();
    expect(screen.getByText("Salário")).toBeInTheDocument();
    expect(screen.getByText(msgVazioBloco(3))).toBeInTheDocument();
    expect(localStorage.getItem(A1_KEY)).toBe("false");
    expect(localStorage.getItem(A2_KEY)).toBe("true");
    expect(localStorage.getItem(A3_KEY)).toBe("true");
    expect(controleGeral(ROTULO_MOSTRAR)).toBeInTheDocument();

    // E a massa seguinte reabre tudo (a definição não quebrou a ação).
    fireEvent.click(controleGeral(ROTULO_MOSTRAR));
    expect(await screen.findByText("Supermercado")).toBeInTheDocument();
  });

  it("(4a) CA12/edge 11: clique individual alterna exclusivamente o próprio bloco em qualquer combinação", async () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    // Combinação 1 (tudo oculto): abrir só a1.
    const t1 = toggleIndividual("Itaú");
    fireEvent.click(t1);
    expect(localStorage.getItem(A1_KEY)).toBe("true");
    expect(localStorage.length).toBe(1); // só a própria chave criada
    // RED hoje: o rótulo do geral continua fixo (não recalcula).
    expect(controleGeral(ROTULO_MOSTRAR)).toBeInTheDocument();
    expect(await screen.findByText("Supermercado")).toBeInTheDocument();
    expect(screen.queryByText("Salário")).not.toBeInTheDocument();
    expect(screen.queryByText(msgVazioBloco(3))).not.toBeInTheDocument();

    // Combinação 2: massa para todos e então ocultar só a2.
    fireEvent.click(controleGeral(ROTULO_MOSTRAR));
    await screen.findByText("Salário");
    const t2 = toggleIndividual("Nubank");
    fireEvent.click(t2);
    expect(localStorage.getItem(A2_KEY)).toBe("false");
    expect(localStorage.getItem(A1_KEY)).toBe("true");
    expect(localStorage.getItem(A3_KEY)).toBe("true");
    expect(screen.queryByText("Salário")).not.toBeInTheDocument();
    expect(screen.getByText("Supermercado")).toBeInTheDocument();
    expect(controleGeral(ROTULO_MOSTRAR)).toBeInTheDocument();
    expect(t2).toHaveAttribute("aria-expanded", "false");
  });

  it("(4b) CA12 — guarda de fonte: a composição 'global && ...' não existe mais em AccountCardGrid.tsx", () => {
    const fonte = lerFonteGrid();
    // RED hoje: linha 158 (`globalVisible && blockVisible`) + comentário :132.
    expect(fonte).not.toMatch(/global\w*\s*&&/);
    // Literal exigido pelo CA12 — guarda extra (já retorna 0 hoje; o regex
    // acima é mais estrito e força a remoção real no GREEN).
    expect(fonte).not.toContain("global &&");
  });

  it("(5a) CA33: após a massa o storage contém APENAS chaves individuais (nenhuma chave geral gravada)", async () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    // RED hoje: não existe rótulo derivado.
    fireEvent.click(controleGeral(ROTULO_MOSTRAR));

    const chaves: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      chaves.push(localStorage.key(i) as string);
    }
    expect(chaves).toHaveLength(3);
    chaves.forEach((k) => {
      expect(k).toMatch(/^pluto\.visibility\.statement\.account\.(a1|a2|a3)$/);
    });
    expect(localStorage.getItem(LEGACY_GLOBAL_KEY)).toBeNull();
    expect(await screen.findByText("Supermercado")).toBeInTheDocument();
  });

  it("(5b) CA33/edge 17: a chave legada do geral NUNCA é lida nem gravada (a rodada 1 lê no mount — RED)", async () => {
    localStorage.setItem(LEGACY_GLOBAL_KEY, "true");
    const getItemSpy = vi.spyOn(Storage.prototype, "getItem");
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem");

    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);
    // A leitura das individuais acontece no mount (só ela importa)…
    await waitFor(() => expect(getItemSpy).toHaveBeenCalledWith(A1_KEY));
    // …e a legada do geral nunca é consultada — RED HOJE (a rodada 1 monta
    // useVisibilityPreference sobre a chave geral).
    expect(getItemSpy).not.toHaveBeenCalledWith(LEGACY_GLOBAL_KEY);

    fireEvent.click(controleGeral(ROTULO_MOSTRAR));
    expect(setItemSpy).not.toHaveBeenCalledWith(
      LEGACY_GLOBAL_KEY,
      expect.anything(),
    );
    // Byte a byte: a legada permanece como estava (sem migração — edge 17).
    expect(localStorage.getItem(LEGACY_GLOBAL_KEY)).toBe("true");
  });

  it("(5c) CA33 — guarda de fonte: sem citação do builder/chave do geral no componente", () => {
    const fonte = lerFonteGrid();
    // RED hoje: import `statementGlobalVisibilityKey` (linha 14) e uso (linha 54).
    expect(fonte).not.toMatch(/statementGlobalVisibilityKey/);
    // Literal da chave — guarda futura (hoje o componente já não o cita).
    expect(fonte).not.toMatch(/statement\.global/);
  });

  it("(6a) CA36/RF22 — loading={true}: geral VISÍVEL e INERTE com rótulo fixo, 0 individuais, mensagem inalterada", () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres, loading: true })} />);

    const geral = controleGeral(ROTULO_FIXO);
    expect(geral).toBeVisible();
    expect(geral).toBeDisabled();
    expect(togglesIndividuais()).toHaveLength(0);
    expect(screen.getByText(MSG_LOADING)).toBeInTheDocument();

    // Inércia real: clique em botão disabled não grava nada.
    fireEvent.click(geral);
    expect(localStorage.length).toBe(0);
  });

  it("(6b) CA36/DT-P3d — erro (controlsInert sem loading, cards=[]): geral visível e inerte com rótulo fixo, 0 individuais, sem mensagem/CTA de vazio", () => {
    render(<AccountCardGrid {...defaultProps({ cards: [], loading: false })} controlsInert={true} />);

    expect(screen.getByRole("heading", { name: "Contas e Cartões" })).toBeInTheDocument();
    const geral = controleGeral(ROTULO_FIXO);
    expect(geral).toBeVisible();
    expect(geral).toBeDisabled();
    expect(togglesIndividuais()).toHaveLength(0);
    // Falha de consulta não é ausência real — vazio suprimido (DT-P3d).
    expect(screen.queryByText(MSG_VAZIO_GERAL)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: CTA_VAZIO_GERAL })).not.toBeInTheDocument();
  });

  it("(6c) CA36 — vazio geral (cards=[], sem erro): geral visível e INERTE com rótulo fixo + mensagem/CTA preservados (RED: hoje fica habilitado)", () => {
    const onOpenAccModal = vi.fn();
    render(
      <AccountCardGrid {...defaultProps({ cards: [], loading: false, onOpenAccModal })} />
    );

    expect(screen.getByRole("heading", { name: "Contas e Cartões" })).toBeInTheDocument();
    const geral = controleGeral(ROTULO_FIXO);
    expect(geral).toBeVisible();
    // RED hoje: `disabled={loading || controlsInert}` deixa o vazio HABILITADO —
    // RF22/CA36 exigem inerte sem blocos renderizados.
    expect(geral).toBeDisabled();
    expect(togglesIndividuais()).toHaveLength(0);
    // Extrato genuinamente vazio mantém mensagem e CTA (edge 7 preservado).
    expect(screen.getByText(MSG_VAZIO_GERAL)).toBeInTheDocument();
    const cta = screen.getByRole("button", { name: CTA_VAZIO_GERAL });
    expect(cta).toBeInTheDocument();
    fireEvent.click(cta);
    expect(onOpenAccModal).toHaveBeenCalled();
  });

  it("(7a) CA37/RF22: storage limpo → primeiro render com blocos deriva 'Mostrar todos' (padrão oculto)", () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    // RED hoje: rótulo fixo — sem derivacao nenhuma.
    expect(controleGeral(ROTULO_MOSTRAR)).toBeInTheDocument();
    togglesIndividuais().forEach((t) => {
      expect(t).toHaveAttribute("aria-expanded", "false");
    });
  });

  it("(7b) CA37/D21: com preferências salvas visíveis, o rótulo troca pós-mount para 'Ocultar todos' (efeito aceito — identidade SSR provada no hook)", async () => {
    localStorage.setItem(A1_KEY, "true");
    localStorage.setItem(A2_KEY, "true");
    localStorage.setItem(A3_KEY, "true");
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    // A identidade do primeiro render (servidor/cliente idêntico, padrão
    // oculto) é provada em __tests__/lib/pluto/hooks/useStatementVisibility
    // .test.ts (casos 1 e 6c — técnica vistos[0]); aqui cobre a troca
    // pós-mount aceita (D21).
    expect(
      await screen.findByRole("button", { name: ROTULO_OCULTAR }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: ROTULO_MOSTRAR })).not.toBeInTheDocument();
  });

  it("(8a) CA28/RF20 — individual OCULTO: ícone EyeOff com aria-label E title fixos, aria-expanded própria, sem texto rotulador visível e sem contador", () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    const t1 = toggleIndividual("Itaú");
    // RED hoje: o botão é textual (ChevronDown + texto), sem aria-label/title.
    expect(t1).toHaveAttribute("aria-label", toggleIndividualName("Itaú"));
    expect(t1).toHaveAttribute("title", toggleIndividualName("Itaú"));
    expect(t1).toHaveAttribute("aria-expanded", "false");
    // Lista oculta → olho riscado (lucide EyeOff).
    expect(t1.querySelector("svg.lucide-eye-off")).not.toBeNull();
    expect(t1.querySelector("svg.lucide-eye")).toBeNull();
    // Sem texto rotulador visível e sem contador (CA20/D19).
    expect((t1.textContent ?? "").trim()).toBe("");
    expect((t1.textContent ?? "")).not.toMatch(/\d/);
    // Exatamente cards.length individuais (nenhum inventado — CA20).
    expect(togglesIndividuais()).toHaveLength(cardsTres.length);
    expect(toggleIndividual("Nubank")).toHaveAttribute(
      "aria-label",
      toggleIndividualName("Nubank"),
    );
    expect(toggleIndividual("Poupança")).toHaveAttribute(
      "aria-label",
      toggleIndividualName("Poupança"),
    );
  });

  it("(8b) CA28 — individual VISÍVEL (seed): ícone Eye aberto; ao ocultar vira EyeOff", async () => {
    localStorage.setItem(A1_KEY, "true");
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    const t1 = toggleIndividual("Itaú");
    // RED hoje: ícone ChevronDown em vez de Eye.
    await waitFor(() => expect(t1.querySelector("svg.lucide-eye")).not.toBeNull());
    expect(t1.querySelector("svg.lucide-eye-off")).toBeNull();
    expect(await screen.findByText("Supermercado")).toBeInTheDocument();

    fireEvent.click(t1);
    expect(t1.querySelector("svg.lucide-eye-off")).not.toBeNull();
    expect(t1.querySelector("svg.lucide-eye")).toBeNull();
    expect(t1).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Supermercado")).not.toBeInTheDocument();
  });

  it("(8c) CA28/D20: o geral é botão de texto SEM aria-expanded e sem ícone de olho", () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    // RED hoje: o rótulo é fixo e o botão tem aria-expanded + ChevronDown.
    const geral = controleGeral(ROTULO_MOSTRAR);
    expect(geral).not.toHaveAttribute("aria-expanded");
    expect(geral.querySelector("svg.lucide-eye")).toBeNull();
    expect(geral.querySelector("svg.lucide-eye-off")).toBeNull();
    expect((geral.textContent ?? "")).toContain(ROTULO_MOSTRAR);
    expect((geral.textContent ?? "")).not.toMatch(/\d/);
  });

  it("(9a) CA15/RF16: a área rolável de cada bloco VISÍVEL tem max-h-80 overflow-y-auto contendo a tabela", async () => {
    localStorage.setItem(A1_KEY, "true");
    localStorage.setItem(A2_KEY, "true");
    localStorage.setItem(A3_KEY, "false");
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    // RED hoje: sem a chave geral a área não monta (`global &&`).
    await screen.findByText("Supermercado");

    const areaA1 = blocoDe("Itaú").querySelector(".max-h-80");
    expect(areaA1).not.toBeNull();
    expect(areaA1).toHaveClass("overflow-y-auto");

    const tabelaA1 = screen.getByText("Supermercado").closest("table") as HTMLElement | null;
    expect(tabelaA1).not.toBeNull();
    expect(areaA1).toContainElement(tabelaA1);

    const areaA2 = blocoDe("Nubank").querySelector(".max-h-80");
    expect(areaA2).not.toBeNull();
    expect(areaA2).toHaveClass("overflow-y-auto");

    // Só as áreas VISÍVEIS são montadas (a3 oculto).
    expect(blocoDe("Poupança").querySelector(".max-h-80")).toBeNull();
    expect(document.querySelectorAll(".max-h-80")).toHaveLength(2);
    expect(document.querySelectorAll(".max-h-40")).toHaveLength(0);
  });

  it("(9b) CA15/D15 — guarda de fonte: sem 'max-h-40' em AccountCardGrid.tsx (teto único max-h-80 — DT-P14)", () => {
    // RED hoje: linha 206 (`max-h-40`).
    expect(lerFonteGrid()).not.toContain("max-h-40");
  });

  it("(10a) CA31: com o bloco OCULTO não existe '+ Nova Transação' (o rodapé antigo fora do ocultável sumiu)", () => {
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);

    // RED hoje: o rodapé é montado sempre (3 botões, um por bloco).
    expect(
      screen.queryAllByRole("button", { name: /\+ Nova Transação/i }),
    ).toHaveLength(0);
  });

  it("(10b) CA31/RF21: com o bloco VISÍVEL, '+ Nova Transação' está DENTRO do painel abaixo da área rolável; some ao ocultar e volta ao reabrir", async () => {
    const onOpenTxModal = vi.fn();
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres, onOpenTxModal })} />);

    const t1 = toggleIndividual("Itaú");
    fireEvent.click(t1);

    // RED hoje: 3 botões (rodapé de cada bloco, sempre montado).
    const botoes = screen.getAllByRole("button", { name: /\+ Nova Transação/i });
    expect(botoes).toHaveLength(1);
    const botao = botoes[0];
    const painel = blocoDe("Itaú");
    // Dentro do painel do bloco…
    expect(painel.contains(botao)).toBe(true);
    const area = painel.querySelector(".max-h-80") as HTMLElement | null;
    expect(area).not.toBeNull();
    // …abaixo da área rolável (fora da rolagem), não dentro dela.
    expect(area?.contains(botao)).toBe(false);
    expect(
      (area as HTMLElement).compareDocumentPosition(botao) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    fireEvent.click(botao);
    expect(onOpenTxModal).toHaveBeenCalledWith(contaA1);

    // Some com o painel oculto e volta ao reabrir.
    fireEvent.click(t1);
    expect(
      screen.queryAllByRole("button", { name: /\+ Nova Transação/i }),
    ).toHaveLength(0);
    fireEvent.click(t1);
    expect(
      screen.getAllByRole("button", { name: /\+ Nova Transação/i }),
    ).toHaveLength(1);
  });

  it("(11a) CA14: fechar um bloco muda só a chave dele — checklist e legada byte a byte iguais e a legada nunca lida", async () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    localStorage.setItem(LEGACY_GLOBAL_KEY, "true");
    localStorage.setItem(A1_KEY, "true");
    localStorage.setItem(A2_KEY, "true");
    // Referência original capturada ANTES do spy: usada pelas asserções do teste
    // (não alimenta o spy — usa o getItem real de localStorage).
    // O que sobra no spy é exclusivamente o que a PRODUÇÃO consultou
    // (CA14: nenhuma chave do controle geral é lida pela produção).
    const lerDoTesteOriginal = localStorage.getItem;
    const getItemSpy = vi.spyOn(Storage.prototype, "getItem");
    const lerDoTeste = (chave: string) => lerDoTesteOriginal.call(localStorage, chave);

    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);
    await screen.findByText("Supermercado");

    const t1 = toggleIndividual("Itaú");
    fireEvent.click(t1);

    expect(lerDoTeste(A1_KEY)).toBe("false");
    expect(lerDoTeste(CHECKLIST_KEY)).toBe("true");
    expect(lerDoTeste(A2_KEY)).toBe("true");
    expect(lerDoTeste(A3_KEY)).toBeNull(); // não criada
    expect(lerDoTeste(LEGACY_GLOBAL_KEY)).toBe("true"); // byte a byte
    // CA14/D14/edge 17: nenhuma chave do controle geral é lida pela
    // produção (as chamadas do spy são exclusivamente de código vivo).
    expect(getItemSpy).not.toHaveBeenCalledWith(LEGACY_GLOBAL_KEY);

    expect(screen.queryByText("Supermercado")).not.toBeInTheDocument();
    // Os demais blocos seguem com a própria preferência intacta.
    expect(toggleIndividual("Nubank")).toHaveAttribute("aria-expanded", "true");
    await screen.findByText("Salário");
  });

  it("(11b) CA14/RF17: renomear a conta preservando id mantém a preferência — só a chave por id existe (length 1)", async () => {
    localStorage.setItem(A1_KEY, "true");
    const renomeada: AccountCardData[] = [
      { account: { ...contaA1, name: "Banco Inter" }, txs: [makeTx()] },
    ];

    const { rerender } = render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} />);
    // RED hoje: a lista só monta com a chave geral (chaves só individuais).
    expect(await screen.findByText("Supermercado")).toBeInTheDocument();

    rerender(<AccountCardGrid {...defaultProps({ cards: renomeada })} />);

    const t = toggleIndividual("Banco Inter");
    expect(t).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Supermercado")).toBeInTheDocument();
    expect(localStorage.getItem(A1_KEY)).toBe("true");
    // Nenhuma chave por nome criada e nenhuma chave geral (só a1).
    expect(localStorage.length).toBe(1);
  });

  it("(12) P3/DT-P3c: controlsInert com blocos renderizados → geral e TODOS os individuais disabled; cliques inertes não gravam; exatamente cards.length individuais", async () => {
    localStorage.setItem(A1_KEY, "true");
    localStorage.setItem(A2_KEY, "true");
    localStorage.setItem(A3_KEY, "true");
    render(<AccountCardGrid {...defaultProps({ cards: cardsTres })} controlsInert={true} />);

    // RED hoje: o rótulo é fixo — com blocos todos visíveis o geral deriva
    // "Ocultar todos".
    const geral = controleGeral(ROTULO_OCULTAR);
    expect(geral).toBeDisabled();

    const individuais = togglesIndividuais();
    expect(individuais).toHaveLength(cardsTres.length);
    individuais.forEach((t) => {
      expect(t).toBeVisible();
      expect(t).toBeDisabled();
    });

    // Inércia: cliques não alteram estado nem storage.
    fireEvent.click(geral);
    individuais.forEach((t) => fireEvent.click(t));
    expect(localStorage.getItem(A1_KEY)).toBe("true");
    expect(localStorage.getItem(A2_KEY)).toBe("true");
    expect(localStorage.getItem(A3_KEY)).toBe("true");
    expect(localStorage.length).toBe(3);

    expect(await screen.findByText("Supermercado")).toBeInTheDocument();
    expect(toggleIndividual("Itaú")).toHaveAttribute("aria-expanded", "true");
  });

  it("(13) RF1/RF5/RF6/CA22/CA20: cliques sem diálogo, foco permanece nos DOIS níveis, total intacto, sem contador e nenhum onOpen* disparado", async () => {
    localStorage.setItem(A1_KEY, "true");
    localStorage.setItem(A2_KEY, "true");
    localStorage.setItem(A3_KEY, "true");
    const onOpenAccModal = vi.fn();
    const onOpenTxModal = vi.fn();
    const onOpenEditModal = vi.fn();
    const onOpenDeleteModal = vi.fn();
    render(
      <AccountCardGrid
        {...defaultProps({
          cards: cardsTres,
          onOpenAccModal,
          onOpenTxModal,
          onOpenEditModal,
          onOpenDeleteModal,
        })}
      />
    );
    await screen.findByText("Supermercado");

    const totalAntes = totalDoBloco("Itaú");
    expect(totalAntes).not.toBeNull();

    // Nível geral — RED hoje: rótulo fixo ("Ocultar todos" não existe).
    const geral = controleGeral(ROTULO_OCULTAR);
    geral.focus();
    expect(document.activeElement).toBe(geral);

    fireEvent.click(geral);
    expect(screen.queryByText("Supermercado")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(geral);
    // Total intacto com a lista oculta (RF1/CA22).
    expect(totalDoBloco("Itaú")).toBe(totalAntes);

    fireEvent.click(controleGeral(ROTULO_MOSTRAR));
    await screen.findByText("Supermercado");

    // Nível individual.
    const t1 = toggleIndividual("Itaú");
    t1.focus();
    expect(document.activeElement).toBe(t1);

    fireEvent.click(t1);
    expect(screen.queryByText("Supermercado")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(t1);
    expect(totalDoBloco("Itaú")).toBe(totalAntes);

    fireEvent.click(t1);
    await screen.findByText("Supermercado");

    // Nomes acessíveis exatos e sem contador (CA20) nos dois níveis.
    expect(geral).toHaveAccessibleName(ROTULO_OCULTAR);
    expect(t1).toHaveAccessibleName(toggleIndividualName("Itaú"));
    expect((geral.textContent ?? "")).not.toMatch(/\d/);
    expect((t1.textContent ?? "")).not.toMatch(/\d/);

    expect(onOpenAccModal).not.toHaveBeenCalled();
    expect(onOpenTxModal).not.toHaveBeenCalled();
    expect(onOpenEditModal).not.toHaveBeenCalled();
    expect(onOpenDeleteModal).not.toHaveBeenCalled();
    expect(totalDoBloco("Itaú")).toBe(totalAntes);
  });
});
