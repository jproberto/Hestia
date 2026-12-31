/**
 * Contrato RED da RODADA 2 — Pluto 13/14/15 (tasks.json T12b):
 * `lib/pluto/hooks/useStatementVisibility.ts` (ainda INEXISTENTE).
 *
 * Fonte da verdade: `.agents/modules/pluto/13-14-15-melhorias-orcamento/`
 * - `tasks.json` → task T12 (description item (b) + acceptanceCriteria 1, 4, 5);
 * - `plan.md` §Contratos — Hook `useStatementVisibility` (DT-P10): fonte única
 *   do estado dos blocos do extrato; `visibleByKey` nasce todo oculto e a
 *   leitura acontece pós-mount reexecutando quando muda a **assinatura**
 *   (concatenação ordenada) das `keys`; `toggleBlock(key)` grava somente
 *   aquela chave; `massSet(value)` grava em **cada** chave de `keys` (nunca
 *   fora, nunca chave geral — D14/CA33); `hasBlocks` (`keys.length > 0`),
 *   `anyHidden` e `generalLabel` (sem blocos → rótulo **fixo**; com blocos →
 *   "Mostrar todos" com ao menos um oculto / "Ocultar todos" com todos
 *   visíveis — RF15.3/RF22/CA32/CA36); persistência exclusivamente via
 *   `visibility-prefs`; nunca lança (DT-P1);
 * - `spec.md` RF15 (independência + massa), RF17/RF22 (sem chave geral;
 *   estados do geral), CA10–CA14, CA32/CA33/CA35–CA38 e edges 16–18
 *   (edge 17: chave legada ignorada; D4/D21: padrão oculto e hidratação
 *   idêntica).
 *
 * Escrito ANTES da implementação (outside-in): falha porque
 * `@/lib/pluto/hooks/useStatementVisibility` ainda não existe — Expected:
 * FAIL com falha de coleta/import (acceptanceCriteria 1 da T12), SEM
 * SyntaxError/TS2 no output do vitest. Hefesto fará GREEN (T16) apenas com o
 * contrato do plano — sem inventar APIs.
 *
 * Técnica do "primeiro render idêntico" (D21/CA37/DT-P1): `renderHook` faz
 * flush dos efeitos de mount dentro de `act`, então `result.current` já
 * reflete o estado pós-efeito. Para exigir que o PRIMEIRO render nasceu
 * todo oculto mesmo com valores 'true' pré-gravados, o callback do hook
 * registra cada `visibleByKey` durante a renderização — `vistos[0]` é
 * obrigatoriamente o render inicial (anterior a qualquer efeito).
 *
 * Chave legada do controle geral (`pluto.visibility.statement.global`, D14/
 * edge 17): montada por composição de segmentos para não legar o literal em
 * código de teste — os guards de fonte usam regex; aqui ela vale só como
 * semente/asserção de que NUNCA é lida nem gravada.
 *
 * Padrão espelhado de `__tests__/lib/pluto/hooks/useVisibilityPreference.test.ts`.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useStatementVisibility } from "@/lib/pluto/hooks/useStatementVisibility";

const K1 = "pluto.visibility.statement.account.a1";
const K2 = "pluto.visibility.statement.account.a2";
const K3 = "pluto.visibility.statement.account.a3";
const CHECKLIST_KEY = "pluto.visibility.checklist";
// Chave legada do controle geral (D14 — edge 17: valor ignorado, sem migração).
const LEGACY_GLOBAL_KEY = ["pluto", "visibility", "statement", "global"].join(".");
const ROTULO_FIXO =
  "Mostrar ou ocultar lançamentos de todas as contas e cartões";

// Isolamento DT-P7 (T12 acceptanceCriteria 5): localStorage limpo a cada
// caso; spies de Storage.prototype restaurados após cada caso.
// (__tests__/setup.ts intocado.)
beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Retorno do hook, tipado estruturalmente (sem acoplar ao módulo ausente). */
type Estado = {
  visibleByKey: Record<string, boolean>;
  toggleBlock: (key: string) => void;
  massSet: (value: boolean) => void;
  hasBlocks: boolean;
  anyHidden: boolean;
  generalLabel: string;
};

function snapshotStorage(): Record<string, string> {
  const dados: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const chave = localStorage.key(i) as string;
    dados[chave] = localStorage.getItem(chave) as string;
  }
  return dados;
}

