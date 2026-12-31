/**
 * Contrato RED — Pluto 13/14/15 (tasks.json T14): checklist da RODADA 2,
 * escrito ANTES do GREEN da T17. Reescrito por Minos — só este arquivo de
 * teste foi tocado; nenhuma produção/spec/plan/tasks/context/checkpoint.
 *
 * Fonte da verdade: `.agents/modules/pluto/13-14-15-melhorias-orcamento/`
 * - `tasks.json` → task T14: (A) 3 casos existentes com
 *   `localStorage.clear()` em `beforeEach` (DT-P7) + seed literal
 *   'pluto.visibility.checklist' = 'true' quando precisam da lista
 *   visível (verdes antes e depois do GREEN); (B) casos RED contra a
 *   produção da rodada 1: CA27 (cabeçalho só título+ícone, sem
 *   "Adicionar Item"), CA28 (ícone Eye/EyeOff com `aria-label`+`title`),
 *   CA7/CA29/edge 9 (alertas ACIMA da lista, dentro do rolável), CA8
 *   (`max-h-80` — hoje `max-h-40`), CA30 ("Adicionar Item" dentro do
 *   painel); (C) preservados da rodada 1 (itens (1),(2),(3),(6)–(12)).
 * - `plan.md` §Item 14/§Tasks/§Revogações (linha T4/T5 → T14/T17) e
 *   contratos DT-P1 (leitura pós-mount), DT-P3a (inércia), DT-P6 (rótulos
 *   fixos), DT-P7 (seeds);
 * - `spec.md` RF12/RF13/RF19–RF21, CA7–CA9/CA19/CA20/CA27–CA30, edges 4/9,
 *   decisões D7/D13 (alertas ACIMA), D8/D15 (teto `max-h-80`), D10, D11,
 *   D18 (botão dentro do painel).
 *
 * Substituição registrada (plan.md §Tasks/Revogações — linha T4/T5): os
 * casos antigos (4) "role=alert CONTIDO no contêiner max-h-40" e (5)
 * "área rolável max-h-40" cobriam a semântica REVOGADA (alertas abaixo,
 * teto antigo) e viram (R3) alertas ACIMA + (R4a/R4b) `max-h-80`.
 *
 * RED esperado (acceptanceCriteria 1): a produção da rodada 1 tem botão
 * textual no cabeçalho com "Adicionar Item" espremido ao lado, alertas
 * montados DEPOIS da lista (ChecklistCard.tsx:156), área rolável
 * `max-h-40` (:127) e toggle sem `aria-label`/`title` — os 7 casos novos
 * falham, sem SyntaxError/TS2 no output do vitest (o esbuild do vitest
 * não faz type-check; gaps de tipo são aceitos pelo gate). Os 16 casos
 * preservados são VERDES hoje (produção da rodada 1) e continuam verdes
 * após o GREEN.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import fs from "fs";
import path from "path";
import ChecklistCard from "@/components/pluto/ChecklistCard";
import { ChecklistItem } from "@/lib/pluto/db/checklist";
import { Category } from "@/lib/pluto/db/categories";
import { BudgetItem } from "@/lib/pluto/db/budget";

/** Chave da preferência do checklist — literal do contrato (DT-P2/P7). */
const CHECKLIST_KEY = "pluto.visibility.checklist";
/** Rótulo acessível fixo do toggle (DT-P6 — CA28: `aria-label` E `title`). */
const TOGGLE_NAME = "Mostrar ou ocultar lista do checklist";
/** Mensagem de estado vazio — texto inalterado (RF9/D10). */
const MSG_VAZIO = "Nenhum item no checklist para este mês.";

const mockCategories: Category[] = [
  { id: "cat-1", name: "Moradia", type: "despesa", created_at: "2026-01-01", created_by: "user@test.com" },
  { id: "cat-2", name: "Renda", type: "receita", created_at: "2026-01-01", created_by: "user@test.com" },
];

const mockBudgetItems: BudgetItem[] = [];

