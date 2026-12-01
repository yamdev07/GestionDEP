"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CalendarClock, ArrowRight, PiggyBank } from "lucide-react";
import { decideMonth } from "@/lib/actions/month-closure";
import { useConfirm } from "@/components/confirm-dialog";
import { formatMoney } from "@/lib/utils";

/**
 * Carte affichée au changement de mois : l'utilisateur choisit de cumuler le
 * reste ou de repartir à neuf (reste viré vers l'épargne, plafonds remis à zéro).
 */
export function MonthChoiceCard({
  prevLabel,
  availableCents,
  currency,
}: {
  prevLabel: string; // ex: "novembre 2026"
  availableCents: number;
  currency: string;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function cumulate() {
    setErr(null);
    startTransition(async () => {
      const res = await decideMonth("CUMULATE");
      if (res.ok) router.refresh();
      else setErr(res.error ?? "Erreur");
    });
  }

  async function reset() {
    const ok = await confirm({
      title: "Repartir à neuf ?",
      message:
        availableCents > 0
          ? `Ton argent disponible (${formatMoney(availableCents, currency)}) sera mis de côté dans ton épargne, et le mois redémarre à 0.`
          : "Le nouveau mois redémarre à zéro et les plafonds de budget repartent à neuf.",
      confirmLabel: "Repartir à neuf",
      tone: "primary",
    });
    if (!ok) return;
    setErr(null);
    startTransition(async () => {
      const res = await decideMonth("RESET");
      if (res.ok) router.refresh();
      else setErr(res.error ?? "Erreur");
    });
  }

  return (
    <div className="rounded-2xl border border-primary bg-primary/10 p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <CalendarClock className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-primary">
            Nouveau mois — que faire du mois de {prevLabel} ?
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Tu peux garder ton argent disponible tel quel, ou repartir à neuf en
            mettant le reste de côté.
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={cumulate}
              disabled={pending}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-semibold transition hover:bg-surface-muted disabled:opacity-60"
            >
              <ArrowRight className="h-4 w-4" /> Continuer (cumuler)
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={pending}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              <PiggyBank className="h-4 w-4" /> Repartir à neuf
            </button>
          </div>

          {err && <p className="mt-2 text-sm text-danger">{err}</p>}
        </div>
      </div>
    </div>
  );
}
