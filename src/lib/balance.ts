/**
 * Logique centrale de solde / signe des opérations.
 *
 * Une opération affecte le solde d'un compte selon son type :
 *  - INCOME, TRANSFER_IN   → crédit (+)
 *  - EXPENSE, TRANSFER_OUT → débit  (−)
 *
 * Les virements (TRANSFER_IN/OUT) déplacent de l'argent entre comptes :
 * ils comptent dans le solde des comptes mais JAMAIS comme revenu/dépense.
 */

export type TxType = "INCOME" | "EXPENSE" | "TRANSFER_IN" | "TRANSFER_OUT";

/** +1 si l'opération augmente le solde du compte, −1 si elle le diminue. */
export function balanceSign(type: string): 1 | -1 {
  return type === "INCOME" || type === "TRANSFER_IN" ? 1 : -1;
}

/** Montant signé appliqué au solde d'un compte. */
export function signedAmount(type: string, amountCents: number): number {
  return balanceSign(type) * amountCents;
}

/** Vrai pour les deux jambes d'un virement (à exclure des stats revenus/dépenses). */
export function isTransferType(type: string): boolean {
  return type === "TRANSFER_IN" || type === "TRANSFER_OUT";
}

/** Type de compte réservé à l'épargne (hors « argent disponible »). */
export const SAVINGS_ACCOUNT_TYPE = "SAVINGS";

/** Vrai si le compte est un compte d'épargne. */
export function isSavingsAccount(type: string): boolean {
  return type === SAVINGS_ACCOUNT_TYPE;
}
