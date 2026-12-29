import { render, screen, cleanup, waitFor, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'
import TransactionsPage from '@/app/pluto/transactions/page'
import { getTransactionsByMonth } from '@/lib/pluto/db/transactions'
import { getAccounts } from '@/lib/pluto/db/accounts'
import { getCategories } from '@/lib/pluto/db/categories'
import { getMonthlyPeriods, getAllOpenMonthlyPeriods } from '@/lib/pluto/db/months'
import { getBudgets } from '@/lib/pluto/db/budget'
import { getChecklistItemsByMonth, getGlobalChecklistItems } from '@/lib/pluto/db/checklist'
import { usePathname } from 'next/navigation'
import type {
  Account,
  BudgetItem,
  Category,
  ChecklistItem,
  MonthlyPeriod,
  TransactionWithDetails,
} from '@/lib/pluto/types'

interface TransactionsPageMockData {
  allOpenMonthlyPeriods: MonthlyPeriod[];
  monthlyPeriods: MonthlyPeriod[];
  budgets: BudgetItem[];
  transactions: TransactionWithDetails[];
  accounts: Account[];
  categories: Category[];
  checklistItems: ChecklistItem[];
  globalChecklistItems: ChecklistItem[];
}

vi.mock('@/utils/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: () => Promise.resolve({ data: { user: { email: 'teste@hestia.com' } } })
    }
  })
}))

// Client Supabase mockado globalmente em __tests__/setup.ts (task 49).

vi.mock('@/lib/pluto/db/transactions', () => ({
  getTransactionsByMonth: vi.fn(),
  createTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
}))

vi.mock('@/lib/pluto/db/accounts', () => ({
  getAccounts: vi.fn(),
  getOrCreateAccount: vi.fn(),
}))

vi.mock('@/lib/pluto/db/categories', () => ({
  getCategories: vi.fn(),
  getOrCreateCategory: vi.fn(),
}))

vi.mock('@/lib/pluto/db/months', () => ({
  getMonthlyPeriods: vi.fn(),
  getAllOpenMonthlyPeriods: vi.fn(),
}))

vi.mock('@/lib/pluto/db/budget', () => ({
  getBudgets: vi.fn(),
  adjustBudgetItem: vi.fn(),
}))

vi.mock('@/lib/pluto/db/checklist', () => ({
  getChecklistItemsByMonth: vi.fn(),
  createChecklistItem: vi.fn(),
  updateChecklistItem: vi.fn(),
  deleteChecklistItem: vi.fn(),
  toggleChecklistItemCompletion: vi.fn(),
  getGlobalChecklistItems: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
}))

const mockUsePathname = usePathname as Mock

function renderTransactionsPage(pathname = '/pluto/transactions') {
  mockUsePathname.mockReturnValue(pathname)
  return render(<TransactionsPage />)
}

// Isolamento DT-P7 (T8 item A): todo caso começa com storage limpo — a
// primeira visita é o padrão (RF3/CA5/CA13); os casos que assertam conteúdo
// de listas visíveis semeiam as chaves literais antes do render (guardas
// verdes antes e depois do GREEN — a produção sem a T9 ignora storage).
beforeEach(() => {
  localStorage.clear()
})

// Chaves — literais fixados no P2 (DT-P2/RF4/RF17), casa única em
// lib/pluto/visibility-prefs.ts.
const CHECKLIST_KEY = 'pluto.visibility.checklist'
const GLOBAL_KEY = 'pluto.visibility.statement.global'
const A1_KEY = 'pluto.visibility.statement.account.a1'

// Rótulos fixos (DT-P6 — RF8/CA20).
const CHECKLIST_TOGGLE = 'Mostrar ou ocultar lista do checklist'
const GLOBAL_TOGGLE = 'Mostrar ou ocultar lançamentos de todas as contas e cartões'
const MSG_VAZIO_GERAL = /Nenhuma conta ou cartão cadastrado ainda/
const CTA_VAZIO_GERAL = /Cadastrar Primeira Conta ou Cartão/
const MSG_LOADING = /Carregando contas e lançamentos/
const MSG_VAZIO_BLOCO = /Nenhum lançamento nesta conta no mês de/

