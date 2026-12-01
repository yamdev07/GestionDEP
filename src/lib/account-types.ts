/** Métadonnées des types de compte (libellé + icône lucide). */
export const ACCOUNT_TYPES = [
  { value: "CASH", label: "Espèces", icon: "banknote" },
  { value: "MOBILE_MONEY", label: "Mobile Money", icon: "smartphone" },
  { value: "BANK", label: "Banque", icon: "landmark" },
  { value: "SAVINGS", label: "Épargne", icon: "piggy-bank" },
  { value: "OTHER", label: "Autre", icon: "wallet" },
] as const;

/** Nom par défaut du compte d'épargne créé automatiquement. */
export const SAVINGS_ACCOUNT_NAME = "Épargne";

/**
 * Types que l'utilisateur peut choisir en créant un compte « classique ».
 * L'épargne est gérée automatiquement (un seul compte), donc exclue d'ici.
 */
export const CREATABLE_ACCOUNT_TYPES = ACCOUNT_TYPES.filter(
  (t) => t.value !== "SAVINGS",
);

export type AccountType = (typeof ACCOUNT_TYPES)[number]["value"];

export function accountTypeLabel(type: string): string {
  return ACCOUNT_TYPES.find((t) => t.value === type)?.label ?? "Autre";
}

export function accountTypeIcon(type: string): string {
  return ACCOUNT_TYPES.find((t) => t.value === type)?.icon ?? "wallet";
}
