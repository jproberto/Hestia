"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  readVisibilityPreference,
  writeVisibilityPreference,
} from "@/lib/pluto/visibility-prefs";

/** Rótulo fixo do controle geral quando não há blocos renderizados (CA36/RF22). */
const FIXED_GENERAL_LABEL =
  "Mostrar ou ocultar lançamentos de todas as contas e cartões";

/**
 * Retorno de {@link useStatementVisibility} (plan.md §Contratos — DT-P10).
 */
export interface StatementVisibilityState {
  /** Mapa `chave → visibilidade`; nasce todo oculto (D4/RF3). */
  visibleByKey: Record<string, boolean>;
  /** Alterna e persiste somente a chave informada (CA12/CA33/RF15.1). */
  toggleBlock: (key: string) => void;
  /** Persiste o valor em **exatamente** as `keys` informadas (CA10/CA33). */
  massSet: (value: boolean) => void;
  /** Há blocos renderizados (`keys.length > 0`). */
  hasBlocks: boolean;
  /** Ao menos um bloco oculto (derivado do mapa — RF15/CA32). */
  anyHidden: boolean;
  /**
   * Rótulo do controle geral: fixo sem blocos (CA36) e derivado com blocos —
   * "Mostrar todos" com ao menos um oculto / "Ocultar todos" com todos
   * visíveis (RF15.3/CA32/RF22).
   */
  generalLabel: string;
}

/**
 * Fonte única do estado de visibilidade dos blocos do extrato (Pluto 13/14/15
 * — plan.md §Contratos, DT-P10):
 *
 * - `visibleByKey` nasce **todo oculto** no primeiro render (idêntico entre
 *   servidor e cliente — D21/CA37/DT-P1) e a leitura das chaves salvas
 *   acontece em efeito pós-mount;
 * - o efeito reexecuta quando muda a **assinatura** (concatenação ordenada)
 *   das `keys` — a identidade do array muda a cada render e não pode
 *   re-disparar a leitura;
 * - `toggleBlock` grava somente aquela chave; `massSet` grava em cada chave
 *   de `keys` e **nunca** em chave fora da lista (não existe chave geral —
 *   D14/CA33);
 * - persistência exclusivamente via `lib/pluto/visibility-prefs` (casa única
 *   do storage) e **nunca lança** (DT-P1 — exceção do storage é engolida lá).
 */
export function useStatementVisibility(
  keys: string[]
): StatementVisibilityState {
  // Mapa nasce todo oculto, já com todas as keys (primeiro render = SSR).
  const [visibleByKey, setVisibleByKey] = useState<Record<string, boolean>>(
    () => Object.fromEntries(keys.map((key) => [key, false]))
  );

  // Keys vigentes para os handlers (atualizadas no efeito de leitura).
  const keysRef = useRef(keys);
  const signature = JSON.stringify(keys);

  // Leitura pós-mount e a cada mudança de assinatura das keys (DT-P1/DT-P10).
  useEffect(() => {
    keysRef.current = keys;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intencional (DT-P1/DT-P10): o mapa nasce todo oculto no primeiro render (idêntico servidor/cliente) e só aqui os valores salvos são aplicados.
    setVisibleByKey(readAll(keys));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reexecuta apenas quando muda a ASSINATURA (JSON ordenado) das keys; a identidade do array muda a cada render e não pode re-disparar a leitura.
  }, [signature]);

  const toggleBlock = useCallback((key: string) => {
    writeVisibilityPreference(key, !readVisibilityPreference(key));
    const saved = readVisibilityPreference(key);
    setVisibleByKey((prev) => ({ ...prev, [key]: saved }));
  }, []);

  const massSet = useCallback((value: boolean) => {
    const atuais = keysRef.current;
    for (const key of atuais) {
      writeVisibilityPreference(key, value);
    }
    setVisibleByKey(readAll(atuais));
  }, []);

  const hasBlocks = keys.length > 0;
  const anyHidden = hasBlocks && keys.some((key) => visibleByKey[key] !== true);
  const generalLabel = !hasBlocks
    ? FIXED_GENERAL_LABEL
    : anyHidden
      ? "Mostrar todos"
      : "Ocultar todos";

  return {
    visibleByKey,
    toggleBlock,
    massSet,
    hasBlocks,
    anyHidden,
    generalLabel,
  };
}

/** Re-lê todas as `keys` e devolve um mapa novo (sem entradas obsoletas). */
function readAll(keys: string[]): Record<string, boolean> {
  return Object.fromEntries(keys.map((key) => [key, readVisibilityPreference(key)]));
}