/** Seeds DT-P7 para os casos que assertam listas visíveis. */
function seedVisibilityPreferencesVisible() {
  localStorage.setItem(CHECKLIST_KEY, 'true')
  localStorage.setItem(GLOBAL_KEY, 'true')
  localStorage.setItem(A1_KEY, 'true')
}

const mockEmptyData: TransactionsPageMockData = {
  allOpenMonthlyPeriods: [],
  monthlyPeriods: [],
  budgets: [],
  transactions: [],
  accounts: [],
  categories: [],
  checklistItems: [],
  globalChecklistItems: [],
}

const mockHasData: TransactionsPageMockData = {
  allOpenMonthlyPeriods: [
    { id: 'p1', year: 2026, month: 3, status: 'aberto', created_at: '2026-03-01T00:00:00Z', created_by: 'teste@hestia.com' },
  ],
  monthlyPeriods: [
    { id: 'p1', year: 2026, month: 3, status: 'aberto', created_at: '2026-03-01T00:00:00Z', created_by: 'teste@hestia.com' },
  ],
  budgets: [
    { category_id: 'c1', category_name: 'Alimentação', category_type: 'despesa', amount: 1000, start_month: 1 },
    { category_id: 'c2', category_name: 'Salário', category_type: 'receita', amount: 5000, start_month: 1 },
  ],
  transactions: [
    {
      id: 't1',
      description: 'Supermercado',
      amount: 200,
      type: 'despesa',
      is_refund: false,
      date: '2026-03-15',
      category_id: 'c1',
      account_id: 'a1',
      period_year: 2026,
      period_month: 3,
      category_name: 'Alimentação',
      account_name: 'Itaú Corrente',
      created_at: '2026-03-15T00:00:00Z',
      created_by: 'teste@hestia.com',
    },
  ],
  accounts: [{ id: 'a1', name: 'Itaú Corrente', type: 'conta', created_at: null, created_by: null }],
  categories: [{ id: 'c1', name: 'Alimentação', type: 'despesa', created_at: '2026-01-01T00:00:00Z', created_by: 'teste@hestia.com' }],
  checklistItems: [],
  globalChecklistItems: [],
}

function setupMocks(data: TransactionsPageMockData) {
  ;(getAllOpenMonthlyPeriods as Mock).mockResolvedValue(data.allOpenMonthlyPeriods)
  ;(getMonthlyPeriods as Mock).mockResolvedValue(data.monthlyPeriods)
  ;(getBudgets as Mock).mockResolvedValue(data.budgets)
  ;(getTransactionsByMonth as Mock).mockResolvedValue(data.transactions)
  ;(getAccounts as Mock).mockResolvedValue(data.accounts)
  ;(getCategories as Mock).mockResolvedValue(data.categories)
  ;(getChecklistItemsByMonth as Mock).mockResolvedValue(data.checklistItems)
  ;(getGlobalChecklistItems as Mock).mockResolvedValue(data.globalChecklistItems)
}