// Props padrão — servem aos 3 casos existentes, aos preservados e aos 7
// casos RED da rodada 2 (mesmo conteúdo de antes).
const defaultProps = {
  items: [],
  categories: mockCategories,
  budgetItems: mockBudgetItems,
  isMonthOpen: true,
  selectedYear: 2026,
  selectedMonth: 8,
  userEmail: "user@test.com",
  onToggleItem: vi.fn(),
  onAddItem: vi.fn(),
  onEditItem: vi.fn(),
  onDeleteItem: vi.fn(),
  onTriggerTransactionModal: vi.fn(),
};

// Isolamento DT-P7 (T14 item A): todo caso começa com storage limpo; os
// casos que precisam da lista visível semeiam a chave literal antes do
// render.
beforeEach(() => {
  localStorage.clear();
});

/** Item de fixture com sobrescrita pontual. */
function makeItem(overrides: Partial<ChecklistItem> = {}): ChecklistItem {
  return {
    id: "item-1",
    month_id: "m-1",
    day: 10,
    description: "Conta Vencida",
    type: "despesa",
    category_id: "cat-1",
    category_name: "Moradia",
    amount: 100,
    is_completed: false,
    is_active: true,
    created_at: "2026-01-01",
    created_by: "user@test.com",
    ...overrides,
  };
}

/** Orçamento de cat-1 menor que o total do item (100 > 50) → estouro (CA7). */
const ORCAMENTO_ESTOURO: BudgetItem[] = [
  { category_id: "cat-1", category_name: "Moradia", category_type: "despesa", amount: 50, start_month: 1 },
];