describe("useStatementVisibility — mapa nasce oculto e lê pós-mount (T12b caso 1 — D4/D21/CA37/DT-P1)", () => {
  it("com 'true' pré-gravado em K1/K2: o PRIMEIRO render tem todo o mapa oculto (idêntico ao SSR) e após mount os salvos são aplicados", async () => {
    localStorage.setItem(K1, "true");
    localStorage.setItem(K2, "true");
    const vistos: Array<Record<string, boolean>> = [];
    const { result } = renderHook(() => {
      const estado = useStatementVisibility([K1, K2]);
      vistos.push(estado.visibleByKey);
      return estado;
    });
    // Primeiro render síncrono idêntico entre servidor e cliente (D21/CA37).
    expect(vistos[0]).toEqual({ [K1]: false, [K2]: false });
    // Leitura em efeito de mount aplica as preferências salvas (DT-P1).
    await waitFor(() =>
      expect(result.current.visibleByKey).toEqual({ [K1]: true, [K2]: true }),
    );
    expect(result.current.hasBlocks).toBe(true);
  });
});

describe("useStatementVisibility — leitura por assinatura das keys (T12b caso 2 — DT-P10)", () => {
  it("rerender com chave nova na assinatura reexecuta a leitura e o valor da chave nova é lido", async () => {
    localStorage.setItem(K3, "true");
    const { result, rerender } = renderHook(
      ({ keys }: { keys: string[] }) => useStatementVisibility(keys),
      { initialProps: { keys: [K1] } },
    );
    // Assinatura inicial [K1]: K1 ausente → oculta; K3 ainda fora do mapa.
    await waitFor(() =>
      expect(result.current.visibleByKey).toEqual({ [K1]: false }),
    );
    // Mudou a assinatura → relê; K3 gravada como visível aparece no mapa.
    rerender({ keys: [K1, K3] });
    await waitFor(() =>
      expect(result.current.visibleByKey).toEqual({ [K1]: false, [K3]: true }),
    );
  });
});

describe("useStatementVisibility — toggleBlock grava só a própria chave (T12b caso 3 — CA12/CA33/RF15.1)", () => {
  it("alternar K2 altera exclusivamente K2 — demais chaves (inclusive a legada) byte a byte iguais", () => {
    localStorage.setItem(K1, "true");
    localStorage.setItem(K2, "true");
    localStorage.setItem(CHECKLIST_KEY, "true");
    localStorage.setItem(LEGACY_GLOBAL_KEY, "true");
    const antes = snapshotStorage();
    const { result } = renderHook(() => useStatementVisibility([K1, K2]));
    act(() => {
      result.current.toggleBlock(K2);
    });
    const depois = snapshotStorage();
    // Só a chave do próprio bloco alternou.
    expect(depois[K2]).toBe("false");
    expect(depois[K1]).toBe("true");
    expect(depois[CHECKLIST_KEY]).toBe("true");
    expect(depois[LEGACY_GLOBAL_KEY]).toBe("true");
    // Byte a byte: nenhuma outra chave criada, removida ou alterada.
    const antesSemK2 = { ...antes };
    delete antesSemK2[K2];
    const depoisSemK2 = { ...depois };
    delete depoisSemK2[K2];
    expect(depoisSemK2).toEqual(antesSemK2);
    // Estado espelha a escrita.
    expect(result.current.visibleByKey).toEqual({ [K1]: true, [K2]: false });
  });
});

describe("useStatementVisibility — massSet grava exatamente as keys (T12b caso 4 — CA10/CA33/D14)", () => {
  it("massSet(true) grava 'true' em CADA key informada (criando K3) e massSet(false) grava 'false' em todas — nenhuma chave fora da lista", () => {
    localStorage.setItem(K1, "false");
    localStorage.setItem(K2, "false");
    localStorage.setItem(LEGACY_GLOBAL_KEY, "true");
    const { result } = renderHook(() => useStatementVisibility([K1, K2, K3]));
    act(() => {
      result.current.massSet(true);
    });
    expect(localStorage.getItem(K1)).toBe("true");
    expect(localStorage.getItem(K2)).toBe("true");
    expect(localStorage.getItem(K3)).toBe("true");
    // Só as keys + a legada semeada: nenhuma chave extra criada.
    expect(localStorage.length).toBe(4);
    expect(localStorage.getItem(LEGACY_GLOBAL_KEY)).toBe("true");
    act(() => {
      result.current.massSet(false);
    });
    expect(localStorage.getItem(K1)).toBe("false");
    expect(localStorage.getItem(K2)).toBe("false");
    expect(localStorage.getItem(K3)).toBe("false");
    expect(localStorage.length).toBe(4);
    expect(localStorage.getItem(LEGACY_GLOBAL_KEY)).toBe("true");
  });

  it("nenhuma chave geral é lida nem gravada em mount, massa ou toggle (CA33/edge 17 — valor legado ignorado)", async () => {
    localStorage.setItem(LEGACY_GLOBAL_KEY, "true");
    const getItemSpy = vi.spyOn(Storage.prototype, "getItem");
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
    const { result } = renderHook(() => useStatementVisibility([K1, K2]));
    await waitFor(() =>
      expect(result.current.visibleByKey).toEqual({ [K1]: false, [K2]: false }),
    );
    act(() => {
      result.current.massSet(true);
    });
    act(() => {
      result.current.massSet(false);
    });
    act(() => {
      result.current.toggleBlock(K1);
    });
    // A chave legada do controle geral nunca é consultada nem escrita.
    expect(getItemSpy).not.toHaveBeenCalledWith(LEGACY_GLOBAL_KEY);
    expect(setItemSpy).not.toHaveBeenCalledWith(
      LEGACY_GLOBAL_KEY,
      expect.anything(),
    );
    // ...e permanece byte a byte como estava (nenhuma migração/limpeza).
    expect(localStorage.getItem(LEGACY_GLOBAL_KEY)).toBe("true");
  });
});

