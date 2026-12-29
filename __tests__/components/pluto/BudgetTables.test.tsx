import fs from "fs";
import path from "path";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import BudgetTables from "@/components/pluto/BudgetTables";

const revenues = [
  { category_id: "c2", category_name: "Salário", category_type: "receita", amount: 5000 },
] as never;
const expenses = [
  { category_id: "c1", category_name: "Alimentação", category_type: "despesa", amount: 1000 },
] as never;

const baseProps = {
  revenues,
  expenses,
  isEditable: true,
  editingCategoryId: null,
  tempAmount: "",
  savingCategoryId: null,
  onTempAmountChange: vi.fn(),
  onCellClick: vi.fn(),
  onSaveInline: vi.fn(),
  onCancelEdit: vi.fn(),
};

describe("BudgetTables", () => {
  it("renderiza linhas de receitas e despesas", () => {
    render(<BudgetTables {...baseProps} />);
    expect(screen.getByText("Receitas")).toBeInTheDocument();
    expect(screen.getByText("Despesas")).toBeInTheDocument();
    expect(screen.getByText("Salário")).toBeInTheDocument();
    expect(screen.getByText("Alimentação")).toBeInTheDocument();
  });

  it("renderiza estados vazios", () => {
    render(<BudgetTables {...baseProps} revenues={[]} expenses={[]} />);
    expect(screen.getByText("Nenhuma receita planejada.")).toBeInTheDocument();
    expect(screen.getByText("Nenhuma despesa planejada.")).toBeInTheDocument();
  });

  it("clique na célula chama onCellClick quando editável", () => {
    const onCellClick = vi.fn();
    render(<BudgetTables {...baseProps} onCellClick={onCellClick} />);
    // Span do valor (classe com cursor-pointer); matcher funcional evita
    // acoplar ao espaço inseparável do Intl.NumberFormat pt-BR.
    const amount = screen.getByText(
      (content, el) => el?.tagName === "SPAN" && content.includes("1.000")
    );
    fireEvent.click(amount);
    expect(onCellClick).toHaveBeenCalledWith("c1", 1000);
  });

  it("mostra input quando a categoria está em edição e Escape cancela", () => {
    const onCancelEdit = vi.fn();
    render(<BudgetTables {...baseProps} editingCategoryId="c1" tempAmount="1000" onCancelEdit={onCancelEdit} />);
    const input = screen.getByDisplayValue("1000");
    expect(input).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onCancelEdit).toHaveBeenCalled();
  });
});

/**
 * Item 13 — ordenação alfabética de apresentação (RF10/RF11, CA1/CA2,
 * edges 12-13). A ordem exibida nas listas de Receitas e Despesas do
 * Orçamento Anual tem chave = string de `normalizeName` (caixa e acento
 * ignorados), comparação lexicográfica não-locale (D5 — sem collator) e
 * desempate estável; a ordenação é cópia de apresentação (D6 — a prop não
 * é mutada). RED: o `renderTable` atual faz `rows.map` sem `sort`.
 */

/** Ordem das categorias (coluna 0) na tabela por índice: 0 = Receitas, 1 = Despesas. */
function tableCategoryOrder(tableIndex: number): string[] {
  const table = screen.getAllByRole("table")[tableIndex];
  const dataRows = within(table).getAllByRole("row").slice(1); // pula o cabeçalho
  return dataRows.map((row) => (row as HTMLTableRowElement).cells[0]?.textContent ?? "");
}

function makeItems(
  names: string[],
  categoryType: "receita" | "despesa",
  idPrefix: string
) {
  return names.map((name, i) => ({
    category_id: `${idPrefix}-${i}`,
    category_name: name,
    category_type: categoryType,
    amount: 100,
  })) as never;
}

describe("BudgetTables — ordenação alfabética (item 13, RF10/RF11)", () => {
  it("CA1/edge 13: receitas e despesas desordenadas exibem Alimentação → aluguel → Zebra (chave de normalizeName)", () => {
    const unsorted = ["Zebra", "aluguel", "Alimentação"];
    render(
      <BudgetTables
        {...baseProps}
        revenues={makeItems(unsorted, "receita", "r")}
        expenses={makeItems(unsorted, "despesa", "d")}
      />
    );
    const expected = ["Alimentação", "aluguel", "Zebra"];
    expect(tableCategoryOrder(0)).toEqual(expected);
    expect(tableCategoryOrder(1)).toEqual(expected);
  });

  it("CA2/edge 12: empate na chave normalizada ('Alimentação' e 'alimentacao') preserva a ordem original entre as duas linhas", () => {
    render(
      <BudgetTables
        {...baseProps}
        revenues={makeItems(["Zebra", "Alimentação", "alimentacao"], "receita", "r")}
        expenses={makeItems(["Zebra", "Alimentação", "alimentacao"], "despesa", "d")}
      />
    );
    // 'alimentacao' === 'Alimentação' normalizados → desempate estável:
    // a ordem de entrada do par (Alimentação antes de alimentacao) é mantida.
    const expected = ["Alimentação", "alimentacao", "Zebra"];
    expect(tableCategoryOrder(0)).toEqual(expected);
    expect(tableCategoryOrder(1)).toEqual(expected);
  });

  it("RF11: o array de prop não é mutado após o render (a ordenação é sobre cópia)", () => {
    const revenues = makeItems(["Zebra", "aluguel", "Alimentação"], "receita", "r");
    render(<BudgetTables {...baseProps} revenues={revenues} expenses={[]} />);
    expect((revenues as { category_name: string }[]).map((i) => i.category_name)).toEqual([
      "Zebra",
      "aluguel",
      "Alimentação",
    ]);
  });

  it("D5: a fonte de BudgetTables.tsx não contém 'localeCompare' (comparação não-locale)", () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, "../../../components/pluto/BudgetTables.tsx"),
      "utf8"
    );
    expect(source).not.toContain("localeCompare");
  });
});
