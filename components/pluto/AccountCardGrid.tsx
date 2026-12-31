"use client";

import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { formatCurrency, formatDateBR, MONTH_NAMES } from "@/lib/pluto/types";
import type {
  Account,
  AccountCardData,
  TransactionWithDetails,
} from "@/lib/pluto/types";
import { useStatementVisibility } from "@/lib/pluto/hooks/useStatementVisibility";
import { statementAccountVisibilityKey } from "@/lib/pluto/visibility-prefs";

export interface AccountCardGridProps {
  cards: AccountCardData[];
  loading: boolean;
  selectedMonth: number;
  onOpenAccModal: () => void;
  onOpenTxModal: (account: Account) => void;
  onOpenEditModal: (tx: TransactionWithDetails) => void;
  onOpenDeleteModal: (tx: TransactionWithDetails) => void;
  /**
   * Inércia (DT-P3a): com `true` os toggles existem visíveis e `disabled`.
   * Como a página define `controlsInert = loading || erro`, dentro do grid
   * `controlsInert` verdadeiro com `loading` falso é estado de erro — o ramo
   * vazio fica suprimido (DT-P3d).
   */
  controlsInert?: boolean;
}

/**
 * Grid de contas e cartões com extratos e ações por lançamento.
 *
 * Dois níveis de visibilidade do extrato (Pluto 15 — DT-P10/DT-P11): o
 * controle geral é uma **ação em massa** sobre as chaves dos blocos
 * renderizados (sem chave própria — D14) e cada bloco tem sua própria
 * preferência, recebida por props (`visible`/`onToggle`). A visibilidade
 * efetiva de um bloco é **somente** a preferência dele; a leitura e a
 * escrita passam pela fonte única `useStatementVisibility` (casa única do
 * storage: `lib/pluto/visibility-prefs`).
 */
export default function AccountCardGrid({
  cards,
  loading,
  selectedMonth,
  onOpenAccModal,
  onOpenTxModal,
  onOpenEditModal,
  onOpenDeleteModal,
  controlsInert = false,
}: AccountCardGridProps) {
  // Sem blocos renderizados (loading/vazio) a assinatura é vazia → rótulo
  // fixo do geral e nenhuma chave gravada (CA36/RF22).
  const keys = loading
    ? []
    : cards.map((card) =>
        statementAccountVisibilityKey(card.account.id, card.account.name)
      );

  const { visibleByKey, toggleBlock, massSet, hasBlocks, anyHidden, generalLabel } =
    useStatementVisibility(keys);

  // DT-P3d: dentro do grid, erro da 1ª carga = controlsInert sem loading.
  const emErro = controlsInert && !loading;

  return (
    <div className="flex flex-col gap-4 pt-4 border-t">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-display text-[#35472D] tracking-wider">Contas e Cartões</h2>
        <div className="flex items-center gap-2">
          {/* Ação em massa SEM estado próprio (D19/D20): rótulo derivado com
              blocos, fixo e inerte sem blocos — sem aria-expanded (RF20/CA32). */}
          <Button
            onClick={() => massSet(anyHidden)}
            variant="outline"
            size="sm"
            disabled={loading || controlsInert || !hasBlocks}
            className="flex items-center gap-1.5"
          >
            {generalLabel}
          </Button>
          <Button onClick={onOpenAccModal} variant="outline" size="sm">
            + Nova Conta / Cartão
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm font-display text-[#35472D] tracking-wider">
          Carregando contas e lançamentos...
        </div>
      ) : cards.length > 0 ? (
        <div className="grid grid-cols-1 gap-6">
          {cards.map((card) => {
            const key = statementAccountVisibilityKey(
              card.account.id,
              card.account.name
            );
            return (
              <StatementBlock
                key={card.account.id || card.account.name}
                card={card}
                selectedMonth={selectedMonth}
                visible={visibleByKey[key] === true}
                onToggle={() => toggleBlock(key)}
                inert={controlsInert}
                onOpenTxModal={onOpenTxModal}
                onOpenEditModal={onOpenEditModal}
                onOpenDeleteModal={onOpenDeleteModal}
              />
            );
          })}
        </div>
      ) : emErro ? (
        // DT-P3d: falha de consulta não é ausência real de contas — nenhum
        // corpo no vazio; só o cabeçalho + controle geral (já montados) ficam.
        null
      ) : (
        <div className="rounded-lg border bg-card p-8 text-center text-sm font-display text-[#35472D] tracking-wider shadow-sm flex flex-col items-center gap-2">
          <p>Nenhuma conta ou cartão cadastrado ainda.</p>
          <Button onClick={onOpenAccModal} size="sm" className="font-display tracking-wider">
            + Cadastrar Primeira Conta ou Cartão
          </Button>
        </div>
      )}
    </div>
  );
}

