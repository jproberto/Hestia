import fs from "fs";
import path from "path";
import { render, screen, within, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { ModuleLayout } from "@/components/layout/ModuleLayout";
import { usePathname } from "next/navigation";

/**
 * Contrato RED — TASK-015 (Patch v3, navegação em abas).
 *
 * Derivado de: spec.md P4 (CA-P3-05, CA-P3-06, CA-P3-07) + P3 (R8–R10) +
 * tasks.json TASK-015 acceptanceCriteria + plan.md
 * (`isActive = pathname === item.href || pathname.startsWith(item.href + '/')`,
 * estilo ativo `border-b-2 font-semibold` na cor do módulo, D12 transversal).
 *
 * Este teste DEVE falhar antes da implementação de Hefesto (RED): hoje o
 * ModuleLayout não marca aria-current nem estilo de aba ativa.
 */

// Padrão do repo (ver __tests__/app/pluto/months/page.test.tsx e
// __tests__/app/dashboard/page.test.tsx): mock local sobrescreve o mock
// global de __tests__/setup.ts e devolve o pathname por teste.
vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
}));

const mockUsePathname = usePathname as Mock;

// navItems espelham components/milon/MilonLayout.tsx (TASK-014, D10)
const milonNavItems = [
  { href: "/milon/exercises", label: "Exercícios" },
  { href: "/milon/programs", label: "Programas" },
];

// navItems espelham components/layout/PlutoLayout.tsx (D12 — transversal)
// Pluto 12 — item 12 (D12): ordem Lançamentos → Orçamento Anual → Meses e Períodos.
const plutoNavItems = [
  { href: "/pluto/transactions", label: "Lançamentos" },
  { href: "/pluto/budget", label: "Orçamento Anual" },
  { href: "/pluto/months", label: "Meses e Períodos" },
];

function renderModuleLayout({
  navItems,
  pathname,
  moduleName = "Mílon",
  color = "#B7602B",
}: {
  navItems: { href: string; label: string }[];
  pathname: string;
  moduleName?: string;
  color?: string;
}) {
  mockUsePathname.mockReturnValue(pathname);
  return render(
    <ModuleLayout
      mascot="/mascots/test.png"
      moduleName={moduleName}
      color={color}
      navItems={navItems}
      pageTitle="Título da página"
    >
      <div>Children</div>
    </ModuleLayout>
  );
}

function getNav(): HTMLElement {
  return screen.getByRole("navigation");
}

/** Links da nav do módulo com aria-current="page" (a "aba ativa"). */
function activeLinks(): HTMLElement[] {
  return within(getNav())
    .queryAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page");
}

/** R8 / AC "exatamente um link tem aria-current='page' em qualquer momento". */
function expectExactlyOneActiveLink(): HTMLElement[] {
  const active = activeLinks();
  expect(active).toHaveLength(1);
  return active;
}