describe("Componente ChecklistCard — preservados da rodada 1 (verdes hoje e após o GREEN)", () => {
  it("deve renderizar a lista de itens com os indicadores visuais de urgência", () => {
    // T14 item A (DT-P7): seed para a lista permanecer visível após o GREEN.
    localStorage.setItem(CHECKLIST_KEY, "true");
    const today = new Date();
    const currentDay = today.getDate();

    const pastDay = currentDay > 1 ? currentDay - 1 : 1;
    const nearDay = currentDay <= 28 ? currentDay + 1 : 28;
    const farDay = currentDay <= 25 ? currentDay + 5 : 28;

    const mockItems: ChecklistItem[] = [
      {
        id: "item-vencido",
        month_id: "m-1",
        day: pastDay,
        description: "Conta Vencida",
        type: "despesa",
        category_id: "cat-1",
        category_name: "Moradia",
        amount: 100,
        is_completed: false,
        is_active: true,
        created_at: "2026-01-01",
        created_by: "user@test.com",
      },
      {
        id: "item-atencao",
        month_id: "m-1",
        day: nearDay,
        description: "Conta em Breve",
        type: "despesa",
        category_id: "cat-1",
        category_name: "Moradia",
        amount: 200,
        is_completed: false,
        is_active: true,
        created_at: "2026-01-01",
        created_by: "user@test.com",
      },
      {
        id: "item-em-dia",
        month_id: "m-1",
        day: farDay,
        description: "Conta em Dia",
        type: "despesa",
        category_id: "cat-1",
        category_name: "Moradia",
        amount: 300,
        is_completed: false,
        is_active: true,
        created_at: "2026-01-01",
        created_by: "user@test.com",
      },
      {
        id: "item-concluido",
        month_id: "m-1",
        day: pastDay,
        description: "Conta Concluida",
        type: "despesa",
        category_id: "cat-1",
        category_name: "Moradia",
        amount: 400,
        is_completed: true,
        is_active: true,
        created_at: "2026-01-01",
        created_by: "user@test.com",
      },
    ];

    render(<ChecklistCard {...defaultProps} items={mockItems} />);

    expect(screen.getByText("Conta Vencida")).toBeInTheDocument();
    expect(screen.getByText("Conta em Breve")).toBeInTheDocument();
    expect(screen.getByText("Conta em Dia")).toBeInTheDocument();
    expect(screen.getByText("Conta Concluida")).toBeInTheDocument();
  });

  it("deve disparar onToggleItem e onTriggerTransactionModal ao marcar um item", () => {
    // T14 item A (DT-P7): seed para a lista permanecer visível após o GREEN.
    localStorage.setItem(CHECKLIST_KEY, "true");
    const onToggleItem = vi.fn();
    const onTriggerTransactionModal = vi.fn();

    const mockItem: ChecklistItem = {
      id: "item-1",
      month_id: "m-1",
      day: 10,
      description: "Internet",
      type: "despesa",
      category_id: "cat-1",
      category_name: "Moradia",
      amount: 120,
      is_completed: false,
      is_active: true,
      created_at: "2026-01-01",
      created_by: "user@test.com",
    };

    render(
      <ChecklistCard
        {...defaultProps}
        items={[mockItem]}
        onToggleItem={onToggleItem}
        onTriggerTransactionModal={onTriggerTransactionModal}
      />
    );

    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox);

    expect(onToggleItem).toHaveBeenCalledWith("item-1", true, mockItem);
    expect(onTriggerTransactionModal).toHaveBeenCalledWith({
      description: "Internet",
      type: "despesa",
      category_id: "cat-1",
      amount: 120,
      date: "2026-08-10",
    });
  });

  it("deve desabilitar interações quando o mês estiver fechado (isMonthOpen = false) — sem 'Adicionar Item' no DOM (CA30, condição preservada)", () => {
    // T14 item A (DT-P7): seed para a lista permanecer visível após o GREEN.
    localStorage.setItem(CHECKLIST_KEY, "true");
    const mockItem: ChecklistItem = {
      id: "item-1",
      month_id: "m-1",
      day: 10,
      description: "Aluguel",
      type: "despesa",
      category_id: "cat-1",
      category_name: "Moradia",
      amount: 2000,
      is_completed: false,
      is_active: true,
      created_at: "2026-01-01",
      created_by: "user@test.com",
    };

    render(<ChecklistCard {...defaultProps} isMonthOpen={false} items={[mockItem]} />);

    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toBeDisabled();

    expect(screen.queryByRole("button", { name: /adicionar/i })).not.toBeInTheDocument();
  });

  it("(1) CA5/CA9/edge 1: primeira visita com storage limpo → toggle visível; lista e mensagem de vazio fora do DOM", () => {
    const primeiro = render(<ChecklistCard {...defaultProps} items={[makeItem()]} />);
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Conta Vencida")).not.toBeInTheDocument();

    primeiro.unmount();
    render(<ChecklistCard {...defaultProps} items={[]} />);
    expect(screen.getByRole("button", { name: TOGGLE_NAME })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(screen.queryByText(MSG_VAZIO)).not.toBeInTheDocument();
  });

  it("(2) seed 'true' → a lista aparece após mount (leitura em efeito — DT-P1) e aria-expanded reflete a própria preferência", async () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    render(<ChecklistCard {...defaultProps} items={[makeItem()]} />);
    // findBy: a preferência salva é aplicada em efeito de mount (DT-P1).
    await screen.findByText("Conta Vencida");
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    await waitFor(() => expect(toggle).toHaveAttribute("aria-expanded", "true"));
  });

  it.each(["FALSE", "1", "", '{"visivel":true}'])(
    "(3) CA6/edge 2: com o valor inválido %j na chave a lista nasce oculta e o toggle permanece visível",
    (valor) => {
      localStorage.setItem(CHECKLIST_KEY, valor);
      render(<ChecklistCard {...defaultProps} items={[makeItem()]} />);
      const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByText("Conta Vencida")).not.toBeInTheDocument();
    }
  );

  it("(6) RF9/CA9/edge 5: lista vazia → toggle visível; oculto → mensagem de vazio ausente; reaberto → volta", () => {
    render(<ChecklistCard {...defaultProps} items={[]} />);
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    expect(screen.queryByText(MSG_VAZIO)).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(screen.getByText(MSG_VAZIO)).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(screen.queryByText(MSG_VAZIO)).not.toBeInTheDocument();
  });

  it("(7) RF5/CA17: clique oculta e reabre imediatamente, sem surgir role=dialog", async () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    render(<ChecklistCard {...defaultProps} items={[makeItem()]} />);
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });

    fireEvent.click(toggle);
    expect(screen.queryByText("Conta Vencida")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(await screen.findByText("Conta Vencida")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("(8) RF6/CA18: foco permanece no toggle após ocultar e após reabrir (nas duas direções)", () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    render(<ChecklistCard {...defaultProps} items={[makeItem()]} />);
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    toggle.focus();
    expect(document.activeElement).toBe(toggle);

    fireEvent.click(toggle);
    expect(screen.queryByText("Conta Vencida")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(toggle);

    fireEvent.click(toggle);
    expect(screen.getByText("Conta Vencida")).toBeInTheDocument();
    expect(document.activeElement).toBe(toggle);
  });

  it("(9) RF7/CA19/DT-P3a: com controlsInert={true} o toggle está disabled, não responde a clique e permanece visível", () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    render(<ChecklistCard {...defaultProps} items={[makeItem()]} controlsInert={true} />);
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    expect(toggle).toBeVisible();
    expect(toggle).toBeDisabled();

    fireEvent.click(toggle);
    // Inércia real: a lista não muda e o toggle continua visível.
    expect(screen.getByText("Conta Vencida")).toBeInTheDocument();
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toBeVisible();
  });

  it("(10) RF8/CA20: nome acessível exato do toggle, sem contador nem dígito", () => {
    render(<ChecklistCard {...defaultProps} items={[]} />);
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    expect(toggle).toHaveAccessibleName(TOGGLE_NAME);
    expect(toggle.textContent ?? "").not.toMatch(/\d/);
  });

  it("(11) RF1/CA22/CA21: o clique do toggle não chama nenhum handler de props e a reabertura restaura linhas e alertas idênticos (storage só a própria chave)", () => {
    const onToggleItem = vi.fn();
    const onAddItem = vi.fn().mockResolvedValue(undefined);
    const onEditItem = vi.fn().mockResolvedValue(undefined);
    const onDeleteItem = vi.fn().mockResolvedValue(undefined);
    const onTriggerTransactionModal = vi.fn();
    const itens = [
      makeItem({ id: "item-1", description: "Conta Vencida", day: 5 }),
      makeItem({ id: "item-2", description: "Conta em Breve", day: 20 }),
    ];
    localStorage.setItem(CHECKLIST_KEY, "true");
    render(
      <ChecklistCard
        {...defaultProps}
        items={itens}
        budgetItems={ORCAMENTO_ESTOURO}
        onToggleItem={onToggleItem}
        onAddItem={onAddItem}
        onEditItem={onEditItem}
        onDeleteItem={onDeleteItem}
        onTriggerTransactionModal={onTriggerTransactionModal}
      />
    );
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    const linhasAntes = ["Conta Vencida", "Conta em Breve"].map(
      (d) => screen.getByText(d).textContent
    );
    const alertasAntes = screen.queryAllByRole("alert").map((a) => a.textContent);
    expect(alertasAntes).toHaveLength(1); // fixture de estouro ativa (CA7)

    fireEvent.click(toggle); // oculta
    fireEvent.click(toggle); // reabre

    expect(onToggleItem).not.toHaveBeenCalled();
    expect(onAddItem).not.toHaveBeenCalled();
    expect(onEditItem).not.toHaveBeenCalled();
    expect(onDeleteItem).not.toHaveBeenCalled();
    expect(onTriggerTransactionModal).not.toHaveBeenCalled();

    // RF1/CA22: nada foi apagado — linhas e alertas idênticos ao início.
    const linhasDepois = ["Conta Vencida", "Conta em Breve"].map(
      (d) => screen.getByText(d).textContent
    );
    const alertasDepois = screen.queryAllByRole("alert").map((a) => a.textContent);
    expect(linhasDepois).toEqual(linhasAntes);
    expect(alertasDepois).toEqual(alertasAntes);
    expect(alertasDepois).toHaveLength(1);

    // CA21: só a booleana da própria preferência, valor final reaberto.
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem(CHECKLIST_KEY)).toBe("true");
  });

  it("(12) edge 4: a preferência visível sobrevive à troca de selectedMonth (chave sem dimensão de mês/ano)", () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    const { rerender } = render(
      <ChecklistCard {...defaultProps} selectedMonth={3} items={[makeItem()]} />
    );
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Conta Vencida")).toBeInTheDocument();

    rerender(<ChecklistCard {...defaultProps} selectedMonth={4} items={[makeItem()]} />);

    const toggleDepois = screen.getByRole("button", { name: TOGGLE_NAME });
    expect(toggleDepois).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Conta Vencida")).toBeInTheDocument();
    expect(localStorage.getItem(CHECKLIST_KEY)).toBe("true");
  });
});

