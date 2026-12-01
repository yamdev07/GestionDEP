// Diagnostic (lecture seule) — affiche, par utilisateur : ses comptes (nom,
// type, solde) et le nombre d'opérations sans compte (accountId null).
//
// Exécution :  node scripts/diagnose-accounts.mjs

import nextEnv from "@next/env";
nextEnv.loadEnvConfig(process.cwd());

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function sign(type) {
  return type === "INCOME" || type === "TRANSFER_IN" ? 1 : -1;
}

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, email: true } });

  for (const user of users) {
    const accounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });
    const groups = await prisma.transaction.groupBy({
      by: ["accountId", "type"],
      where: { userId: user.id },
      _sum: { amountCents: true },
    });

    const bal = new Map();
    let orphan = 0;
    for (const g of groups) {
      if (!g.accountId) {
        if (g.type === "INCOME") orphan += g._sum.amountCents ?? 0;
        else if (g.type === "EXPENSE") orphan -= g._sum.amountCents ?? 0;
        continue;
      }
      bal.set(g.accountId, (bal.get(g.accountId) ?? 0) + sign(g.type) * (g._sum.amountCents ?? 0));
    }

    const hasCurrent = accounts.some((a) => a.type !== "SAVINGS");
    console.log(`\n=== ${user.email ?? user.id} ===`);
    console.log(`  compte courant ? ${hasCurrent ? "OUI" : "NON ⚠️"}`);
    for (const a of accounts) {
      const b = a.initialBalanceCents + (bal.get(a.id) ?? 0);
      console.log(`  - ${a.name} [${a.type}] : ${b} centimes`);
    }
    console.log(`  opérations sans compte (solde net) : ${orphan} centimes`);
  }
}

main()
  .catch((e) => {
    console.error("Échec :", e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