describe("ModuleLayout — aba ativa derivada da URL (TASK-015)", () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  describe("Mílon (CA-P3-05 / CA-P3-06)", () => {
    it("em /milon/exercises, Exercícios tem aria-current='page' + estilo ativo e Programas não", () => {
      renderModuleLayout({ navItems: milonNavItems, pathname: "/milon/exercises" });

      const exercicios = screen.getByRole("link", { name: "Exercícios" });
      const programas = screen.getByRole("link", { name: "Programas" });

      expect(exercicios).toHaveAttribute("aria-current", "page");
      expect(exercicios).toHaveClass("border-b-2");
      expect(exercicios).toHaveClass("font-semibold");

      expect(programas).not.toHaveAttribute("aria-current", "page");
      expect(programas).not.toHaveClass("border-b-2");
    });

    it("em /milon/programs, Programas é a única aba ativa (URL direta, sem clique anterior)", () => {
      renderModuleLayout({ navItems: milonNavItems, pathname: "/milon/programs" });

      const programas = screen.getByRole("link", { name: "Programas" });
      const exercicios = screen.getByRole("link", { name: "Exercícios" });

      const active = expectExactlyOneActiveLink();
      expect(active[0]).toBe(programas);
      expect(programas).toHaveClass("border-b-2");
      expect(programas).toHaveClass("font-semibold");
      expect(exercicios).not.toHaveAttribute("aria-current", "page");
    });

    it("em /milon/exercises, exatamente um link da nav fica com aria-current='page'", () => {
      renderModuleLayout({ navItems: milonNavItems, pathname: "/milon/exercises" });

      const active = expectExactlyOneActiveLink();
      expect(active[0]).toBe(screen.getByRole("link", { name: "Exercícios" }));
    });

    it("match por prefixo + '/': pathname /milon/exercises/abc mantém Exercícios ativa", () => {
      // AC do tasks.json: "match exato ou prefixo + '/'".
      renderModuleLayout({ navItems: milonNavItems, pathname: "/milon/exercises/abc" });

      const active = expectExactlyOneActiveLink();
      expect(active[0]).toBe(screen.getByRole("link", { name: "Exercícios" }));
    });
  });

  describe("Pluto — transversal, sem código condicional por módulo (CA-P3-07 / D12)", () => {
    it.each([
      ["/pluto/budget", "Orçamento Anual"],
      ["/pluto/months", "Meses e Períodos"],
      ["/pluto/transactions", "Lançamentos"],
    ])("em %s, o link %s é o único ativo, pela mesma regra do Mílon", (pathname, activeLabel) => {
      renderModuleLayout({
        navItems: plutoNavItems,
        pathname,
        moduleName: "Pluto",
        color: "#35472D",
      });

      const active = expectExactlyOneActiveLink();
      expect(active[0]).toBe(screen.getByRole("link", { name: activeLabel }));
      expect(active[0]).toHaveClass("border-b-2");
      expect(active[0]).toHaveClass("font-semibold");

      for (const item of plutoNavItems) {
        const link = screen.getByRole("link", { name: item.label });
        if (item.label === activeLabel) continue;
        expect(link).not.toHaveAttribute("aria-current", "page");
        expect(link).not.toHaveClass("border-b-2");
      }
    });

    // Pluto 12 — cenário 4 / DT-4: fidelidade automatizada do espelho.
    // Lê a fonte components/layout/PlutoLayout.tsx (mesmo padrão de
    // leitura de __tests__/app/milon/page.test.tsx: fs.readFileSync +
    // path.resolve), extrai a sequência de pares href+label do array
    // plutoNavItems e a compara com o espelho local. RED: a produção ainda
    // está na ordem antiga (Orçamento Anual → Meses e Períodos → Lançamentos).
    it("a sequência de pares href+label lida da fonte é igual ao espelho local (fidelidade)", () => {
      const source = fs.readFileSync(
        path.resolve(__dirname, "../../../components/layout/PlutoLayout.tsx"),
        "utf8"
      );

      const fromSource = Array.from(
        source.matchAll(/\{\s*href:\s*"([^"]+)",\s*label:\s*"([^"]+)"\s*\}/g)
      ).map(([, href, label]) => ({ href, label }));

      expect(fromSource).toEqual(plutoNavItems);
    });
  });

  describe("acessibilidade (AC: tecnologia assistiva identifica a página atual)", () => {
    it("a aba ativa é identificável por tecnologia assistiva via aria-current='page'", () => {
      renderModuleLayout({ navItems: milonNavItems, pathname: "/milon/exercises" });

      const current = within(getNav()).getByRole("link", {
        current: "page",
      });
      expect(current).toHaveTextContent("Exercícios");
    });
  });
});

