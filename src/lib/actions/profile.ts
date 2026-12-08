"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/lib/actions/transactions";
import { CURRENCY_CODES } from "@/lib/currencies";
import { RESET_CONFIRM_WORD, normalizeResetConfirm } from "@/lib/reset";
import { BCRYPT_ROUNDS, passwordSchema } from "@/lib/security";
import { rateLimit } from "@/lib/rate-limit";

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Non authentifié");
  return session.user.id;
}

const profileInput = z.object({
  name: z.string().trim().max(80).optional(),
  currency: z.enum(CURRENCY_CODES),
});

export async function updateProfile(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const userId = await requireUserId();

  const parsed = profileInput.safeParse({
    name: formData.get("name") || undefined,
    currency: formData.get("currency"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalide" };
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      name: parsed.data.name ?? null,
      currency: parsed.data.currency,
    },
  });

  revalidatePath("/profil");
  revalidatePath("/");
  return { ok: true };
}

const passwordInput = z
  .object({
    currentPassword: z.string().min(1, "Mot de passe actuel requis"),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Confirmation requise"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Les deux mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

export async function changePassword(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const userId = await requireUserId();

  // Anti-force-brute du mot de passe actuel : 5 essais / 15 min par compte.
  const { allowed, retryAfter } = rateLimit(
    `pwchange:${userId}`,
    5,
    15 * 60_000,
  );
  if (!allowed) {
    return {
      ok: false,
      error: `Trop de tentatives. Réessaie dans ${Math.ceil(retryAfter / 60)} min.`,
    };
  }

  const parsed = passwordInput.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalide" };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });
  if (!user) return { ok: false, error: "Compte introuvable" };

  const valid = await bcrypt.compare(
    parsed.data.currentPassword,
    user.passwordHash,
  );
  if (!valid) {
    return { ok: false, error: "Mot de passe actuel incorrect" };
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, BCRYPT_ROUNDS);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  return { ok: true };
}

/**
 * Réinitialise TOUTES les données financières de l'utilisateur connecté
 * (opérations, comptes, épargne, budgets, objectifs, récurrences, historique
 * mensuel), puis recrée un compte courant vide. Conserve le compte/login, les
 * catégories et l'abonnement. Irréversible — confirmée par un mot tapé.
 */
export async function resetMyData(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const userId = await requireUserId();

  const confirm = String(formData.get("confirm") ?? "");
  if (normalizeResetConfirm(confirm) !== RESET_CONFIRM_WORD) {
    return {
      ok: false,
      error: `Tape « ${RESET_CONFIRM_WORD} » pour confirmer.`,
    };
  }

  // Suppression dans l'ordre (les opérations référencent comptes/catégories).
  await prisma.$transaction([
    prisma.transaction.deleteMany({ where: { userId } }),
    prisma.budgetPeriod.deleteMany({ where: { userId } }),
    prisma.budget.deleteMany({ where: { userId } }),
    prisma.savingsGoal.deleteMany({ where: { userId } }),
    prisma.recurringTransaction.deleteMany({ where: { userId } }),
    prisma.monthClosure.deleteMany({ where: { userId } }),
    prisma.alertNotification.deleteMany({ where: { userId } }),
    // Les dépenses de projet sont supprimées en cascade avec le projet.
    prisma.project.deleteMany({ where: { userId } }),
    prisma.account.deleteMany({ where: { userId } }),
  ]);

  // Recrée un compte courant vide pour repartir proprement.
  await prisma.account.create({
    data: { userId, name: "Argent liquide", type: "CASH", color: "#6d28d9" },
  });

  revalidatePath("/");
  revalidatePath("/comptes");
  revalidatePath("/epargne");
  revalidatePath("/projets");
  revalidatePath("/budgets");
  revalidatePath("/operations");
  revalidatePath("/statistiques");
  revalidatePath("/profil");
  return { ok: true };
}

const deleteInput = z.object({
  password: z.string().min(1, "Mot de passe requis"),
});

/**
 * Supprime DÉFINITIVEMENT le compte de l'utilisateur connecté et toutes ses
 * données (cascade), après confirmation par mot de passe, puis le déconnecte.
 */
export async function deleteMyAccount(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const userId = await requireUserId();

  const parsed = deleteInput.safeParse({ password: formData.get("password") });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalide" };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });
  if (!user) return { ok: false, error: "Compte introuvable" };

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    return { ok: false, error: "Mot de passe incorrect" };
  }

  // Les relations (opérations, comptes, budgets, épargne, abonnements…) sont
  // supprimées en cascade (onDelete: Cascade dans le schéma).
  await prisma.user.delete({ where: { id: userId } });

  // Déconnexion + retour à l'accueil (lève une redirection : on la laisse remonter).
  await signOut({ redirectTo: "/" });
  return { ok: true }; // normalement inatteignable
}