describe('Transactions Page /pluto/transactions - Layout & Rendering', () => {
  beforeEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  describe('PlutoLayout wrapper', () => {
    it('renders Pluto module header with mascot and title', async () => {
      setupMocks(mockEmptyData)

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByAltText('Pluto mascote')).toBeInTheDocument()
        expect(screen.getByText('Pluto')).toBeInTheDocument()
      })
    })

    it('renders Pluto navigation tabs', async () => {
      setupMocks(mockEmptyData)

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByText('Orçamento Anual')).toBeInTheDocument()
        expect(screen.getByText('Meses e Períodos')).toBeInTheDocument()
        expect(screen.getAllByText('Lançamentos').length).toBeGreaterThanOrEqual(1)
      })
    })

    // Pluto 12 — item 12 / cenário 1 (R1/D12): a nav renderizada apresenta os
    // links na ordem Lançamentos → Orçamento Anual → Meses e Períodos. A nav
    // (role=navigation) contém apenas os links das abas (ModuleLayout linhas
    // 65–88) — o link "Voltar ao Dashboard" fica fora dela. RED: a produção
    // ainda renderiza Orçamento Anual → Meses e Períodos → Lançamentos.
    it('renders navigation links in the exact order Lançamentos → Orçamento Anual → Meses e Períodos', async () => {
      setupMocks(mockEmptyData)

      renderTransactionsPage()

      await waitFor(() => {
        const nav = screen.getByRole('navigation')
        const labels = within(nav)
          .getAllByRole('link')
          .map((link) => link.textContent?.trim())

        expect(labels).toEqual(['Lançamentos', 'Orçamento Anual', 'Meses e Períodos'])
      })
    })

    it('renders page title and subtitle', async () => {
      setupMocks(mockHasData)

      renderTransactionsPage()

      await waitFor(() => {
        // Page title is in header (h1), nav has links
        const title = screen.getByRole('heading', { name: 'Lançamentos', level: 1 })
        expect(title).toBeInTheDocument()
        expect(screen.getByText('Registre e gerencie suas transações financeiras.')).toBeInTheDocument()
      })
    })

    it('renders back to dashboard link', async () => {
      setupMocks(mockEmptyData)

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByTitle('Voltar ao Dashboard')).toBeInTheDocument()
      })
    })

    it('renders logout button', async () => {
      setupMocks(mockEmptyData)

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByLabelText('Sair')).toBeInTheDocument()
      })
    })
  })

  // TASK-019 (CA-P3-07 / D12 transversal): a aba da URL é marcada pelo
  // ModuleLayout (TASK-015) — estilo ativo 'border-b-2 font-semibold' na cor
  // do módulo #35472D (components/layout/PlutoLayout.tsx).
  describe('Active tab (CA-P3-07 / D12 transversal)', () => {
    it("em /pluto/transactions, 'Lançamentos' é a única aba com aria-current='page' + estilo ativo", async () => {
      setupMocks(mockEmptyData)

      renderTransactionsPage('/pluto/transactions')

      await waitFor(() => {
        const nav = screen.getByRole('navigation')

        expect(within(nav).getAllByRole('link', { current: 'page' })).toHaveLength(1)

        const active = within(nav).getByRole('link', { name: 'Lançamentos' })
        expect(active).toHaveAttribute('aria-current', 'page')
        expect(active).toHaveClass('border-b-2')
        expect(active).toHaveClass('font-semibold')
        expect(active).toHaveStyle({ color: '#35472D' })

        expect(within(nav).getByRole('link', { name: 'Orçamento Anual' })).not.toHaveAttribute('aria-current', 'page')
        expect(within(nav).getByRole('link', { name: 'Meses e Períodos' })).not.toHaveAttribute('aria-current', 'page')
      })
    })
  })

  describe('Empty state (no open months)', () => {
it('shows message when no months are open', async () => {
      setupMocks(mockEmptyData)

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByText(/Nenhum mês está/i)).toBeInTheDocument()
        expect(screen.getByText('Aberto')).toBeInTheDocument()
        expect(screen.getByText(/para lançamentos\./i)).toBeInTheDocument()
        expect(screen.getByText('Ir para Gestão de Meses e Períodos 📅')).toBeInTheDocument()
      })
    })
    })

    it('does not render transactions grid when empty', async () => {
      setupMocks(mockEmptyData)

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.queryByText('Supermercado')).not.toBeInTheDocument()
      })
    })
  })

  describe('Loading state', () => {
    it('renders without error while fetching data', async () => {
      setupMocks(mockEmptyData)

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByAltText('Pluto mascote')).toBeInTheDocument()
      })
    })
  })

  describe('Has data state', () => {
    it('renders budget comparison tables (Receitas and Despesas)', async () => {
      setupMocks(mockHasData)
      // T8 item A (DT-P7): seeds para a linha de bloco ficar visível — guardas
      // verdes antes (produção sem toggle ignorava storage) e depois.
      seedVisibilityPreferencesVisible()

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByText('📈 Receitas')).toBeInTheDocument()
        expect(screen.getByText('📉 Despesas')).toBeInTheDocument()
        // Estado assentado: 'Alimentação' aparece na linha do orçamento (Despesas)
        // e na linha do lançamento (grid de contas) — antes, o teste passava por
        // acidente numa janela transitória do duplo fetch (loading do 2º ciclo
        // desmontava o grid; ver ARC-002/task 45).
        expect(screen.getAllByText('Alimentação')).toHaveLength(2)
        expect(screen.getByText('Salário')).toBeInTheDocument()
      })
    })

    it('renders accounts and cards grid with transactions', async () => {
      setupMocks(mockHasData)
      // T8 item A (DT-P7): global + individual + checklist abertos para as
      // linhas do bloco existirem — guardas verdes antes e depois.
      seedVisibilityPreferencesVisible()

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByText('Contas e Cartões')).toBeInTheDocument()
        expect(screen.getByText('Itaú Corrente')).toBeInTheDocument()
        expect(screen.getByText('Supermercado')).toBeInTheDocument()
        expect(screen.getAllByText('R$ 200,00').length).toBeGreaterThan(0)
      })
    })

    it('shows month/year selectors', async () => {
      setupMocks(mockHasData)

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByLabelText('Ano:')).toBeInTheDocument()
        expect(screen.getByLabelText('Mês:')).toBeInTheDocument()
      })
    })

    it('shows month saldo', async () => {
      setupMocks(mockHasData)

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByText('💰 Saldo do Mês')).toBeInTheDocument()
      })
    })
  })

  describe('Checklist card', () => {
    it('renders checklist card when month is open', async () => {
      setupMocks(mockHasData)

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByText('Checklist de Contas a Pagar / Receber')).toBeInTheDocument()
      })
    })
  })

  describe('Error handling', () => {
    it('shows error message on data fetch error', async () => {
      ;(getAllOpenMonthlyPeriods as Mock).mockRejectedValue(new Error('DB error'))

      renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByText('DB error')).toBeInTheDocument()
      })
    })
  })

  describe('Navigation between Pluto pages', () => {
    it('maintains Pluto module context when re-rendering', async () => {
      setupMocks(mockHasData)

      const { rerender } = renderTransactionsPage()

      await waitFor(() => {
        expect(screen.getByAltText('Pluto mascote')).toBeInTheDocument()
      })

      rerender(<TransactionsPage />)

      await waitFor(() => {
        expect(screen.getByAltText('Pluto mascote')).toBeInTheDocument()
        expect(screen.getByText('Pluto')).toBeInTheDocument()
      })
    })
  })

