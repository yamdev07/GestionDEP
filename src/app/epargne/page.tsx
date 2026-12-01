import { redirect } from "next/navigation";
import { PiggyBank } from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  ensureDefaultAccount,
  getOrCreateSavingsAccount,
} from "@/lib/actions/accounts";
import { AppShell } from "@/components/app-shell";
import {
  SavingsAccountManager,
  type SimpleAccount,
} from "@/components/savings-account-manager";
import { Card } from "@/components/ui";
import { formatMoney } from "@/lib/utils";
import { signedAmount, isSavingsAccount } from "@/lib/balance";

export default async function SavingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  await ensureDefaultAccount(userId);
  const savings = await getOrCreateSavingsAccount(userId);

  const [user, accounts, groups] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { currency: true },
    }),
    prisma.account.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    }),
    prisma.transaction.groupBy({
      by: ["accountId", "type"],
      where: { userId, accountId: { not: null } },
      _sum: { amountCents: true },
    }),
  ]);
  if (!user) redirect("/login");

  // Solde de chaque compte (opérations signées, virements inclus).
  const sums = new Map<string, number>();
  for (const g of groups) {
    if (!g.accountId) continue;
    sums.set(
      g.accountId,
      (sums.get(g.accountId) ?? 0) + signedAmount(g.type, g._sum.amountCents ?? 0),
    );
  }
  const balanceOf = (id: string, initial: number) => initial + (sums.get(id) ?? 0);

  const savedCents = balanceOf(savings.id, savings.initialBalanceCents);

  // Comptes courants disponibles pour les virements (hors épargne).
  const currentAccounts: SimpleAccount[] = accounts
    .filter((a) => !isSavingsAccount(a.type))
    .map((a) => ({
      id: a.id,
      name: a.name,
      balanceCents: balanceOf(a.id, a.initialBalanceCents),
    }));

  return (
    <AppShell>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold">Épargne</h1>
          <p className="text-sm text-muted">
            L&apos;argent que tu mets de côté, à part de ton argent disponible.
          </p>
        </div>

        <Card className="gradient-primary text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
              <PiggyBank className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm text-white/80">Mon épargne</p>
              <p className="text-2xl font-bold tabular-nums">
                {formatMoney(savedCents, user.currency)}
              </p>
            </div>
          </div>
        </Card>

        <SavingsAccountManager
          savingsAccountId={savings.id}
          savingsBalanceCents={savedCents}
          currentAccounts={currentAccounts}
          currency={user.currency}
        />
      </div>
    </AppShell>
  );
}
