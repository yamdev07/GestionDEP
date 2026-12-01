import type { TransactionView } from "@/components/transaction-row";

type TxWithCategory = {
  id: string;
  // Prisma expose tous les types ; les listes d'historique n'y envoient que des
  // revenus/dépenses (les virements internes sont filtrés en amont).
  type: string;
  amountCents: number;
  note: string;
  date: Date;
  category: { name: string; color: string; icon: string } | null;
};

/** Transforme une transaction Prisma (avec catégorie) en vue client sérialisable. */
export function toTransactionView(t: TxWithCategory): TransactionView {
  return {
    id: t.id,
    type: t.type === "INCOME" ? "INCOME" : "EXPENSE",
    amountCents: t.amountCents,
    note: t.note,
    date: t.date.toISOString(),
    categoryName: t.category?.name ?? null,
    categoryColor: t.category?.color ?? null,
    categoryIcon: t.category?.icon ?? null,
  };
}