interface StatementBlockProps {
  card: AccountCardData;
  selectedMonth: number;
  /** Preferência do próprio bloco (única fonte da visibilidade efetiva). */
  visible: boolean;
  /** Alterna somente a chave deste bloco (CA12/CA14). */
  onToggle: () => void;
  inert: boolean;
  onOpenTxModal: (account: Account) => void;
  onOpenEditModal: (tx: TransactionWithDetails) => void;
  onOpenDeleteModal: (tx: TransactionWithDetails) => void;
}

/**
 * Bloco de uma conta/cartão (DT-P4/DT-P11 — subcomponente do mesmo arquivo):
 * cabeçalho (nome, badge, toggle em ícone e TOTAL) sempre visível; a área
 * rolável e o "+ Nova Transação" montam **somente** com o bloco visível.
 */
function StatementBlock({
  card,
  selectedMonth,
  visible,
  onToggle,
  inert,
  onOpenTxModal,
  onOpenEditModal,
  onOpenDeleteModal,
}: StatementBlockProps) {
  const { account, txs } = card;

  const accountTotal = txs.reduce((acc, t) => {
    if (t.type === "receita" || t.is_refund) return acc + Number(t.amount);
    return acc - Number(t.amount);
  }, 0);

  const isCard = account.type === "cartao";
  const toggleName = `Mostrar ou ocultar lançamentos de ${account.name}`;

  return (
    <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden flex flex-col">
      {/* Cabeçalho da Conta (sem botão de transação) — sempre visível (RF1/CA22) */}
      <div className="bg-muted/40 p-3 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base">{isCard ? "💳" : "🏦"}</span>
          <h3 className="font-display text-[#35472D] text-sm tracking-wider">{account.name}</h3>
          <span className={`rounded px-1.5 py-0.5 text-[10px] font-display uppercase tracking-wider ${
            isCard
              ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300"
              : "bg-[#35472D]/10 text-[#35472D]"
          }`}
          >
            {isCard ? "Cartão" : "Conta"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* Toggle individual em ícone (CA28/RF20): aria-label + title fixos,
              aria-expanded da PRÓPRIA preferência, sem texto e sem contador. */}
          <Button
            onClick={onToggle}
            size="sm"
            variant="outline"
            aria-label={toggleName}
            title={toggleName}
            aria-expanded={visible}
            disabled={inert}
            className="flex items-center gap-1.5"
          >
            {visible ? (
              <Eye aria-hidden="true" />
            ) : (
              <EyeOff aria-hidden="true" />
            )}
          </Button>
          <div className="text-xs font-bold">
            <span
              className={
                accountTotal >= 0
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-rose-700 dark:text-rose-300"
              }
            >
              {formatCurrency(accountTotal)}
            </span>
          </div>
        </div>
      </div>

      {/* Painel do bloco — montado só quando o bloco está visível (D12/CA15):
          área rolável (teto único max-h-80) + "+ Nova Transação" abaixo dela. */}
      {visible && (
        <>
          <div className="overflow-x-auto flex-1 max-h-80 overflow-y-auto">
            {txs.length === 0 ? (
              <div className="p-6 text-center text-xs font-display text-[#35472D] tracking-wider">
                Nenhum lançamento nesta conta no mês de {MONTH_NAMES[selectedMonth - 1]}.
              </div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b bg-muted/20 text-[#35472D] text-xs font-display tracking-wider">
                    <th className="p-2.5">Data</th>
                    <th className="p-2.5">Descrição</th>
                    <th className="p-2.5">Categoria</th>
                    <th className="p-2.5 text-right">Valor</th>
                    <th className="p-2.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map((tx) => (
                    <tr key={tx.id} className="border-b hover:bg-muted/20 transition-colors">
                      <td className="p-2.5 font-medium text-xs whitespace-nowrap">
                        {formatDateBR(tx.date)}
                      </td>
                      <td className="p-2.5 text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium">{tx.description}</span>
                          {tx.is_refund && (
                            <span className="rounded bg-sky-100 text-sky-800 text-[10px] font-semibold px-1.5 py-0.5 dark:bg-sky-950 dark:text-sky-300">
                              Reembolso
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-2.5 text-xs text-muted-foreground">
                        {tx.category_name}
                      </td>
                      <td
                        className={`p-2.5 text-xs text-right font-semibold whitespace-nowrap ${
                          tx.type === "receita" || tx.is_refund
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {tx.type === "receita" || tx.is_refund ? "+" : "-"} {formatCurrency(Number(tx.amount))}
                      </td>
                      <td className="p-2.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenEditModal(tx)}
                            aria-label={`Editar lançamento ${tx.description}`}
                            title="Editar lançamento"
                            className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenDeleteModal(tx)}
                            aria-label={`Excluir lançamento ${tx.description}`}
                            title="Excluir lançamento"
                            className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* + Nova Transação DENTRO do painel, abaixo da área rolável
              (CA31/RF21/D18) — some quando o bloco é ocultado. */}
          <div className="p-2.5 bg-muted/20 border-t flex justify-end">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onOpenTxModal(account)}
              className="h-8 text-xs font-display w-full sm:w-auto tracking-wider"
            >
              + Nova Transação
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
