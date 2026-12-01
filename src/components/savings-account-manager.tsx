"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Info } from "lucide-react";
import { moveMoney } from "@/lib/actions/transfers";
import { Button, Card, Input } from "@/components/ui";
import { formatMoney, currencySymbol } from "@/lib/utils";

export type SimpleAccount = {
  id: string;
  name: string;
  balanceCents: number;
};

export function SavingsAccountManager({
  savingsAccountId,
  savingsBalanceCents,
  currentAccounts,
  currency,
}: {
  savingsAccountId: string;
  savingsBalanceCents: number;
  currentAccounts: SimpleAccount[];
  currency: string;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState(currentAccounts[0]?.id ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const symbol = currencySymbol(currency);
  const noAccount = currentAccounts.length === 0;

  function run(direction: "set-aside" | "take-back") {
    setErr(null);
    if (!accountId) {
      setErr("Aucun compte courant disponible.");
      return;
    }
    const from = direction === "set-aside" ? accountId : savingsAccountId;
    const to = direction === "set-aside" ? savingsAccountId : accountId;
    const note =
      direction === "set-aside" ? "Mis de côté" : "Repris de l'épargne";

    startTransition(async () => {
      const res = await moveMoney({
        fromAccountId: from,
        toAccountId: to,
        amount,
        note,
      });
      if (res.ok) {
        setAmount("");
        router.refresh();
      } else {
        setErr(res.error ?? "Erreur");
      }
    });
  }

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
          Mettre de côté / Reprendre
        </h2>

        {noAccount ? (
          <p className="rounded-xl bg-surface-muted px-3 py-3 text-sm text-muted">
            Crée d&apos;abord un compte (Espèces, Mobile Money…) pour pouvoir y
            déplacer de l&apos;argent.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <Input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputMode="decimal"
                placeholder="Montant"
                className="pr-14"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
                {symbol}
              </span>
            </div>

            {currentAccounts.length > 1 && (
              <label className="block">
                <span className="mb-1 block text-xs text-muted">
                  Depuis / vers le compte
                </span>
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm"
                >
                  {currentAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatMoney(a.balanceCents, currency)})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="primary"
                onClick={() => run("set-aside")}
                disabled={pending || !amount}
                className="flex-1"
              >
                <ArrowDownToLine className="h-4 w-4" /> Mettre de côté
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => run("take-back")}
                disabled={pending || !amount || savingsBalanceCents <= 0}
                className="flex-1"
              >
                <ArrowUpFromLine className="h-4 w-4" /> Reprendre
              </Button>
            </div>

            {err && <p className="text-sm text-danger">{err}</p>}
          </div>
        )}
      </Card>

      <Card className="flex items-start gap-3 bg-surface-muted/50">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="text-sm text-muted">
          <p>
            <span className="font-medium text-foreground">Mettre de côté</span>{" "}
            déplace de l&apos;argent de ton compte vers l&apos;épargne (ton
            argent disponible baisse d&apos;autant).{" "}
            <span className="font-medium text-foreground">Reprendre</span> le
            ramène vers un compte.
          </p>
          <p className="mt-2">
            Pour <span className="font-medium text-foreground">dépenser
            directement depuis l&apos;épargne</span>, ajoute une dépense normale
            en choisissant le compte « Épargne ».
          </p>
        </div>
      </Card>
    </div>
  );
}
