"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, AlertTriangle } from "lucide-react";
import { resetMyData, RESET_CONFIRM_WORD } from "@/lib/actions/profile";
import { Button, Input, Label } from "@/components/ui";
import type { ActionResult } from "@/lib/actions/transactions";

function normalize(v: string): string {
  return v
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function ResetDataForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [state, formAction, pending] = useActionState<
    ActionResult | undefined,
    FormData
  >(resetMyData, undefined);

  useEffect(() => {
    // Succès : on quitte le profil pour l'accueil (le composant est démonté,
    // inutile de réinitialiser l'état local ici).
    if (state?.ok) {
      router.push("/");
      router.refresh();
    }
  }, [state, router]);

  const canConfirm = normalize(word) === RESET_CONFIRM_WORD;

  if (!open) {
    return (
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="w-full border-danger/40 text-danger hover:bg-danger/10"
      >
        <RotateCcw className="h-4 w-4" />
        Tout réinitialiser
      </Button>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <div className="flex items-start gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Action <strong>irréversible</strong> : toutes tes opérations, comptes,
          épargne, budgets, objectifs, récurrences et l&apos;historique mensuel
          seront effacés, et un compte courant vide recréé. Ton compte, tes
          catégories et ton abonnement sont conservés.
        </p>
      </div>
      <div>
        <Label htmlFor="reset-word">
          Tape «&nbsp;{RESET_CONFIRM_WORD}&nbsp;» pour confirmer
        </Label>
        <Input
          id="reset-word"
          name="confirm"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          autoComplete="off"
          placeholder={RESET_CONFIRM_WORD}
        />
      </div>
      {state?.error && (
        <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="ghost"
          className="flex-1"
          onClick={() => {
            setOpen(false);
            setWord("");
          }}
          disabled={pending}
        >
          Annuler
        </Button>
        <Button
          type="submit"
          variant="danger"
          className="flex-1"
          disabled={pending || !canConfirm}
        >
          {pending ? "Réinitialisation…" : "Tout réinitialiser"}
        </Button>
      </div>
    </form>
  );
}
