/**
 * Porta ÚNICA de `localStorage` das preferências de visibilidade da Pluto
 * 13/14/15 (DT-P1/DT-P2 — plan.md §Contratos Completos).
 *
 * - Builders de chave: namespace `pluto.visibility.*`, uma chave por
 *   preferência, independente entre si e **sem dimensão de mês/ano**
 *   (RF4/RF17/edge 4). A chave individual usa o **id estável** da conta
 *   (renomear não perde a preferência — CA14/RF17); o fallback por nome em
 *   minúsculas espelha a chave interna do map de
 *   `lib/pluto/hooks/useAccountAggregation.ts:29,41` e vale **apenas** para
 *   bloco sem id utilizável (D9/DT-P2).
 * - Serialização estrita de booleano: escrita somente `"true"`/`"false"`;
 *   leitura devolve `true` **só** para o literal exato `"true"` — ausente,
 *   inválido, corrompido ou com outra caixa → `false` (OCULTO — D9/RF4/CA6,
 *   edge 2). Nenhuma serialização JSON e nenhum outro storage é permitido
 *   aqui (D9 descartou chave com objeto).
 * - Robustez: exceção do storage (modo privado/quota/bloqueado) é engolida —
 *   `read` devolve `false` e `write` não propaga (nenhum erro em tempo de
 *   execução).
 *
 * Casa única: nenhum outro código de produção cita `localStorage`
 * (consumidores passam pelo hook `lib/pluto/hooks/useVisibilityPreference`).
 */

const CHECKLIST_KEY = "pluto.visibility.checklist";
const STATEMENT_ACCOUNT_PREFIX = "pluto.visibility.statement.account.";
const STATEMENT_ACCOUNT_NAME_PREFIX = "pluto.visibility.statement.account.name.";

/** Chave da preferência de visibilidade da lista do checklist. */
export function checklistVisibilityKey(): string {
  return CHECKLIST_KEY;
}

/**
 * Chave da preferência individual (nível 2) de um bloco do extrato.
 *
 * Id utilizável (não vazio após trim) → segmento por id (identidade estável
 * da conta — PK de `financial_accounts`); caso contrário (id ausente/`""`/só
 * espaços — bloco placeholder) → fallback `name.<nome em minúsculas>`,
 * espelhando `useAccountAggregation.ts:29,41` (`toLowerCase()` puro).
 */
export function statementAccountVisibilityKey(
  accountId: string | null | undefined,
  accountName: string
): string {
  const id = accountId?.trim() ?? "";
  if (id.length > 0) {
    return `${STATEMENT_ACCOUNT_PREFIX}${id}`;
  }
  return `${STATEMENT_ACCOUNT_NAME_PREFIX}${accountName.toLowerCase()}`;
}

/**
 * Lê a preferência da chave: `true` somente para o literal exato `"true"`;
 * qualquer outro valor (ausente, `"FALSE"`, `"1"`, lixo) ou exceção do
 * storage → `false` (DT-P1/RF4/CA6/edge 2).
 */
export function readVisibilityPreference(key: string): boolean {
  try {
    return localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

/**
 * Grava a preferência na chave como `"true"`/`"false"` (única serialização
 * aceita); exceção do storage é engolida — nunca propaga (DT-P1).
 */
export function writeVisibilityPreference(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, value ? "true" : "false");
  } catch {
    // Storage indisponível — preferência é só de UI; falha silenciosa.
  }
}