// ---------------------------------------------------------------------------
// T8 — RED da composição na página de Lançamentos (Pluto 13/14/15): primeira
// visita, loading e erro (P3). Fonte da verdade:
// - `tasks.json` → task T8 (description + acceptanceCriteria literais);
// - `plan.md` §Página/§P3 — DT-P3a (`controlsInert = loading || errorMsg !==
//   null` repassado a ChecklistCard e AccountCardGrid), DT-P3b (grid montado
//   com condição própria `controlsInert || (anos > 0 && meses > 0)`;
//   BudgetComparisonSection mantém a condição original), DT-P3c (em erro os
//   controles existentes ficam inertes) e DT-P3d (ramo vazio do grid suprimido
//   em erro — implementada na T7, sinal chega pela página);
// - `spec.md` RF1/RF3/RF7, CA5/CA13/CA19, cenários 7 e 8 da §7 e edges 1, 3, 8.
//
// RED esperado (T8 AC1): a página ainda NÃO define `controlsInert` nem
// desacopla o gate do extrato (isso é a T9), então os casos (2) e (3) falham
// — checklist sem `disabled` e cabeçalho "Contas e Cartões" + toggle global
// fora do DOM na 1ª carga e no erro de 1ª carga. Os casos (1) e (4) são
// guardas verdes já hoje (os componentes T5/T7 estão GREEN) e permanecem
// verdes após o GREEN da T9. Falhas de asserção, sem SyntaxError/TS2.
// ---------------------------------------------------------------------------
describe('Composição de visibilidade na página de Lançamentos (T8 — RED da T9)', () => {
  function toggleChecklist(): HTMLElement {
    return screen.getByRole('button', { name: CHECKLIST_TOGGLE })
  }

  function toggleGlobal(): HTMLElement {
    return screen.getByRole('button', { name: GLOBAL_TOGGLE })
  }

  /**
   * Toggles individuais do extrato — prefixo individual, excluindo o global
   * (cujo nome também começa por "Mostrar ou ocultar lançamentos de").
   * CA19/CA20: nenhum é inventado para bloco não carregado.
   */
  function togglesIndividuais(): HTMLElement[] {
    return screen.queryAllByRole('button', {
      name: /^Mostrar ou ocultar lançamentos de (?!todas as contas e cartões)/,
    })
  }

  // ---------------------------------------------------------------------------
  // T15 (rodada 2) reescreve o caso (1) da T8 — substituição mapeada em
  // plan.md §Tasks/Revogações, linha T8/T9: o controle geral com blocos passa
  // a exigir o rótulo DERIVADO "Mostrar todos" (CA35/RF15.3 — o rótulo fixo
  // vale só sem blocos, CA36, preservado nos casos (2) e (3)); e o botão
  // "+ Nova Transação" migrou para dentro do painel do bloco (CA31/D18,
  // T16), portanto some do DOM com o bloco oculto na primeira visita.
  // Nenhum caso foi apagado — o caso (1) é o mesmo, com asserções da rodada 2.
  // RED esperado (T15 AC1): hoje o geral tem rótulo fixo e o rodapé do bloco
  // monta "+ Nova Transação" sempre → falha de asserção, sem SyntaxError.
  // ---------------------------------------------------------------------------
  it('(1) CA5/CA13/CA35/CA31/RF1/CA22/edges 1 e 3 — primeira visita (storage limpo) com dados assentados: checklist oculto, controle geral com rótulo DERIVADO "Mostrar todos", 1 individual oculto, listas ocultas, cabeçalhos/saldo/comparação/CTAs visíveis e processados', async () => {
    setupMocks(mockHasData)

    renderTransactionsPage()

    // Os 3 níveis de controle existem e nascem FECHADOS (RF3/CA5/CA13).
    await waitFor(() => {
      expect(toggleChecklist()).toBeVisible()
      expect(toggleChecklist()).toHaveAttribute('aria-expanded', 'false')

      // CA35 (T15): com blocos renderizados e tudo oculto, o rótulo do geral
      // é DERIVADO — "Mostrar todos" — em vez do rótulo fixo da rodada 1.
      const geral = screen.getByRole('button', { name: 'Mostrar todos' })
      expect(geral).toBeVisible()
      // O geral é ação em massa sem estado próprio → sem aria-expanded
      // (RF20/D16/CA20; o fixo sem blocos dos casos (2)/(3) é o CA36).
      expect(geral).not.toHaveAttribute('aria-expanded')

      expect(togglesIndividuais()).toHaveLength(1)
      togglesIndividuais().forEach((t) => {
        expect(t).toHaveAttribute('aria-expanded', 'false')
      })
      // rótulo individual fixo por bloco (DT-P6/RF14)
      expect(
        screen.getByRole('button', { name: 'Mostrar ou ocultar lançamentos de Itaú Corrente' })
      ).toBeInTheDocument()
      // comparação orçada × real montada (há anos/meses abertos)
      expect(screen.getByText('📈 Receitas')).toBeInTheDocument()
    })

    // Checklist oculto: a fixture não tem itens → mensagem de vazio fora do DOM.
    expect(screen.queryByText('Nenhum item no checklist para este mês.')).not.toBeInTheDocument()

    // Nenhuma linha nem mensagem de bloco no DOM (individual oculto).
    expect(screen.queryByText('Supermercado')).not.toBeInTheDocument()
    expect(screen.queryByText(MSG_VAZIO_BLOCO)).not.toBeInTheDocument()

    // Cabeçalhos, saldo, comparação orçada × real e CTAs visíveis.
    expect(screen.getByRole('heading', { name: 'Checklist de Contas a Pagar / Receber' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Contas e Cartões' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Itaú Corrente' })).toBeInTheDocument()
    expect(screen.getByText('💰 Saldo do Mês')).toBeInTheDocument()
    expect(screen.getByText('📈 Receitas')).toBeInTheDocument()
    expect(screen.getByText('📉 Despesas')).toBeInTheDocument()
    expect(screen.getByText('Salário')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '+ Nova Conta / Cartão' })).toBeInTheDocument()

    // CA31/D18 (T16): "+ Nova Transação" vive DENTRO do painel do bloco — com
    // o bloco oculto ele não está no DOM (antes vivia no rodapé, fora do
    // ocultável, e ficava sempre presente).
    expect(screen.queryByRole('button', { name: '+ Nova Transação' })).not.toBeInTheDocument()

    // Processados com as listas ocultas (RF1/CA22): saldo do mês (0 - 200) e
    // total da conta a1 (-200) continuam calculados e exibidos.
    expect(screen.getAllByText('-R$ 200,00')).toHaveLength(2)
  })

  it('(2) CA19/RF7/DT-P3a/DT-P3b/cenário 8/edge 8 — 1ª carga em carregando: checklist inerte, cabeçalho e global do extrato montados e inertes, sem comparação, 0 individuais e mensagem de loading', async () => {
    setupMocks(mockEmptyData)
    // Promise pendente que nunca resolve → loading permanece true (padrão do
    // describe 'Loading state').
    ;(getAllOpenMonthlyPeriods as Mock).mockReturnValue(new Promise<MonthlyPeriod[]>(() => {}))

    renderTransactionsPage()

    await waitFor(() => {
      // DT-P3a/RF7/CA19: toggle do checklist visível e DISABLED.
      expect(toggleChecklist()).toBeVisible()
      expect(toggleChecklist()).toBeDisabled()

      // DT-P3b (refutação de 2026-11-23): cabeçalho e toggle global do extrato
      // montados pela condição própria da página e inertes — antes de blocos.
      expect(screen.getByRole('heading', { name: 'Contas e Cartões' })).toBeInTheDocument()
      expect(toggleGlobal()).toBeVisible()
      expect(toggleGlobal()).toBeDisabled()

      // Gate do BudgetComparisonSection inalterado: comparação NÃO montada.
      expect(screen.queryByText('📈 Receitas')).not.toBeInTheDocument()

      // Nenhum toggle individual inventado e nenhuma linha/mensagem de bloco.
      expect(togglesIndividuais()).toHaveLength(0)
      expect(screen.queryByText('Supermercado')).not.toBeInTheDocument()
      expect(screen.queryByText(MSG_VAZIO_BLOCO)).not.toBeInTheDocument()

      // Ramo de loading do grid (mensagem inalterada).
      expect(screen.getByText(MSG_LOADING)).toBeInTheDocument()
    })
  })

  it('(3) CA19/RF7/DT-P3a/DT-P3b/DT-P3d/cenário 8 — erro da 1ª carga: banner intacto, checklist e global montados e inertes, vazio suprimido, sem comparação e 0 individuais', async () => {
    // Padrão do describe 'Error handling': getAllOpenMonthlyPeriods rejeitando.
    ;(getAllOpenMonthlyPeriods as Mock).mockRejectedValue(new Error('DB error'))

    renderTransactionsPage()

    await waitFor(() => {
      // Banner de erro da página (page.tsx:91-95) com texto inalterado.
      expect(screen.getByText('DB error')).toBeInTheDocument()

      // DT-P3a/RF7/CA19: toggle do checklist visível e DISABLED.
      expect(toggleChecklist()).toBeVisible()
      expect(toggleChecklist()).toBeDisabled()

      // DT-P3b: cabeçalho e toggle global do extrato montados (grid montado
      // pela página) e inertes — 0 blocos renderizados.
      expect(screen.getByRole('heading', { name: 'Contas e Cartões' })).toBeInTheDocument()
      expect(toggleGlobal()).toBeVisible()
      expect(toggleGlobal()).toBeDisabled()

      // DT-P3d: falha de consulta não pode parecer ausência real de contas.
      expect(screen.queryByText(MSG_VAZIO_GERAL)).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: CTA_VAZIO_GERAL })).not.toBeInTheDocument()

      // Gate do BudgetComparisonSection inalterado: comparação NÃO montada.
      expect(screen.queryByText('📈 Receitas')).not.toBeInTheDocument()

      // Nenhum toggle individual inventado e nenhuma linha de lançamento.
      expect(togglesIndividuais()).toHaveLength(0)
      expect(screen.queryByText('Supermercado')).not.toBeInTheDocument()
      expect(screen.queryByText(MSG_VAZIO_BLOCO)).not.toBeInTheDocument()
    })
  })

  it('(4) RF7/CA19 — pós-carregamento normal: toggle do checklist HABILITADO (inerte só em carregando/erro) e extrato assentado', async () => {
    setupMocks(mockHasData)

    renderTransactionsPage()

    await waitFor(() => {
      // Sinal de assentamento: comparação + grid montados, sem mensagem de loading.
      expect(screen.getByText('📈 Receitas')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Contas e Cartões' })).toBeInTheDocument()
      expect(screen.queryByText(MSG_LOADING)).not.toBeInTheDocument()
      // Fora de carregando/erro o controle responde a clique.
      expect(toggleChecklist()).toBeEnabled()
      // T15 (preservação do caso T8): com blocos o rótulo do geral é derivado
      // (CA32/CA35 — "Mostrar todos" nesta primeira visita com storage limpo) e
      // sem blocos é o fixo (CA36, casos (2)/(3)); o caso cobre o estado
      // HABILITADO pós-carga, então aceita os dois rótulos possíveis.
      const geral = screen.getByRole('button', {
        name: /^(Mostrar todos|Mostrar ou ocultar lançamentos de todas as contas e cartões)$/,
      })
      expect(geral).toBeEnabled()
    })
  })
})

