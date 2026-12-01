"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { signedAmount, isSavingsAccount } from "@/lib/balance";
import { monthKey, addMonthKey } from "@/lib/budget-periods";
import { getOrCreateSavingsAccount } from "@/lib/actions/accounts";
import type { ActionResult } from "@/lib/actions/transactions";

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Non authentifié");
  return session.user.id;
}

/** Solde par compte (opérations signées, virements inclus) + types. */
async function accountBalances(userId: string) {
  const [accounts, groups] = await Promise.all([
    prisma.account.findMany({
      where: { userId },
      select: { id: true, type: true, initialBalanceCents: true },
    }),
    prisma.transaction.groupBy({
      by: ["accountId", "type"],
      where: { userId, accountId: { not: null } },
      _sum: { amountCents: true },
    }),
  ]);
  const sums = new Map<string, number>();
  for (const g of groups) {
    if (!g.accountId) continue;
    sums.set(
      g.accountId,
      (sums.get(g.accountId) ?? 0) + signedAmount(g.type, g._sum.amountCents ?? 0),
    );
  }
  return accounts.map((a) => ({
    id: a.id,
    type: a.type,
    balanceCents: a.initialBalanceCents + (sums.get(a.id) ?? 0),
  }));
}

/**
 * Enregistre la décision mensuelle pour le mois précédent (cumuler ou repartir).
 *
 * - CUMULATE : rien ne bouge (le disponible et les plafonds continuent).
 * - RESET : l'argent disponible (comptes courants au solde positif) est viré
 *   vers l'épargne, et les plafonds de budget du mois précédent ne sont plus
 *   reportés (ils redémarrent à zéro).
 *
 * Idempotent : une décision déjà prise pour ce mois n'est pas rejouée.
 */
export async function decideMonth(
  mode: "CUMULATE" | "RESET",
): Promise<ActionResult> {
  const userId = await requireUserId();

  const now = new Date();
  const prev = addMonthKey(monthKey(now), -1);

  // Déjà décidé pour ce mois ?
  const existing = await prisma.monthClosure.findUnique({
    where: { userId_period: { userId, period: prev } },
    select: { id: true },
  });
  if (existing) return { ok: true };

  let sweptCents = 0;

  if (mode === "RESET") {
    const savings = await getOrCreateSavingsAccount(userId);
    const balances = await accountBalances(userId);
    const toSweep = balances.filter(
      (a) => !isSavingsAccount(a.type) && a.balanceCents > 0,
    );

    if (toSweep.length > 0) {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const legs = toSweep.flatMap((a) => {
        const transferId = randomUUID();
        sweptCents += a.balanceCents;
        return [
          {
            userId,
            type: "TRANSFER_OUT" as const,
            amountCents: a.balanceCents,
            note: "Report de fin de mois (repart à neuf)",
            date: monthStart,
            accountId: a.id,
            transferId,
          },
          {
            userId,
            type: "TRANSFER_IN" as const,
            amountCents: a.balanceCents,
            note: "Report de fin de mois (repart à neuf)",
            date: monthStart,
            accountId: savings.id,
            transferId,
          },
        ];
      });
      await prisma.transaction.createMany({ data: legs });
    }

    // Les plafonds de budget du mois précédent ne sont plus reportés.
    await prisma.budgetPeriod.updateMany({
      where: { userId, period: prev },
      data: { rolloverCents: 0 },
    });
  }

  await prisma.monthClosure.create({
    data: { userId, period: prev, mode, sweptCents },
  });

  revalidatePath("/");
  revalidatePath("/comptes");
  revalidatePath("/epargne");
  revalidatePath("/budgets");
  return { ok: true };
}
