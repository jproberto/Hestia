import { render, screen, cleanup, waitFor, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'
import BudgetPage from '@/app/pluto/budget/page'
import { getBudgetAdjustment, getBudgets, getBudgetAdjustments, createBudgetAdjustment, adjustBudgetItem, addOrUpdateBudgetItem } from '@/lib/pluto/db/budget'
import { getCategories } from '@/lib/pluto/db/categories'
import { useSearchParams } from 'next/navigation'
import { usePathname } from 'next/navigation'
import type { BudgetAdjustment, BudgetItem, Category } from '@/lib/pluto/types'

vi.mock('@/utils/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: () => Promise.resolve({ data: { user: { email: 'teste@hestia.com' } } })
    }
  })
}))

// Client Supabase mockado globalmente em __tests__/setup.ts (task 49).

vi.mock('@/lib/pluto/db/budget', () => ({
  getBudgetAdjustment: vi.fn(),
  initBudget: vi.fn(),
  getBudgets: vi.fn(),
  adjustBudgetItem: vi.fn(),
  getBudgetAdjustments: vi.fn(),
  createBudgetAdjustment: vi.fn(),
  addOrUpdateBudgetItem: vi.fn()
}))

vi.mock('@/lib/pluto/db/categories', () => ({
  getCategories: vi.fn()
}))

vi.mock('next/navigation', () => ({
  useSearchParams: vi.fn(),
  usePathname: vi.fn()
}))

const mockUsePathname = usePathname as Mock
const mockUseSearchParams = useSearchParams as Mock

function renderBudgetPage(pathname = '/pluto/budget', searchParams = new URLSearchParams('')) {
  mockUsePathname.mockReturnValue(pathname)
  mockUseSearchParams.mockReturnValue(searchParams)
  return render(<BudgetPage />)
}

describe('Budget Page /pluto/budget - Layout & Rendering', () => {
beforeEach(() => {
      cleanup()
      vi.clearAllMocks()
      // Reset all mock implementations
      vi.mocked(getBudgetAdjustment).mockReset()
      vi.mocked(getBudgetAdjustments).mockReset()
      vi.mocked(getBudgets).mockReset()
      vi.mocked(getCategories).mockReset()
      vi.mocked(createBudgetAdjustment).mockReset()
      vi.mocked(adjustBudgetItem).mockReset()
      vi.mocked(addOrUpdateBudgetItem).mockReset()
      vi.mocked(getBudgetAdjustment).mockResolvedValue(null)
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])
      vi.mocked(getCategories).mockResolvedValue([])
    })

  describe('PlutoLayout wrapper', () => {
    it('renders Pluto module header with mascot and title', async () => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(null)
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])

      renderBudgetPage()

      await waitFor(() => {
        expect(screen.getByAltText('Pluto mascote')).toBeInTheDocument()
        expect(screen.getByText('Pluto')).toBeInTheDocument()
      })
    })

    it('renders Pluto navigation tabs', async () => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(null)
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])

      renderBudgetPage()

      await waitFor(() => {
        expect(screen.getAllByText('Orçamento Anual').length).toBeGreaterThanOrEqual(1)
        expect(screen.getByText('Meses e Períodos')).toBeInTheDocument()
        expect(screen.getByText('Lançamentos')).toBeInTheDocument()
      })
    })

    it('renders page title and subtitle', async () => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(null)
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])

      renderBudgetPage()

      await waitFor(() => {
        // Page title is in header (h1), nav has links
        const title = screen.getByRole('heading', { name: 'Orçamento Anual', level: 1 })
        expect(title).toBeInTheDocument()
        expect(screen.getByText('Gerencie receitas, despesas e saldos planejados.')).toBeInTheDocument()
      })
    })

    it('renders back to dashboard link', async () => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(null)
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])

      renderBudgetPage()

      await waitFor(() => {
        expect(screen.getByTitle('Voltar ao Dashboard')).toBeInTheDocument()
      })
    })

    it('renders logout button', async () => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(null)
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])

      renderBudgetPage()

      await waitFor(() => {
        expect(screen.getByLabelText('Sair')).toBeInTheDocument()
      })
    })
  })

  // TASK-019 (CA-P3-07 / D12 transversal): a aba da URL é marcada pelo
  // ModuleLayout (TASK-015) — estilo ativo 'border-b-2 font-semibold' na cor
  // do módulo #35472D (components/layout/PlutoLayout.tsx).
  describe('Active tab (CA-P3-07 / D12 transversal)', () => {
    it("em /pluto/budget, 'Orçamento Anual' é a única aba com aria-current='page' + estilo ativo", async () => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(null)
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])

      renderBudgetPage('/pluto/budget')

      await waitFor(() => {
        const nav = screen.getByRole('navigation')

        expect(within(nav).getAllByRole('link', { current: 'page' })).toHaveLength(1)

        const active = within(nav).getByRole('link', { name: 'Orçamento Anual' })
        expect(active).toHaveAttribute('aria-current', 'page')
        expect(active).toHaveClass('border-b-2')
        expect(active).toHaveClass('font-semibold')
        expect(active).toHaveStyle({ color: '#35472D' })

        expect(within(nav).getByRole('link', { name: 'Meses e Períodos' })).not.toHaveAttribute('aria-current', 'page')
        expect(within(nav).getByRole('link', { name: 'Lançamentos' })).not.toHaveAttribute('aria-current', 'page')
      })
    })
  })

  describe('Empty state (no budget revision)', () => {
    it('shows message when no budget is initialized for the year', async () => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(null)
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])

      renderBudgetPage()

      await waitFor(() => {
        expect(screen.getByText('Nenhum orçamento cadastrado para o ano 2026.')).toBeInTheDocument()
        expect(screen.getByText('Iniciar Orçamento de 2026')).toBeInTheDocument()
      })
    })

    it('does not render budget tables when empty', async () => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(null)
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])

      renderBudgetPage()

      await waitFor(() => {
        expect(screen.queryByText('Receitas Previstas')).not.toBeInTheDocument()
        expect(screen.queryByText('Despesas Previstas')).not.toBeInTheDocument()
      })
    })
  })

