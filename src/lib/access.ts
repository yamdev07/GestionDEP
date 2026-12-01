import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/admin";
import { PAYWALL_SINCE } from "@/lib/plans";

/**
 * L'utilisateur a-t-il accès à l'app ?
 * - Comptes créés AVANT la mise en place du paywall : accès conservé (gratuit
 *   inclus) — on ne bloque pas les utilisateurs existants.
 * - Comptes créés APRÈS : il faut un abonnement payant actif.
 */
export function hasAppAccess(u: {
  planUntil: Date | null;
  createdAt: Date;
}): boolean {
  if (u.createdAt.getTime() < PAYWALL_SINCE.getTime()) return true;
  return !!u.planUntil && u.planUntil.getTime() > Date.now();
}

/**
 * Verrou d'accès pour les pages protégées. Redirige :
 * - vers /login si non connecté,
 * - vers /abonnement si le compte n'a pas accès (nouveau compte sans paiement).
 * L'administrateur (ADMIN_EMAIL) est toujours exempté.
 */
export async function requireAppAccess(): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (isAdmin(session.user.email)) return;

  const u = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { planUntil: true, createdAt: true },
  });
  if (!u) redirect("/login");
  if (!hasAppAccess(u)) redirect("/abonnement");
}
