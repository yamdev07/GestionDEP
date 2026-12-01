"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parseAmountToCents } from "@/lib/utils";
import { signedAmount } from "@/lib/balance";
import type { ActionResult } from "@/lib/actions/transactions";

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Non authentifié");
  return session.user.id;
}

function revalidateMoney() {
  revalidatePath("/");
  revalidatePath("/comptes");
  revalidatePath("/epargne");
  revalidatePath("/operations");
}

/** Solde courant d'un compte (solde de départ + opérations signées). */
async function accountBalanceCents(
  userId: string,
  accountId: string,
): Promise<number> {
  const [acc, groups] = await Promise.all([
    prisma.account.findFirst({
      where: { id: accountId, userId },
      select: { initialBalanceCents: true },
    }),
    prisma.transaction.groupBy({
      by: ["type"],
      where: { userId, accountId },
      _sum: { amountCents: true },
    }),
  ]);
  if (!acc) return 0;
  let bal = acc.initialBalanceCents;
  for (const g of groups) {
    bal += signedAmount(g.type, g._sum.amountCents ?? 0);
  }
  return bal;
}

/**
 * Déplace de l'argent d'un compte vers un autre (virement interne).
 * Crée deux opérations liées : TRANSFER_OUT sur la source, TRANSFER_IN sur la
 * destination. Ni l'une ni l'autre n'est comptée comme revenu/dépense.
 *
 * `allowOverdraft` autorise un solde source négatif (utilisé par le balayage
 * de fin de mois). Par défaut, un virement manuel ne peut pas dépasser le solde.
 */
export async function moveMoney(input: {
  fromAccountId: string;
  toAccountId: string;
  amount: string;
  note?: string;
  date?: string;
  allowOverdraft?: boolean;
}): Promise<ActionResult> {
  const userId = await requireUserId();

  if (input.fromAccountId === input.toAccountId) {
    return { ok: false, error: "Choisis deux comptes différents." };
  }

  const amountCents = parseAmountToCents(input.amount);
  if (amountCents === null || amountCents <= 0) {
    return { ok: false, error: "Montant invalide" };
  }

  // Les deux comptes doivent appartenir à l'utilisateur.
  const [from, to] = await Promise.all([
    prisma.account.findFirst({
      where: { id: input.fromAccountId, userId },
      select: { id: true },
    }),
    prisma.account.findFirst({
      where: { id: input.toAccountId, userId },
      select: { id: true },
    }),
  ]);
  if (!from || !to) return { ok: false, error: "Compte introuvable." };

  if (!input.allowOverdraft) {
    const bal = await accountBalanceCents(userId, from.id);
    if (amountCents > bal) {
      return { ok: false, error: "Solde insuffisant sur le compte source." };
    }
  }

  const transferId = randomUUID();
  const date = input.date ? new Date(input.date) : new Date();
  const when = isNaN(date.getTime()) ? new Date() : date;
  const note = input.note?.trim().slice(0, 200) ?? "";

  await prisma.transaction.createMany({
    data: [
      {
        userId,
        type: "TRANSFER_OUT",
        amountCents,
        note,
        date: when,
        accountId: from.id,
        transferId,
      },
      {
        userId,
        type: "TRANSFER_IN",
        amountCents,
        note,
        date: when,
        accountId: to.id,
        transferId,
      },
    ],
  });

  revalidateMoney();
  return { ok: true };
}
