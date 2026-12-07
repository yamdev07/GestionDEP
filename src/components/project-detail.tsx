"use client";

import { useRouter } from "next/navigation";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  Plus,
  Briefcase,
  Trash2,
  Pencil,
  Check,
  X,
  Archive,
  ArchiveRestore,
} from "lucide-react";
import {
  updateProject,
  addProjectExpense,
  deleteProjectExpense,
  deleteProject,
  setProjectArchived,
} from "@/lib/actions/projects";
import type { ActionResult } from "@/lib/actions/transactions";
import { useConfirm } from "@/components/confirm-dialog";
import { Button, Card, Input } from "@/components/ui";
import {
  cn,
  formatMoney,
  currencySymbol,
  toDateInputValue,
} from "@/lib/utils";

export type ProjectExpenseData = {
  id: string;
  label: string;
  amountCents: number;
  date: string; // ISO
};

type ProjectData = {
  id: string;
  name: string;
  description: string;
  color: string;
  budgetCents: number;
  archived: boolean;
};

const PRESET_COLORS = [
  "#6366f1", "#22c55e", "#3b82f6", "#f59e0b",
  "#a855f7", "#ef4444", "#ec4899", "#06b6d4",
];

export function ProjectDetail({
  project,
  expenses,
  spentCents,
  currency,
}: {
  project: ProjectData;
  expenses: ProjectExpenseData[];
  spentCents: number;
  currency: string;
}) {
  const [editing, setEditing] = useState(false);

  const hasBudget = project.budgetCents > 0;
  const pct = hasBudget
    ? Math.min(100, Math.round((spentCents / project.budgetCents) * 100))
    : 0;
  const over = hasBudget && spentCents > project.budgetCents;
  const remaining = project.budgetCents - spentCents;

  return (
    <div className="space-y-5">
      {/* En-tête du projet */}
      {editing ? (
        <ProjectEditForm
          project={project}
          currency={currency}
          onDone={() => setEditing(false)}
        />
      ) : (
        <Card
          className="text-white"
          style={{
            background: `linear-gradient(135deg, ${project.color}, color-mix(in srgb, ${project.color} 70%, #000))`,
          }}
        >
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Briefcase className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-xl font-bold">{project.name}</h1>
              {project.description && (
                <p className="mt-0.5 text-sm text-white/80">
                  {project.description}
                </p>
              )}
            </div>
            <button
              onClick={() => setEditing(true)}
              title="Modifier le projet"
              className="shrink-0 rounded-lg bg-white/15 p-2 text-white transition hover:bg-white/25"
            >
              <Pencil className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/10 p-2.5">
              <p className="text-xs text-white/70">Alloué</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums">
                {formatMoney(project.budgetCents, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-2.5">
              <p className="text-xs text-white/70">Dépensé</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums">
                {formatMoney(spentCents, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-2.5">
              <p className="text-xs text-white/70">
                {over ? "Dépassement" : "Reste"}
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums">
                {formatMoney(over ? -remaining : remaining, currency)}
              </p>
            </div>
          </div>

          {hasBudget && (
            <div className="mt-3">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-1 text-right text-xs text-white/80">
                {over ? "Budget dépassé" : `${pct}%`}
              </p>
            </div>
          )}
        </Card>
      )}

      {/* Ajouter une dépense */}
      <AddExpenseForm projectId={project.id} currency={currency} />

      {/* Liste des dépenses */}
      <Card>
        <h2 className="mb-3 text-base font-bold">Dépenses du projet</h2>
        {expenses.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            Aucune dépense pour l&apos;instant. Note ci-dessus à quoi a servi ton
            argent ☝️
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {expenses.map((e) => (
              <ExpenseRow key={e.id} expense={e} currency={currency} />
            ))}
          </ul>
        )}
      </Card>

      {/* Actions sur le projet */}
      <ProjectActions project={project} />
    </div>
  );
}

function ProjectEditForm({
  project,
  currency,
  onDone,
}: {
  project: ProjectData;
  currency: string;
  onDone: () => void;
}) {
  const [color, setColor] = useState(project.color);
  const [state, formAction, pending] = useActionState<
    ActionResult | undefined,
    FormData
  >(updateProject.bind(null, project.id), undefined);

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  const symbol = currencySymbol(currency);
  const budgetDefault =
    project.budgetCents > 0 ? (project.budgetCents / 100).toString() : "";

  return (
    <Card>
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
        Modifier le projet
      </h2>
      <form action={formAction} className="space-y-3">
        <input type="hidden" name="color" value={color} />
        <Input
          name="name"
          defaultValue={project.name}
          placeholder="Nom"
          required
          maxLength={80}
        />
        <Input
          name="description"
          defaultValue={project.description}
          placeholder="Description (optionnel)"
          maxLength={300}
        />
        <div className="relative">
          <Input
            name="budget"
            defaultValue={budgetDefault}
            inputMode="decimal"
            placeholder="Budget alloué"
            className="pr-14"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
            {symbol}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setColor(c)}
              className="h-8 w-8 rounded-full transition"
              style={{
                backgroundColor: c,
                boxShadow: color === c ? `0 0 0 2px ${c}` : undefined,
              }}
              aria-label={`Couleur ${c}`}
            />
          ))}
        </div>

        {state?.error && (
          <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
            {state.error}
          </p>
        )}

        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            <Check className="h-4 w-4" />
            {pending ? "Enregistrement…" : "Enregistrer"}
          </Button>
          <Button type="button" variant="outline" onClick={onDone}>
            <X className="h-4 w-4" /> Annuler
          </Button>
        </div>
      </form>
    </Card>
  );
}

