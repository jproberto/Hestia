"use client";

import { useCallback, useEffect, useState } from "react";
import {
  readVisibilityPreference,
  writeVisibilityPreference,
} from "@/lib/pluto/visibility-prefs";

/**
 * Preferência de visibilidade por chave (Pluto 13/14/15 — plan.md
 * §Contratos Completos): `[visibilidade, escrita]`.
 *
 * - Estado inicial `false` — nasce **oculto** (D4/RF3): o primeiro render
 *   (servidor e cliente idênticos) não toca em storage; a leitura da chave
 *   acontece em efeito de **mount** (DT-P1 — sem divergência de hidratação).
 * - A escrita é síncrona e grava **apenas** na chave informada (não toca em
 *   chaves vizinhas — D9/RF4/CA14) e atualiza o estado.
 * - Nunca lança: a porta única (`lib/pluto/visibility-prefs.ts`) engole
 *   exceção do storage; corrompido/inválido → oculto (RF4/edge 2-3).
 *
 * Consumidores: `ChecklistCard` (chave do checklist) e `AccountCardGrid`
 * (chave global + chave individual por bloco).
 */
export function useVisibilityPreference(
  key: string
): [boolean, (next: boolean) => void] {
  const [visible, setVisible] = useState(false);

  // Leitura pós-mount — primeiro render permanece oculto (DT-P1).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intencional (DT-P1/hidratação): a leitura da chave acontece só no mount, para o primeiro render nascer `false` e ser idêntico servidor/cliente; os 37 testes de preferência dependem desse timing pós-mount.
    setVisible(readVisibilityPreference(key));
  }, [key]);

  const write = useCallback(
    (next: boolean) => {
      writeVisibilityPreference(key, next);
      setVisible(next);
    },
    [key]
  );

  return [visible, write];
}
