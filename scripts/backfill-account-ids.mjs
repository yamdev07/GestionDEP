// Migration ponctuelle — rattache les opérations sans compte au compte le plus
// ancien de chaque utilisateur. Corrige les données saisies avant le correctif
// qui lisait `accountId` à la création/modification d'une opération.
//
// Idempotent : ne touche qu'aux opérations dont accountId est null, et ignore
// les utilisateurs qui n'ont encore aucun compte.
//
// Exécution :  node scripts/backfill-account-ids.mjs
// Essai à blanc : node scripts/backfill-account-ids.mjs --dry-run

// Charge .env / .env.local exactement comme Next.js (mêmes règles que l'app).
import nextEnv from "@next/env";
nextEnv.loadEnvConfig(process.cwd());

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, email: true } });

  let totalUpdated = 0;
  let usersTouched = 0;

  for (const user of users) {
    const orphanCount = await prisma.transaction.count({
      where: { userId: user.id, accountId: null },
    });
    if (orphanCount === 0) continue;

    // Compte par défaut = le plus ancien de l'utilisateur.
    const defaultAccount = await prisma.account.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true },
    });

    if (!defaultAccount) {
      console.warn(
        `⚠︎  ${user.email ?? user.id} : ${orphanCount} opération(s) orpheline(s) mais AUCUN compte — ignoré.`,
      );
      continue;
    }

    if (dryRun) {
      console.log(
        `[dry-run] ${user.email ?? user.id} : ${orphanCount} opération(s) → « ${defaultAccount.name} »`,
      );
    } else {
      const { count } = await prisma.transaction.updateMany({
        where: { userId: user.id, accountId: null },
        data: { accountId: defaultAccount.id },
      });
      console.log(
        `✓  ${user.email ?? user.id} : ${count} opération(s) rattachée(s) à « ${defaultAccount.name} »`,
      );
      totalUpdated += count;
    }
    usersTouched += 1;
  }

  console.log("—");
  if (dryRun) {
    console.log(`Essai à blanc terminé. ${usersTouched} utilisateur(s) concerné(s), aucune écriture.`);
  } else {
    console.log(`Terminé. ${totalUpdated} opération(s) rattachée(s) pour ${usersTouched} utilisateur(s).`);
  }
}

main()
  .catch((e) => {
    console.error("Échec de la migration :", e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
