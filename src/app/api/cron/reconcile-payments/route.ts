import { NextResponse } from "next/server";
import { reconcilePendingPayments } from "@/lib/actions/subscription";
import { authorizeCron } from "@/lib/cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Réconcilie les paiements PENDING avec FedaPay (filet de sécurité si le
 * webhook n'est pas configuré ou si le client n'est pas revenu sur le site).
 * À appeler périodiquement (cron) :
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://<domaine>/api/cron/reconcile-payments
 * Protégé par la variable d'environnement CRON_SECRET (en-tête uniquement).
 */
async function handle(req: Request) {
  const code = authorizeCron(req);
  if (code !== 0) {
    return NextResponse.json(
      { error: code === 500 ? "cron non configuré" : "non autorisé" },
      { status: code },
    );
  }

  const result = await reconcilePendingPayments();
  return NextResponse.json({ ok: true, ...result });
}

export const GET = handle;
export const POST = handle;
