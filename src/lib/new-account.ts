import type { Prisma } from "@prisma/client";

/** Catégories créées automatiquement pour chaque nouveau compte. */
export const DEFAULT_CATEGORIES = [
  { name: "Alimentation", color: "#22c55e", icon: "utensils" },
  { name: "Transport", color: "#3b82f6", icon: "car" },
  { name: "Logement", color: "#f59e0b", icon: "home" },
  { name: "Loisirs", color: "#a855f7", icon: "gamepad-2" },
  { name: "Santé", color: "#ef4444", icon: "heart-pulse" },
  { name: "Shopping", color: "#ec4899", icon: "shopping-bag" },
  { name: "Factures", color: "#06b6d4", icon: "receipt" },
  { name: "Autre", color: "#6b7280", icon: "tag" },
];

/** Compte/portefeuille par défaut d'un nouveau compte. */
export const DEFAULT_ACCOUNT = {
  name: "Argent liquide",
  type: "CASH" as const,
  color: "#6d28d9",
};

/**
 * Relations à créer avec un nouvel utilisateur (catégories + compte par défaut).
 * Partagé entre l'inscription par email et l'inscription via Google.
 */
export function newUserNested(): Pick<
  Prisma.UserCreateInput,
  "categories" | "accounts"
> {
  return {
    categories: { create: DEFAULT_CATEGORIES },
    accounts: { create: [DEFAULT_ACCOUNT] },
  };
}
