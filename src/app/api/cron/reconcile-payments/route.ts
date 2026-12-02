import { NextResponse } from "next/server";
import { reconcilePendingPayments } from "@/lib/actions/subscription";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Réconcilie les paiements PENDING avec FedaPay (filet de sécurité si le
 * webhook n'est pas configuré ou si le client n'est pas revenu sur le site).
 * À appeler périodiquement (cron) :
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://<domaine>/api/cron/reconcile-payments
 * Protégé par la variable d'environnement CRON_SECRET.
 */
async function handle(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "cron non configuré" }, { status: 500 });
  }

  const url = new URL(req.url);
  const provided =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    url.searchParams.get("secret") ||
    "";
  if (provided !== secret) {
    return NextResponse.json({ error: "non autorisé" }, { status: 401 });
  }

  const result = await reconcilePendingPayments();
  return NextResponse.json({ ok: true, ...result });
}

export const GET = handle;
export const POST = handle;