/**
 * T14 — casos novos da RODADA 2 (RED contra a produção da rodada 1):
 * cabeçalho espremido com "Adicionar Item" + toggle textual (CA27/CA28),
 * alertas montados DEPOIS da lista (ChecklistCard.tsx:156 — CA7/CA29),
 * teto antigo `max-h-40` (:127 — CA8) e botão no cabeçalho em vez de
 * dentro do painel (:103-108 — CA30). Os 7 abaixo falham hoje pelo
 * motivo certo, sem SyntaxError/TS2.
 */
describe("ChecklistCard — rodada 2 (RED da T14 — CA27/CA28/CA7/CA8/CA30)", () => {
  it("(R1) CA27/RF19 — o cabeçalho contém apenas bloco de título (título+subtítulo) e o controle de visibilidade; 'Adicionar Item' NÃO está no cabeçalho", () => {
    // Seed mantém o painel ABERTO para o botão existir dentro dele (CA30)
    // e poder provar que ele fica FORA do cabeçalho.
    localStorage.setItem(CHECKLIST_KEY, "true");
    render(<ChecklistCard {...defaultProps} />);
    const titulo = screen.getByRole("heading", {
      level: 2,
      name: /Checklist de Contas a Pagar/,
    });
    const blocoTitulo = titulo.parentElement as HTMLElement;
    const header = blocoTitulo.parentElement as HTMLElement;
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    const adicionar = screen.getByRole("button", { name: /Adicionar Item/ });
    // Guardas verdes (hoje e depois): subtítulo e controle no cabeçalho.
    expect(header).toContainElement(screen.getByText(/Lembretes de vencimento/));
    expect(header).toContainElement(toggle);
    // RED: hoje o cabeçalho espreme 2 botões — "Adicionar Item" (:103-108)
    // + toggle textual (:112-122); depois do GREEN só o ícone resta.
    expect(header.querySelectorAll("button").length).toBe(1);
    // RED: hoje "Adicionar Item" mora no cabeçalho (deve estar dentro do
    // painel, abaixo do rolável — CA30).
    expect(header.contains(adicionar)).toBe(false);
    // Guarda verde: a área rolável também fica fora do cabeçalho.
    const rolavel = document.querySelector(".max-h-80, .max-h-40") as HTMLElement | null;
    expect(rolavel).not.toBeNull();
    expect(header).not.toContainElement(rolavel);
  });

  it("(R2a) CA28/RF20 — painel OCULTO: controle é ícone de olho riscado (EyeOff) com aria-label E title fixos, sem texto rotulador e sem contador", () => {
    // 1ª visita, storage limpo → painel oculto (CA5).
    render(<ChecklistCard {...defaultProps} items={[makeItem()]} />);
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    // RED: hoje o rótulo é só texto dentro do botão — sem aria-label/title.
    expect(toggle).toHaveAttribute("aria-label", TOGGLE_NAME);
    expect(toggle).toHaveAttribute("title", TOGGLE_NAME);
    // RED: hoje o ícone é ChevronDown (:120), não EyeOff.
    expect(toggle.querySelector("svg.lucide-eye-off")).not.toBeNull();
    // RED: hoje há texto rotulador visível no botão.
    expect((toggle.textContent ?? "").trim()).toBe("");
    // CA20 (guarda verde): sem contador/dígito no controle.
    expect(toggle.textContent ?? "").not.toMatch(/\d/);
  });

  it("(R2b) CA28/RF20 — painel VISÍVEL (seed): controle é ícone de olho (Eye) com aria-label E title fixos, sem texto rotulador e sem contador", async () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    render(<ChecklistCard {...defaultProps} items={[makeItem()]} />);
    await screen.findByText("Conta Vencida"); // leitura pós-mount (DT-P1)
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    // RED: sem aria-label/title hoje (só texto no botão).
    expect(toggle).toHaveAttribute("aria-label", TOGGLE_NAME);
    expect(toggle).toHaveAttribute("title", TOGGLE_NAME);
    // RED: hoje o ícone é ChevronDown rotacionado (:120), não Eye.
    expect(toggle.querySelector("svg.lucide-eye")).not.toBeNull();
    // RED: hoje há texto rotulador visível no botão.
    expect((toggle.textContent ?? "").trim()).toBe("");
    // Guardas verdes: aria-expanded da própria preferência + sem dígito.
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle.textContent ?? "").not.toMatch(/\d/);
  });

  it("(R3) CA7/CA29/edge 9 — com estouro o role=alert fica CONTIDO no rolável e montado ACIMA da lista; ocultar some alertas e linhas juntos; reab restaura", () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    render(
      <ChecklistCard
        {...defaultProps}
        items={[makeItem({ amount: 100 })]}
        budgetItems={ORCAMENTO_ESTOURO}
      />
    );
    const alerta = screen.getByRole("alert");
    const linha = screen.getByText("Conta Vencida");
    const rolavel = document.querySelector(".max-h-80, .max-h-40") as HTMLElement | null;
    // Guardas verdes (hoje e depois): alerta DENTRO da área rolável.
    expect(rolavel).not.toBeNull();
    expect(rolavel).toContainElement(alerta);
    // RED: hoje os alertas são montados DEPOIS da lista (ChecklistCard.tsx:156)
    // — a linha não pode vir DEPOIS do alerta enquanto ele estiver abaixo.
    expect(
      alerta.compareDocumentPosition(linha) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // Edge 9: some junto com o painel e volta junto na reabertura.
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    fireEvent.click(toggle); // oculta
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("Conta Vencida")).not.toBeInTheDocument();

    fireEvent.click(toggle); // reabre
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Conta Vencida")).toBeInTheDocument();
  });

  it("(R4a) CA8/RF13/D15 — a área rolável usa o teto único max-h-80 com overflow-y-auto e contém as linhas", () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    render(<ChecklistCard {...defaultProps} items={[makeItem()]} />);
    // RED: hoje o único rolável é max-h-40 (:127) — não existe .max-h-80.
    const rolavel = document.querySelector(".max-h-80") as HTMLElement | null;
    expect(rolavel).not.toBeNull();
    expect(rolavel).toHaveClass("overflow-y-auto");
    expect(rolavel).toContainElement(screen.getByText("Conta Vencida"));
  });

  it("(R4b) CA8/D15 — guarda de fonte: ChecklistCard.tsx não contém mais o teto antigo max-h-40", () => {
    const fonte = fs.readFileSync(
      path.resolve(__dirname, "../../../components/pluto/ChecklistCard.tsx"),
      "utf8"
    );
    // RED: a linha 127 ainda usa max-h-40 (D8→D15 revogou o valor).
    expect(fonte).not.toContain("max-h-40");
  });

  it("(R5) CA30/RF21/D18 — 'Adicionar Item' fica DENTRO do painel abaixo da área rolável; some com o painel oculto e volta ao reabrir (mês fechado: coberto no preservado (3))", () => {
    // Sem seed → painel oculto; mês aberto para a condição de render existir.
    render(<ChecklistCard {...defaultProps} />);
    // RED: hoje o botão mora no cabeçalho e existe mesmo com a lista oculta.
    expect(
      screen.queryByRole("button", { name: /Adicionar Item/ })
    ).not.toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    fireEvent.click(toggle); // reabre o painel
    const adicionar = screen.getByRole("button", { name: /Adicionar Item/ });
    const rolavel = document.querySelector(".max-h-80, .max-h-40");
    expect(rolavel).not.toBeNull();
    // Narrow explícito após a guarda acima (TS18047 — o matcher não infere).
    if (!(rolavel instanceof HTMLElement)) {
      throw new Error("área rolável (.max-h-80) não montada");
    }
    // Fora da rolagem, dentro do painel (D18) — guarda verde hoje e depois.
    expect(rolavel).not.toContainElement(adicionar);
    // RED: hoje o botão ANTECEDE a área rolável (está no cabeçalho,
    // :103-108); depois do GREEN ele vem DEPOIS do rolável (abaixo dela).
    expect(
      rolavel.compareDocumentPosition(adicionar) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    fireEvent.click(toggle); // oculta → botão some do DOM
    expect(
      screen.queryByRole("button", { name: /Adicionar Item/ })
    ).not.toBeInTheDocument();

    fireEvent.click(toggle); // reabre → volta
    expect(screen.getByRole("button", { name: /Adicionar Item/ })).toBeInTheDocument();
  });
});
