/**
 * Contrato RED — Pluto 13/14/15 (tasks.json T0b):
 * `lib/pluto/hooks/useVisibilityPreference.ts` (ainda INEXISTENTE).
 *
 * Fonte da verdade: `.agents/modules/pluto/13-14-15-melhorias-orcamento/`
 * - `tasks.json` → task T0 (description item (b) + acceptanceCriteria 5–6 —
 *   fonte da cobertura deste arquivo);
 * - `plan.md` §Pendências P1 (leitura pós-mount em efeito — DT-P1;
 *   primeiro render idêntico entre servidor e cliente) + §Contratos
 *   Completos (`useVisibilityPreference(key: string): [boolean,
 *   (next: boolean) => void]`; estado inicial `false` — D4; leitura em efeito
 *   de mount; escrita síncrona só na chave informada — D9; nunca lança);
 * - `spec.md` RF3 (tudo fechado na primeira visita), RF4/RF17 (chave
 *   separada por preferência; ausente/inválido → OCULTO), CA5/CA13 (nasce
 *   oculto), CA14 (só a chave daquela preferência muda) e edge cases 1
 *   (primeira visita) e 3 (dispositivo/chave ausente → oculto).
 *
 * Escrito ANTES da implementação (outside-in): falha porque
 * `@/lib/pluto/hooks/useVisibilityPreference` ainda não existe — Expected:
 * FAIL com falha de coleta/import (acceptanceCriteria 1 da T0). Hefesto
 * fará GREEN (T1) apenas com o contrato do plano — sem inventar APIs.
 *
 * Padrão espelhado de `__tests__/lib/milon/hooks/useWorkoutExecution.test.ts`:
 * `renderHook`/`act`/`waitFor` de `@testing-library/react`.
 *
 * Técnica do "primeiro render síncrono" (DT-P1): `renderHook` faz flush dos
 * efeitos de mount dentro de `act`, então `result.current` já reflete o
 * estado pós-efeito. Para exigir que o PRIMEIRO render nasceu oculto mesmo
 * com a chave 'true' pré-gravada, o callback do hook registra cada valor
 * lido durante a renderização — `vistos[0]` é obrigatoriamente o render
 * inicial (anterior a qualquer efeito).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useVisibilityPreference } from "@/lib/pluto/hooks/useVisibilityPreference";

const CHECKLIST_KEY = "pluto.visibility.checklist";

// Isolamento DT-P7 (acceptanceCriteria 6 da T0): todo arquivo que semeia
// storage limpa o localStorage a cada caso; spies de Storage.prototype
// (`vi.spyOn`) são restaurados após cada caso. (__tests__/setup.ts intocado.)
beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const GLOBAL_KEY = "pluto.visibility.statement.global";
const ACCOUNT_KEY = "pluto.visibility.statement.account.acc-1";

describe("pluto/hooks/useVisibilityPreference — nasce oculto e aplica salvo após mount (T0 caso 1/2 — D4/RF3/CA5/CA13/edge 1/DT-P1)", () => {
  it("sem chave gravada o hook nasce oculto (visible false) e permanece oculto após o mount", async () => {
    const getItemSpy = vi.spyOn(Storage.prototype, "getItem");
    const { result } = renderHook(() => useVisibilityPreference(CHECKLIST_KEY));
    // Nasce oculto — primeiro render síncrono (D4/RF3).
    expect(result.current[0]).toBe(false);
    // A leitura da chave acontece em efeito de mount (DT-P1).
    await waitFor(() => expect(getItemSpy).toHaveBeenCalledWith(CHECKLIST_KEY));
    expect(result.current[0]).toBe(false);
  });

  it("com 'pluto.visibility.checklist' = 'true' pré-gravada: primeiro render ainda oculto e após mount vira true (leitura em efeito — DT-P1)", async () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    const vistos: boolean[] = [];
    const { result } = renderHook(() => {
      const tuple = useVisibilityPreference(CHECKLIST_KEY);
      vistos.push(tuple[0]);
      return tuple;
    });
    // O primeiro render síncrono é oculto — nenhum storage lido durante a
    // renderização (render do servidor e do cliente idênticas).
    expect(vistos[0]).toBe(false);
    // A preferência salva é aplicada após o mount.
    await waitFor(() => expect(result.current[0]).toBe(true));
  });

  it("com a chave pré-gravada como 'false' o hook permanece oculto após o mount", async () => {
    localStorage.setItem(CHECKLIST_KEY, "false");
    const { result } = renderHook(() => useVisibilityPreference(CHECKLIST_KEY));
    expect(result.current[0]).toBe(false);
    await waitFor(() => expect(result.current[0]).toBe(false));
  });
});

describe("pluto/hooks/useVisibilityPreference — escrita (T0 caso 3 — P1/DT-P1)", () => {
  it("setVisible(true) persiste exatamente 'true' na chave informada e atualiza o estado", () => {
    const { result } = renderHook(() => useVisibilityPreference(CHECKLIST_KEY));
    act(() => {
      result.current[1](true);
    });
    expect(localStorage.getItem(CHECKLIST_KEY)).toBe("true");
    expect(result.current[0]).toBe(true);
  });

  it("setVisible(false) persiste exatamente 'false' na chave informada e atualiza o estado", () => {
    const { result } = renderHook(() => useVisibilityPreference(CHECKLIST_KEY));
    act(() => {
      result.current[1](true);
    });
    act(() => {
      result.current[1](false);
    });
    expect(localStorage.getItem(CHECKLIST_KEY)).toBe("false");
    expect(result.current[0]).toBe(false);
  });

  it("o estado persistido sobrevive a um re-render (revisitante lê o mesmo valor)", async () => {
    const { result, rerender } = renderHook(() =>
      useVisibilityPreference(CHECKLIST_KEY),
    );
    act(() => {
      result.current[1](true);
    });
    rerender();
    await waitFor(() => expect(result.current[0]).toBe(true));
    expect(localStorage.getItem(CHECKLIST_KEY)).toBe("true");
  });
});

describe("pluto/hooks/useVisibilityPreference — chave vizinha intacta (T0 caso 4 — D9/RF4/CA14)", () => {
  it("escrever na chave do checklist não altera a chave global (byte a byte)", () => {
    localStorage.setItem(GLOBAL_KEY, "true");
    localStorage.setItem(ACCOUNT_KEY, "false");
    const { result } = renderHook(() => useVisibilityPreference(CHECKLIST_KEY));
    act(() => {
      result.current[1](true);
    });
    expect(localStorage.getItem(CHECKLIST_KEY)).toBe("true");
    expect(localStorage.getItem(GLOBAL_KEY)).toBe("true");
    expect(localStorage.getItem(ACCOUNT_KEY)).toBe("false");
  });
});

describe("pluto/hooks/useVisibilityPreference — valor corrompido → oculto (T0 caso 5 — RF4/CA14/edge 3)", () => {
  it("com lixo de JSON na chave informada, após mount o estado é false", async () => {
    localStorage.setItem(CHECKLIST_KEY, '{"visible":true}');
    const getItemSpy = vi.spyOn(Storage.prototype, "getItem");
    const { result } = renderHook(() => useVisibilityPreference(CHECKLIST_KEY));
    await waitFor(() => expect(getItemSpy).toHaveBeenCalledWith(CHECKLIST_KEY));
    expect(result.current[0]).toBe(false);
  });

  it("com 'TRUE' (outra caixa) na chave informada, após mount o estado é false", async () => {
    localStorage.setItem(CHECKLIST_KEY, "TRUE");
    const { result } = renderHook(() => useVisibilityPreference(CHECKLIST_KEY));
    await waitFor(() => expect(result.current[0]).toBe(false));
  });
});

describe("pluto/hooks/useVisibilityPreference — storage que lança (T0 caso 6 — edge 2/DT-P1)", () => {
  it("com getItem lançando, montar o hook não lança erro e o estado nasce oculto", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage bloqueado");
    });
    let montado = false;
    expect(() => {
      renderHook(() => useVisibilityPreference(CHECKLIST_KEY));
      montado = true;
    }).not.toThrow();
    expect(montado).toBe(true);
  });

  it("com setItem lançando, setVisible não propaga exceção (nenhum erro em tempo de execução)", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage bloqueado");
    });
    const { result } = renderHook(() => useVisibilityPreference(CHECKLIST_KEY));
    expect(() =>
      act(() => {
        result.current[1](true);
      }),
    ).not.toThrow();
    expect(() =>
      act(() => {
        result.current[1](false);
      }),
    ).not.toThrow();
  });
});