describe("useStatementVisibility — hasBlocks/anyHidden (T12b caso 5 — DT-P10/RF15)", () => {
  it("hasBlocks false com keys [] e true com keys; anyHidden acompanha o mapa (nasce oculto, some na massa, volta ao ocultar um)", () => {
    const semBlocos = renderHook(() => useStatementVisibility([]));
    expect(semBlocos.result.current.hasBlocks).toBe(false);
    expect(semBlocos.result.current.anyHidden).toBe(false);

    const comBlocos = renderHook(() => useStatementVisibility([K1, K2]));
    // Padrão oculto (D4): há blocos e todos ocultos.
    expect(comBlocos.result.current.hasBlocks).toBe(true);
    expect(comBlocos.result.current.anyHidden).toBe(true);
    act(() => {
      comBlocos.result.current.massSet(true);
    });
    expect(comBlocos.result.current.anyHidden).toBe(false);
    act(() => {
      comBlocos.result.current.toggleBlock(K1);
    });
    expect(comBlocos.result.current.anyHidden).toBe(true);
  });
});

describe("useStatementVisibility — generalLabel (T12b caso 6 — CA32/CA36/RF15.3/RF22)", () => {
  it("sem blocos (keys []) o rótulo é o fixo 'Mostrar ou ocultar lançamentos de todas as contas e cartões'", () => {
    const { result } = renderHook(() => useStatementVisibility([]));
    expect(result.current.hasBlocks).toBe(false);
    expect(result.current.generalLabel).toBe(ROTULO_FIXO);
  });

  it("com blocos: 'Mostrar todos' com ao menos um oculto e 'Ocultar todos' com todos visíveis (CA32)", () => {
    const { result } = renderHook(() => useStatementVisibility([K1, K2]));
    // Nasce todo oculto → oferece Mostrar todos (primeiro render).
    expect(result.current.generalLabel).toBe("Mostrar todos");
    act(() => {
      result.current.massSet(true);
    });
    expect(result.current.generalLabel).toBe("Ocultar todos");
    act(() => {
      result.current.toggleBlock(K2);
    });
    expect(result.current.generalLabel).toBe("Mostrar todos");
  });

  it("revisitante com tudo salvo visível: pós-mount com dados salvos o rótulo deriva para 'Ocultar todos' (CA37/D21)", async () => {
    localStorage.setItem(K1, "true");
    localStorage.setItem(K2, "true");
    const { result } = renderHook(() => useStatementVisibility([K1, K2]));
    // Leitura pós-mount aplica o salvo → troca aceita para "Ocultar todos"
    // (DT-P10/CA37 — a troca pós-mount é o comportamento observável correto).
    await waitFor(() =>
      expect(result.current.visibleByKey).toEqual({ [K1]: true, [K2]: true }),
    );
    expect(result.current.generalLabel).toBe("Ocultar todos");
  });
});

describe("useStatementVisibility — storage que lança (T12b caso 7 — edge 2/DT-P1)", () => {
  it("com getItem/setItem lançando, montar, alternar e aplicar massa não lançam erro e o mapa permanece oculto", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage bloqueado");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage bloqueado");
    });
    let estado: Estado | undefined;
    expect(() => {
      const { result } = renderHook(() => useStatementVisibility([K1, K2]));
      act(() => {
        result.current.toggleBlock(K1);
        result.current.massSet(true);
      });
      estado = result.current;
    }).not.toThrow();
    expect(estado).toBeDefined();
    // Sem storage legível o padrão permanece oculto (D4) e o rótulo deriva dele.
    expect(estado?.visibleByKey).toEqual({ [K1]: false, [K2]: false });
    expect(estado?.generalLabel).toBe("Mostrar todos");
  });
});
