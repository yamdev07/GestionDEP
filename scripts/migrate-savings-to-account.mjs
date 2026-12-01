// Migration ponctuelle — transforme l'épargne "compteur" (SavingsGoal.savedCents)
// en solde d'un vrai compte d'épargne (Account type SAVINGS).
//
// Pour chaque utilisateur : crée (ou amorce) un compte « Épargne » dont le solde
// de départ = total déjà mis de côté dans ses objectifs d'épargne.
//
// Idempotent : n'amorce un compte d'épargne que s'il est vide et sans opération.
// Les objectifs d'épargne (SavingsGoal) ne sont PAS supprimés (conservés au cas où).
//
// Exécution :  node scripts/migrate-savings-to-account.mjs
// Essai à blanc : node scripts/migrate-savings-to-account.mjs --dry-run

import nextEnv from "@next/env";
nextEnv.loadEnvConfig(process.cwd());

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");
const SAVINGS_NAME = "Épargne";

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, email: true } });

  let touched = 0;

  for (const user of users) {
    const goalsAgg = await prisma.savingsGoal.aggregate({
      where: { userId: user.id },
      _sum: { savedCents: true },
    });
    const savedTotal = goalsAgg._sum.savedCents ?? 0;
    if (savedTotal <= 0) continue; // rien à migrer

    const existing = await prisma.account.findFirst({
      where: { userId: user.id, type: "SAVINGS" },
      orderBy: { createdAt: "asc" },
      select: { id: true, initialBalanceCents: true },
    });

    // Un compte d'épargne déjà amorcé ou mouvementé n'est pas retouché.
    if (existing) {
      const txCount = await prisma.transaction.count({
        where: { userId: user.id, accountId: existing.id },
      });
      if (existing.initialBalanceCents !== 0 || txCount > 0) {
        continue;
      }
    }

    if (dryRun) {
      console.log(
        `[dry-run] ${user.email ?? user.id} : compte Épargne ${existing ? "amorcé" : "créé"} avec ${savedTotal} centimes`,
      );
      touched += 1;
      continue;
    }

    if (existing) {
      await prisma.account.update({
        where: { id: existing.id },
        data: { initialBalanceCents: savedTotal },
      });
    } else {
      // Nom unique par utilisateur : repli si « Épargne » est déjà pris.
      let name = SAVINGS_NAME;
      if (await prisma.account.findFirst({ where: { userId: user.id, name } })) {
        name = `${SAVINGS_NAME} (épargne)`;
      }
      await prisma.account.create({
        data: {
          userId: user.id,
          name,
          type: "SAVINGS",
          color: "#22c55e",
          initialBalanceCents: savedTotal,
        },
      });
    }
    console.log(
      `✓  ${user.email ?? user.id} : épargne migrée (${savedTotal} centimes)`,
    );
    touched += 1;
  }

  console.log("—");
  console.log(
    dryRun
      ? `Essai à blanc terminé. ${touched} utilisateur(s) à migrer, aucune écriture.`
      : `Terminé. ${touched} compte(s) d'épargne migré(s).`,
  );
}

main()
  .catch((e) => {
    console.error("Échec de la migration :", e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
