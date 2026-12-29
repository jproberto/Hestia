"use client";

import { ChecklistItem, ChecklistItemInput, BudgetItem, Category } from "@/lib/pluto/types";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import ChecklistItemRow from "./ChecklistItemRow";
import ChecklistOverflowAlerts from "./ChecklistOverflowAlerts";
import ChecklistCardModals from "./ChecklistCardModals";
import { useChecklistItems } from "@/lib/pluto/hooks/useChecklistItems";
import { useChecklistCardModals } from "@/lib/pluto/hooks/useChecklistCardModals";
import { useVisibilityPreference } from "@/lib/pluto/hooks/useVisibilityPreference";
import { checklistVisibilityKey } from "@/lib/pluto/visibility-prefs";
import { getItemUrgency } from "@/lib/shared";

interface ChecklistCardProps {
  items: ChecklistItem[];
  categories: Category[];
  budgetItems: BudgetItem[];
  isMonthOpen: boolean;
  selectedYear: number;
  selectedMonth: number;
  userEmail: string;
  onToggleItem: (id: string, isCompleted: boolean, item: ChecklistItem) => void;
  onAddItem: (input: ChecklistItemInput, isGlobal: boolean) => Promise<void>;
  onEditItem: (id: string, input: Partial<ChecklistItemInput>, updateGlobal: boolean, parentId?: string | null) => Promise<void>;
  onDeleteItem: (id: string, deleteGlobal: boolean, parentId?: string | null) => Promise<void>;
  onTriggerTransactionModal: (prefillData: {
    description: string;
    amount?: number | null;
    type: "receita" | "despesa";
    category_id: string;
    date: string;
  }) => void;
  /** Inércia (DT-P3a): toggle visível e sem resposta a clique quando true. */
  controlsInert?: boolean;
}

export default function ChecklistCard({
  items,
  categories,
  budgetItems,
  isMonthOpen,
  selectedYear,
  selectedMonth,
  userEmail,
  onToggleItem,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onTriggerTransactionModal,
  controlsInert = false,
}: ChecklistCardProps) {
  const {
    sortedItems,
    overflowCategories,
    renderUrgencyBadge,
    getRowBg,
  } = useChecklistItems(items, budgetItems);

  // Preferência de visibilidade da lista (D4/RF3): nasce oculta, lê em
  // mount e grava só na chave do checklist — a casa única do storage é a
  // porta `visibility-prefs` consumida pelo hook.
  const [listVisible, setListVisible] = useVisibilityPreference(
    checklistVisibilityKey()
  );

  const modals = useChecklistCardModals({ onAddItem, onEditItem, onDeleteItem });

  const handleCheckboxToggle = (item: ChecklistItem) => {
    if (!isMonthOpen) return;
    const newCompleted = !item.is_completed;
    onToggleItem(item.id, newCompleted, item);

    if (newCompleted) {
      const formattedDay = String(item.day).padStart(2, "0");
      const formattedMonth = String(selectedMonth).padStart(2, "0");
      const dateStr = `${selectedYear}-${formattedMonth}-${formattedDay}`;

      onTriggerTransactionModal({
        description: item.description,
        type: item.type,
        category_id: item.category_id,
        amount: item.amount,
        date: dateStr,
      });
    }
  };

  return (
    <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-lg font-display tracking-wider flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-primary" />
            Checklist de Contas a Pagar / Receber
          </h2>
          <p className="text-sm text-muted-foreground">
            Lembretes de vencimento do mês e atalho para lançamento
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Toggle sempre montado (D10/CA9/RF7) — ícone só, rótulo fixo em
              aria-label E title (CA28), sem contador (RF8/D11f); foco permanece
              no botão, só a área rolável desmonta (RF6). */}
          <Button
            onClick={() => setListVisible(!listVisible)}
            size="sm"
            variant="outline"
            aria-expanded={listVisible}
            aria-label="Mostrar ou ocultar lista do checklist"
            title="Mostrar ou ocultar lista do checklist"
            disabled={controlsInert}
            className="flex items-center gap-1.5"
          >
            {listVisible ? (
              <Eye aria-hidden="true" className="w-4 h-4" />
            ) : (
              <EyeOff aria-hidden="true" className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {listVisible && (
        <>
          <div className="max-h-80 overflow-y-auto">
            {/* D13/CA29/edge 9: alertas ACIMA da lista, dentro do rolável. */}
            <ChecklistOverflowAlerts overflowCategories={overflowCategories} />

            {sortedItems.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground border border-dashed rounded-lg">
                Nenhum item no checklist para este mês.
              </div>
            ) : (
              <div className="divide-y border-t border-b">
                {sortedItems.map((item) => {
                  const urgency = getItemUrgency(item, selectedYear, selectedMonth);
                  const rowBg = getRowBg(urgency);

                  return (
                    <ChecklistItemRow
                      key={item.id}
                      item={item}
                      urgency={urgency}
                      onToggle={handleCheckboxToggle}
                      onEdit={modals.handleOpenEditModal}
                      onDelete={modals.handleOpenDeleteModal}
                      isMonthOpen={isMonthOpen}
                      rowBg={rowBg}
                      renderUrgencyBadge={renderUrgencyBadge}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* D18/RF21/CA30: 'Adicionar Item' DENTRO do painel, abaixo da
              área rolável — fora do cabeçalho (CA27). */}
          {isMonthOpen && (
            <div className="flex justify-end mt-4">
              <Button onClick={modals.handleOpenAddModal} size="sm" className="flex items-center gap-1.5">
                <span className="w-4 h-4">+</span>
                Adicionar Item
              </Button>
            </div>
          )}
        </>
      )}

      <ChecklistCardModals
        isAddModalOpen={modals.isAddModalOpen}
        editingItem={modals.editingItem}
        deletingItem={modals.deletingItem}
        saving={modals.saving}
        errorMsg={modals.errorMsg}
        categories={categories}
        userEmail={userEmail}
        onCloseAdd={() => modals.setIsAddModalOpen(false)}
        onSaveAdd={modals.handleSaveAdd}
        onCloseEdit={() => modals.setEditingItem(null)}
        onSaveEdit={modals.handleSaveEdit}
        onCloseDelete={() => modals.setDeletingItem(null)}
        onConfirmDelete={modals.handleConfirmDelete}
      />
    </div>
  );
}