// ---------------------------------------------------------------------------
// T15 — RED do layout (Pluto 13/14/15, rodada 2): slot opt-in `headerActions`
// na linha do título. Fonte da verdade:
// - `tasks.json` → task T15 (description + acceptanceCriteria);
// - `plan.md` §Layout—linha do título / contrato DT-P9 / §Tasks (T15 → T18);
// - `spec.md` RF18, CA25/CA26 e D17 (Mílon/Hestia intocados).
//
// RED esperado (T15 AC1): a prop `headerActions` ainda NÃO existe em
// ModuleLayout (grep = 0), então o caso (a) falha por ASSEÇÃO — o nó do slot
// não é encontrado dentro do <header>. O caso (b) (preservação: sem a prop o
// DOM do cabeçalho é idêntico ao atual — DT-P9/D17) é guarda VERDE hoje e
// permanece verde após o GREEN da T18. Falhas de asserção, sem SyntaxError
// (o vitest não faz typecheck; `npx tsc --noEmit` só limpa após a T18, quando
// a prop passa a existir).
// ---------------------------------------------------------------------------
describe("ModuleLayout — linha do título / slot headerActions (T15 — RED da T18)", () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  /** Elemento obrigatório: falha com asserção (não TypeError) se ausente. */
  function must<T extends Element>(el: T | null): T {
    expect(el).not.toBeNull();
    return el as T;
  }

  /** Menor ancestral comum de dois elementos do mesmo documento. */
  function commonAncestor(a: Element, b: Element): Element | null {
    const ancestors: Element[] = [];
    for (let n: Element | null = a; n; n = n.parentElement) ancestors.push(n);
    for (let n: Element | null = b; n; n = n.parentElement) {
      if (ancestors.includes(n)) return n;
    }
    return null;
  }

  /** `a` aparece antes de `b` na ordem do documento. */
  function precedes(a: Element, b: Element): boolean {
    return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  }

  /**
   * "Mesma linha, alinhada à direita" (RF18/CA25/CA26): o menor ancestral
   * comum de título e slot é um contêiner flex HORIZONTAL (não flex-col) que
   * alinha o slot à direita — justify-between/justify-end no contêiner (padrão
   * dos cabeçalhos internos citados em RF18: `AccountCardGrid.tsx:62` e
   * `app/pluto/budget/page.tsx:51`) ou ml-auto no caminho até o slot.
   */
  function isRightRow(row: Element, action: Element): boolean {
    const rowCls = String(row.className);
    if (!/\bflex\b/.test(rowCls) || /\bflex-col\b/.test(rowCls)) return false;
    if (/(?:^|\s)(?:justify-between|justify-end)(?:\s|$)/.test(rowCls)) return true;
    for (let n: Element | null = action; n && n !== row; n = n.parentElement) {
      if (/(?:^|\s)ml-auto(?:\s|$)/.test(String(n.className))) return true;
    }
    return false;
  }

  it("(a) com headerActions, o slot renderiza na MESMA linha do h1, alinhado à direita, e o subtítulo permanece abaixo (RF18/DT-P9 — RED: a prop não existe)", () => {
    mockUsePathname.mockReturnValue("/pluto/transactions");

    // Nó de teste no slot (CA25/CA26 — os seletores reais entram na T18).
    // A prop ainda não existe em ModuleLayoutProps: o caso falha por asserção
    // no RED e compila de novo após o GREEN da T18.
    const { container } = render(
      <ModuleLayout
        mascot="/mascots/test.png"
        moduleName="Pluto"
        color="#35472D"
        navItems={plutoNavItems}
        pageTitle="Lançamentos"
        pageSubtitle="Registre e gerencie suas transações financeiras."
        headerActions={<button type="button">SELETOR_TESTE</button>}
      >
        <div>Children</div>
      </ModuleLayout>
    );

    const header = must(container.querySelector("header"));

    // O conteúdo do slot existe e está DENTRO do cabeçalho — hoje a prop é
    // ignorada e o botão não é montado → getByRole falha (RED por asserção).
    const action = within(header).getByRole("button", { name: "SELETOR_TESTE" });
    const h1 = within(header).getByRole("heading", { level: 1, name: "Lançamentos" });
    const subtitle = within(header).getByText("Registre e gerencie suas transações financeiras.");

    // Mesma linha: título e slot compartilham um contêiner flex horizontal.
    const row = must(commonAncestor(h1, action));
    expect(isRightRow(row, action)).toBe(true);

    // Ordem do documento: título → slot (à direita) → subtítulo abaixo.
    expect(precedes(h1, action)).toBe(true);
    expect(precedes(action, subtitle)).toBe(true);
    // O subtítulo NÃO entra na linha do título (permanece abaixo dela).
    expect(row.contains(subtitle)).toBe(false);

    // Fora do conteúdo: não é uma linha separada no topo do <main> (CA25/CA26).
    const main = must(container.querySelector("main"));
    expect(main.contains(action)).toBe(false);
  });

  it("(b) sem headerActions, o DOM do cabeçalho permanece idêntico ao atual — nenhum nó extra (D17/DT-P9 — Mílon/Hestia intocados)", () => {
    mockUsePathname.mockReturnValue("/milon/exercises");

    const { container } = render(
      <ModuleLayout
        mascot="/mascots/test.png"
        moduleName="Mílon"
        color="#B7602B"
        navItems={milonNavItems}
        pageTitle="Título da página"
        pageSubtitle="Subtítulo da página"
      >
        <div>Children</div>
      </ModuleLayout>
    );

    const header = must(container.querySelector("header"));

    // Estrutura idêntica à atual: exatamente h1 + p como únicos elementos do
    // cabeçalho — sem wrapper de slot, botão, select ou qualquer nó extra.
    expect(Array.from(header.querySelectorAll("*")).map((el) => el.tagName)).toEqual(["H1", "P"]);
    expect(header.querySelector("button")).toBeNull();
    expect(header.querySelector("select")).toBeNull();

    // Subtítulo permanece abaixo do título e o conteúdo permanece no <main>.
    const h1 = within(header).getByRole("heading", { level: 1, name: "Título da página" });
    const subtitle = within(header).getByText("Subtítulo da página");
    expect(precedes(h1, subtitle)).toBe(true);
    const main = must(container.querySelector("main"));
    expect(within(main).getByText("Children")).toBeInTheDocument();
  });
});