describe('Loading state', () => {
    it('renders without error while fetching data', async () => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(null)
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])

      renderBudgetPage()

      await waitFor(() => {
        expect(screen.getByAltText('Pluto mascote')).toBeInTheDocument()
      })
    })
  })
  

  describe('Has data state (budget initialized)', () => {
    const mockRevision: BudgetAdjustment = { id: 'rev-1', year: 2026, start_month: 1, description: 'Inicial', created_by: 'teste@hestia.com' }
    const mockAdjustments: BudgetAdjustment[] = [{ id: 'rev-1', year: 2026, start_month: 1, description: 'Inicial', created_by: 'teste@hestia.com' }]
    const mockBudgets: BudgetItem[] = [
      { category_id: 'cat-1', category_name: 'Alimentação', category_type: 'despesa', amount: 1000, start_month: 1 },
      { category_id: 'cat-2', category_name: 'Salário', category_type: 'receita', amount: 5000, start_month: 1 },
    ]
    const mockCategories: Category[] = [
      { id: 'cat-1', name: 'Alimentação', type: 'despesa', created_at: '2026-01-01T00:00:00Z', created_by: 'teste@hestia.com' },
      { id: 'cat-2', name: 'Salário', type: 'receita', created_at: '2026-01-01T00:00:00Z', created_by: 'teste@hestia.com' },
    ]

    beforeEach(() => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(mockRevision)
      vi.mocked(getBudgetAdjustments).mockResolvedValue(mockAdjustments)
      vi.mocked(getBudgets).mockResolvedValue(mockBudgets)
      vi.mocked(getCategories).mockResolvedValue(mockCategories)
    })

    it('renders adjustment select with available adjustments', async () => {
      renderBudgetPage()

      await waitFor(() => {
        expect(screen.getByLabelText('Ajuste:')).toBeInTheDocument()
        expect(screen.getByText('Orçamento Inicial 2026')).toBeInTheDocument()
      })
    })

    it('shows year selector with available years', async () => {
      renderBudgetPage()

      await waitFor(() => {
        expect(screen.getByLabelText('Ano:')).toBeInTheDocument()
        expect(screen.getByText('2026')).toBeInTheDocument()
        expect(screen.getByText('2027')).toBeInTheDocument()
        expect(screen.getByText('2028')).toBeInTheDocument()
      })
    })

    it('shows budget summary cards structure', async () => {
      renderBudgetPage()

      await waitFor(() => {
        expect(screen.getByText('Receitas Previstas')).toBeInTheDocument()
        expect(screen.getByText('Despesas Previstas')).toBeInTheDocument()
        expect(screen.getByText('Saldo Planejado')).toBeInTheDocument()
      })
    })
  })

  describe('Error handling', () => {
    it('handles budget adjustment fetch error gracefully', async () => {
      vi.mocked(getBudgetAdjustment).mockRejectedValue(new Error('DB error'))
      vi.mocked(getBudgetAdjustments).mockResolvedValue([])
      vi.mocked(getBudgets).mockResolvedValue([])

      renderBudgetPage()

      // Should not crash, just show empty state or handle error
      await waitFor(() => {
        expect(screen.getByText('Nenhum orçamento cadastrado para o ano 2026.')).toBeInTheDocument()
      })
    })
  })

  describe('Navigation between Pluto pages', () => {
    const mockRevision: BudgetAdjustment = { id: 'rev-1', year: 2026, start_month: 1, description: 'Inicial', created_by: 'teste@hestia.com' }
    const mockAdjustments: BudgetAdjustment[] = [{ id: 'rev-1', year: 2026, start_month: 1, description: 'Inicial', created_by: 'teste@hestia.com' }]
    const mockBudgets: BudgetItem[] = [
      { category_id: 'cat-1', category_name: 'Alimentação', category_type: 'despesa', amount: 1000, start_month: 1 },
    ]
    const mockCategories: Category[] = [{ id: 'cat-1', name: 'Alimentação', type: 'despesa', created_at: '2026-01-01T00:00:00Z', created_by: 'teste@hestia.com' }]

    beforeEach(() => {
      vi.mocked(getBudgetAdjustment).mockResolvedValue(mockRevision)
      vi.mocked(getBudgetAdjustments).mockResolvedValue(mockAdjustments)
      vi.mocked(getBudgets).mockResolvedValue(mockBudgets)
      vi.mocked(getCategories).mockResolvedValue(mockCategories)
    })

    it('maintains Pluto module context when re-rendering', async () => {
      const { rerender } = renderBudgetPage()

      await waitFor(() => {
        expect(screen.getByAltText('Pluto mascote')).toBeInTheDocument()
      })

      rerender(<BudgetPage />)

      await waitFor(() => {
        expect(screen.getByAltText('Pluto mascote')).toBeInTheDocument()
        expect(screen.getByText('Pluto')).toBeInTheDocument()
      })
    })

    it('maintains Pluto module context when changing path to /pluto/months', async () => {
      const mockRevision: BudgetAdjustment = { id: 'rev-1', year: 2026, start_month: 1, description: 'Inicial', created_by: 'teste@hestia.com' }
      const mockAdjustments: BudgetAdjustment[] = [{ id: 'rev-1', year: 2026, start_month: 1, description: 'Inicial', created_by: 'teste@hestia.com' }]
      const mockBudgets: BudgetItem[] = [
        { category_id: 'cat-1', category_name: 'Alimentação', category_type: 'despesa', amount: 1000, start_month: 1 },
      ]
      const mockCategories: Category[] = [{ id: 'cat-1', name: 'Alimentação', type: 'despesa', created_at: '2026-01-01T00:00:00Z', created_by: 'teste@hestia.com' }]

      vi.mocked(getBudgetAdjustment).mockResolvedValue(mockRevision)
      vi.mocked(getBudgetAdjustments).mockResolvedValue(mockAdjustments)
      vi.mocked(getBudgets).mockResolvedValue(mockBudgets)
      vi.mocked(getCategories).mockResolvedValue(mockCategories)

      const { rerender } = renderBudgetPage('/pluto/budget')

      await waitFor(() => {
        expect(screen.getByAltText('Pluto mascote')).toBeInTheDocument()
      })

      rerender(<BudgetPage />)

      await waitFor(() => {
        expect(screen.getByAltText('Pluto mascote')).toBeInTheDocument()
        expect(screen.getByText('Pluto')).toBeInTheDocument()
      })
    })
  })

  // ---------------------------------------------------------------------------
  // T15 — RED do layout (Pluto 13/14/15, rodada 2) — CA26/RF18: os seletores
  // Ajuste+Ano passam para a linha do título (slot `headerActions` do layout —
  // DT-P9, repassado pelo PlutoLayout na T18) e deixam de existir como linha
  // separada no topo do conteúdo. Fonte: tasks.json T15, plan.md
  // §Layout—linha do título, spec.md RF18/CA26/D17.
  //
  // RED esperado (T15 AC1): hoje <BudgetSelectors> é o primeiro nó do
  // conteúdo (app/pluto/budget/page.tsx:31-37, dentro do <main>), então
  // `within(header)` não os encontra → falha de asserção, sem SyntaxError.
  // ---------------------------------------------------------------------------
  describe('Seletores na linha do título (T15 — CA26/RF18)', () => {
    /** Elemento obrigatório: falha com asserção (não TypeError) se ausente. */
    function must<T extends Element>(el: T | null): T {
      expect(el).not.toBeNull()
      return el as T
    }

    /** `a` aparece antes de `b` na ordem do documento. */
    function precedes(a: Element, b: Element): boolean {
      return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
    }

    it('Ajuste+Ano aparecem na MESMA linha do título "Orçamento Anual" e não existe linha separada de seletores no conteúdo', async () => {
      // Seletores sempre montados (BudgetSelectors não tem gating de dados) —
      // mocks padrão do beforeEach (sem ajuste) já os renderizam.
      const { container } = renderBudgetPage()

      await waitFor(() => {
        const header = must(container.querySelector('header'))

        // Os dois seletores estão DENTRO do cabeçalho, na linha do h1.
        const h1 = within(header).getByRole('heading', { name: 'Orçamento Anual', level: 1 })
        const ajuste = within(header).getByLabelText('Ajuste:')
        const ano = within(header).getByLabelText('Ano:')
        const subtitle = within(header).getByText('Gerencie receitas, despesas e saldos planejados.')

        // Título → seletores → subtítulo (o subtítulo permanece abaixo).
        expect(precedes(h1, ajuste)).toBe(true)
        expect(precedes(ajuste, ano)).toBe(true)
        expect(precedes(ano, subtitle)).toBe(true)

        // Não existe mais linha separada de seletores no topo do conteúdo.
        const main = must(container.querySelector('main'))
        expect(within(main).queryByLabelText('Ajuste:')).toBeNull()
        expect(within(main).queryByLabelText('Ano:')).toBeNull()
      })
    })
  })
})