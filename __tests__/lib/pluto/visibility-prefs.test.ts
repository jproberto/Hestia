/**
 * Contrato RED da RODADA 2 — Pluto 13/14/15 (tasks.json T12a — reescrito):
 * `lib/pluto/visibility-prefs.ts` **sem** o builder do controle geral (D14).
 *
 * Fonte da verdade: `.agents/modules/pluto/13-14-15-melhorias-orcamento/`
 * - `tasks.json` → task T12 (description item (a) + acceptanceCriteria 1–3, 5);
 * - `plan.md` §Contratos (`checklistVisibilityKey()`,
 *   `statementAccountVisibilityKey(accountId, accountName)`,
 *   `readVisibilityPreference(key)`, `writeVisibilityPreference(key, value)`;
 *   ~~`statementGlobalVisibilityKey()`~~ REVOGADA em 2026-11-26 — D14) +
 *   §Código Legado/Removível (buscas `statementGlobalVisibilityKey`,
 *   `STATEMENT_GLOBAL_KEY` e `statement.global` → 0 em código vivo) +
 *   §Revogações sobre T0–T11 (linha T0: casos do builder global removidos
 *   aqui e substituídos pela guarda de fonte);
 * - `spec.md` RF2/RF4/RF17 (booleano puro por preferência; ausente/inválido →
 *   OCULTO; **não existe chave para o controle geral**), CA6/CA14/CA33 e
 *   edges 2 e 17 (valor legado ignorado — sem migração).
 *
 * Revogação registrada (plan §Revogações — T0): os casos de
 * `statementGlobalVisibilityKey`/`'pluto.visibility.statement.global'` que
 * viviam aqui passaram hoje e não cobrem a rodada 2 — FORAM REMOVIDOS; no
 * lugar entra o describe final de guarda de fonte (falha na produção atual:
 * builder em `:36` e constante em `:26`).
 *
 * Escrito ANTES do GREEN (T16): esperado FAIL nas 3 guarda de fonte, SEM
 * SyntaxError/TS2 no output do vitest (acceptanceCriteria 1 da T12). Os
 * demais casos (checklist, conta id/fallback, serialização/leitura estrita,
 * round-trip, storage que lança) são verdes e permanecem como regressão da
 * rodada 1 (RF4/D9/DT-P1).
 *
 * NOTA (Minos): teste puro — não altera produção. `localStorage.setItem`
 * direto aqui é INSPEÇÃO/SEMEADURA de teste; a proibição de `localStorage`
 * semântico vale para o código de produção (casa única =
 * `lib/pluto/visibility-prefs.ts`).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  checklistVisibilityKey,
  statementAccountVisibilityKey,
  readVisibilityPreference,
  writeVisibilityPreference,
} from "@/lib/pluto/visibility-prefs";

// Isolamento DT-P7 (T12 acceptanceCriteria 5): todo arquivo que semeia
// storage limpa o localStorage a cada caso; spies de Storage.prototype
// (`vi.spyOn`) são restaurados após cada caso. (__tests__/setup.ts intocado.)
beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const CHECKLIST_KEY = "pluto.visibility.checklist";

function lerFontePrefs(): string {
  return fs.readFileSync(
    path.resolve(__dirname, "../../../lib/pluto/visibility-prefs.ts"),
    "utf8",
  );
}

describe("pluto/visibility-prefs — builders de chave (T12a — P2/RF4/RF17/CA14)", () => {
  it("checklistVisibilityKey devolve o literal exato 'pluto.visibility.checklist'", () => {
    expect(checklistVisibilityKey()).toBe("pluto.visibility.checklist");
  });

  it("statementAccountVisibilityKey com id não vazio usa o segmento por id ('pluto.visibility.statement.account.acc-1')", () => {
    expect(statementAccountVisibilityKey("acc-1", "Itaú")).toBe(
      "pluto.visibility.statement.account.acc-1",
    );
  });

  it("id vazio ('') cai no fallback por nome em minúsculas (ex.: '' + 'Sem Conta' → 'pluto.visibility.statement.account.name.sem conta')", () => {
    expect(statementAccountVisibilityKey("", "Sem Conta")).toBe(
      "pluto.visibility.statement.account.name.sem conta",
    );
  });

  it("id null cai no fallback por nome em minúsculas", () => {
    expect(statementAccountVisibilityKey(null, "Sem Conta")).toBe(
      "pluto.visibility.statement.account.name.sem conta",
    );
  });

  it("id undefined cai no fallback por nome em minúsculas", () => {
    expect(statementAccountVisibilityKey(undefined, "Sem Conta")).toBe(
      "pluto.visibility.statement.account.name.sem conta",
    );
  });

  it("id só com espaços ('  ') cai no fallback por nome em minúsculas", () => {
    expect(statementAccountVisibilityKey("  ", "Sem Conta")).toBe(
      "pluto.visibility.statement.account.name.sem conta",
    );
  });

  it("o fallback espelha a chave interna do map de useAccountAggregation (nome em minúsculas, caixa normalizada)", () => {
    // Espelha lib/pluto/hooks/useAccountAggregation.ts:29,41 —
    // `acc.name.toLowerCase()` / `accName.toLowerCase()`.
    expect(statementAccountVisibilityKey("", "Cartão Sem Duelo")).toBe(
      statementAccountVisibilityKey(null, "cartão sem duelo"),
    );
    expect(statementAccountVisibilityKey("", "Cartão Sem Duelo")).toBe(
      "pluto.visibility.statement.account.name.cartão sem duelo",
    );
  });

  it("a chave do checklist e a de conta são distintas entre si (D9/RF4/RF17 — sem chave geral, D14)", () => {
    const chaves = [
      checklistVisibilityKey(),
      statementAccountVisibilityKey("acc-1", "Itaú"),
    ];
    expect(new Set(chaves).size).toBe(2);
  });

  it("duas contas distintas geram chaves distintas — por id (RF17)", () => {
    expect(statementAccountVisibilityKey("acc-1", "Itaú")).not.toBe(
      statementAccountVisibilityKey("acc-2", "Nubank"),
    );
  });

  it("duas contas distintas sem id geram chaves distintas — por nome (unicidade do bloco)", () => {
    expect(statementAccountVisibilityKey("", "Sem Conta")).not.toBe(
      statementAccountVisibilityKey(null, "Outro Bloco"),
    );
  });
});

describe("pluto/visibility-prefs — serialização estrita de escrita (T12a — P1/DT-P1/RF2)", () => {
  it("writeVisibilityPreference(key, true) grava exatamente 'true'", () => {
    writeVisibilityPreference(CHECKLIST_KEY, true);
    expect(localStorage.getItem(CHECKLIST_KEY)).toBe("true");
  });

  it("writeVisibilityPreference(key, false) grava exatamente 'false'", () => {
    writeVisibilityPreference(CHECKLIST_KEY, false);
    expect(localStorage.getItem(CHECKLIST_KEY)).toBe("false");
  });

  it("round-trip verdadeiro: write(true) → read devolve true", () => {
    writeVisibilityPreference(CHECKLIST_KEY, true);
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(true);
  });

  it("round-trip falso: write(false) → read devolve false", () => {
    writeVisibilityPreference(CHECKLIST_KEY, false);
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(false);
  });
});

describe("pluto/visibility-prefs — leitura estrita (T12a — P1/RF4/CA6/edge 2)", () => {
  it("literal exato 'true' → true", () => {
    localStorage.setItem(CHECKLIST_KEY, "true");
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(true);
  });

  it("'false' → false", () => {
    localStorage.setItem(CHECKLIST_KEY, "false");
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(false);
  });

  it("chave ausente (getItem → null) → false", () => {
    expect(localStorage.getItem(CHECKLIST_KEY)).toBeNull();
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(false);
  });

  it("'TRUE' (outra caixa) → false", () => {
    localStorage.setItem(CHECKLIST_KEY, "TRUE");
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(false);
  });

  it("'1' → false", () => {
    localStorage.setItem(CHECKLIST_KEY, "1");
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(false);
  });

  it("'' (string vazia) → false", () => {
    localStorage.setItem(CHECKLIST_KEY, "");
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(false);
  });

  it("'yes' → false", () => {
    localStorage.setItem(CHECKLIST_KEY, "yes");
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(false);
  });

  it("valor de objeto JSON gravado na chave → false (D9 descartou objeto)", () => {
    localStorage.setItem(CHECKLIST_KEY, '{"visible":true}');
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(false);
  });

  it("lixo de JSON na chave → false (corrompido → OCULTO, sem exceção)", () => {
    localStorage.setItem(CHECKLIST_KEY, '{"broken');
    expect(readVisibilityPreference(CHECKLIST_KEY)).toBe(false);
  });
});

describe("pluto/visibility-prefs — robustez do storage (T12a — edge 2/DT-P1)", () => {
  it("com Storage.prototype.getItem lançando, readVisibilityPreference devolve false (nenhum erro em tempo de execução)", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage bloqueado");
    });
    let resultado: boolean | undefined;
    expect(() => {
      resultado = readVisibilityPreference(CHECKLIST_KEY);
    }).not.toThrow();
    expect(resultado).toBe(false);
  });

  it("com Storage.prototype.setItem lançando, writeVisibilityPreference não propaga exceção", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage bloqueado");
    });
    expect(() => writeVisibilityPreference(CHECKLIST_KEY, true)).not.toThrow();
    expect(() => writeVisibilityPreference(CHECKLIST_KEY, false)).not.toThrow();
  });
});

/**
 * Guarda de fonte (T12 acceptanceCriteria 2/3 — D14/CA33): o builder e a
 * constante do controle geral foram revogados; a leitura do arquivo não pode
 * citar mais nenhum deles. Falha na produção atual (rodada 1: builder na
 * linha 36 e `STATEMENT_GLOBAL_KEY = "pluto.visibility.statement.global"` na
 * linha 26) — Expected: RED até a T16 apagar as duas linhas.
 */
describe("pluto/visibility-prefs — guarda de fonte: sem o controle geral (T12a — D14/CA33/edge 17)", () => {
  it("a fonte não contém 'statementGlobalVisibilityKey' (builder revogado)", () => {
    expect(lerFontePrefs()).not.toMatch(/statementGlobalVisibilityKey/);
  });

  it("a fonte não contém 'STATEMENT_GLOBAL_KEY' (constante revogada)", () => {
    expect(lerFontePrefs()).not.toMatch(/STATEMENT_GLOBAL_KEY/);
  });

  it("a fonte não contém o literal da chave geral 'statement.global' (nenhuma citação da chave legada)", () => {
    expect(lerFontePrefs()).not.toMatch(/statement\.global/);
  });
});