function AddExpenseForm({
  projectId,
  currency,
}: {
  projectId: string;
  currency: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<
    ActionResult | undefined,
    FormData
  >(addProjectExpense.bind(null, projectId), undefined);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  const symbol = currencySymbol(currency);

  return (
    <Card>
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
        Ajouter une dépense
      </h2>
      <form ref={formRef} action={formAction} className="space-y-3">
        <Input
          name="label"
          placeholder="À quoi a servi l'argent ? (ex: Carrelage)"
          required
          maxLength={120}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="relative">
            <Input
              name="amount"
              inputMode="decimal"
              placeholder="Montant"
              required
              className="pr-14"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
              {symbol}
            </span>
          </div>
          <Input
            name="date"
            type="date"
            defaultValue={toDateInputValue(new Date())}
            className="text-muted"
          />
        </div>

        {state?.error && (
          <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
            {state.error}
          </p>
        )}

        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          {pending ? "Ajout…" : "Ajouter la dépense"}
        </Button>
      </form>
    </Card>
  );
}

function ExpenseRow({
  expense,
  currency,
}: {
  expense: ProjectExpenseData;
  currency: string;
}) {
  const confirm = useConfirm();
  const [pending, startTransition] = useTransition();

  async function onDelete() {
    const ok = await confirm({
      title: "Supprimer cette dépense",
      message: `« ${expense.label} » (${formatMoney(expense.amountCents, currency)}) sera supprimée.`,
      confirmLabel: "Supprimer",
      tone: "danger",
    });
    if (!ok) return;
    startTransition(async () => {
      await deleteProjectExpense(expense.id);
    });
  }

  return (
    <li
      className={cn(
        "flex items-center gap-3 py-3",
        pending && "opacity-50",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{expense.label}</p>
        <p className="text-xs text-muted">
          {new Date(expense.date).toLocaleDateString("fr-FR")}
        </p>
      </div>
      <span className="shrink-0 font-semibold tabular-nums">
        {formatMoney(expense.amountCents, currency)}
      </span>
      <button
        onClick={onDelete}
        disabled={pending}
        title="Supprimer"
        className="shrink-0 rounded-lg p-2 text-muted transition hover:bg-danger/10 hover:text-danger"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}

function ProjectActions({ project }: { project: ProjectData }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [pending, startTransition] = useTransition();

  function onToggleArchive() {
    startTransition(async () => {
      await setProjectArchived(project.id, !project.archived);
      router.refresh();
    });
  }

  async function onDelete() {
    const ok = await confirm({
      title: `Supprimer « ${project.name} »`,
      message:
        "Le projet et toutes ses dépenses seront définitivement supprimés.",
      confirmLabel: "Supprimer",
      tone: "danger",
    });
    if (!ok) return;
    startTransition(async () => {
      await deleteProject(project.id);
      router.push("/projets");
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={onToggleArchive}
        disabled={pending}
      >
        {project.archived ? (
          <>
            <ArchiveRestore className="h-4 w-4" /> Réactiver
          </>
        ) : (
          <>
            <Archive className="h-4 w-4" /> Marquer terminé
          </>
        )}
      </Button>
      <Button
        type="button"
        variant="danger"
        onClick={onDelete}
        disabled={pending}
      >
        <Trash2 className="h-4 w-4" /> Supprimer le projet
      </Button>
    </div>
  );
}