// ---------------------------------------------------------------------------
// T15 — RED do layout (Pluto 13/14/15, rodada 2) — CA25/RF18: os seletores
// Ano+Mês passam para a linha do título (slot `headerActions` do layout —
// DT-P9, repassado pelo PlutoLayout na T18) e deixam de existir como linha
// separada no topo do conteúdo. Fonte: tasks.json T15, plan.md
// §Layout—linha do título, spec.md RF18/CA25/D17.
//
// RED esperado (T15 AC1): hoje <YearMonthSelector> é o primeiro nó do
// conteúdo (app/pluto/transactions/page.tsx:71-78, dentro do <main>), então
// `within(header)` não os encontra → falha de asserção, sem SyntaxError.
// ---------------------------------------------------------------------------
describe('Seletores na linha do título de Lançamentos (T15 — CA25/RF18)', () => {
  /** Elemento obrigatório: falha com asserção (não TypeError) se ausente. */
  function must<T extends Element>(el: T | null): T {
    expect(el).not.toBeNull()
    return el as T
  }

  /** `a` aparece antes de `b` na ordem do documento. */
  function precedes(a: Element, b: Element): boolean {
    return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
  }

  it('Ano e Mês aparecem na MESMA linha do título "Lançamentos" e a antiga linha de seletores no topo do conteúdo deixou de existir', async () => {
    // Anos e meses disponíveis → os seletores são montados (mesma fixture do
    // caso 'shows month/year selectors').
    setupMocks(mockHasData)

    const { container } = renderTransactionsPage()

    await waitFor(() => {
      const header = must(container.querySelector('header'))

      // Os dois seletores estão DENTRO do cabeçalho, na linha do h1.
      const h1 = within(header).getByRole('heading', { name: 'Lançamentos', level: 1 })
      const ano = within(header).getByLabelText('Ano:')
      const mes = within(header).getByLabelText('Mês:')
      const subtitle = within(header).getByText('Registre e gerencie suas transações financeiras.')

      // Título → seletores → subtítulo (o subtítulo permanece abaixo).
      expect(precedes(h1, ano)).toBe(true)
      expect(precedes(ano, mes)).toBe(true)
      expect(precedes(mes, subtitle)).toBe(true)

      // Não existe mais linha separada de seletores no topo do conteúdo.
      const main = must(container.querySelector('main'))
      expect(within(main).queryByLabelText('Ano:')).toBeNull()
      expect(within(main).queryByLabelText('Mês:')).toBeNull()
    })
  })
})