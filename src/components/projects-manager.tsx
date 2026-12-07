"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Plus, Briefcase, ChevronRight } from "lucide-react";
import { createProject } from "@/lib/actions/projects";
import type { ActionResult } from "@/lib/actions/transactions";
import { UpgradeNotice } from "@/components/upgrade-notice";
import { Button, Card, Input } from "@/components/ui";
import { cn, formatMoney, currencySymbol } from "@/lib/utils";

export type ProjectRowData = {
  id: string;
  name: string;
  description: string;
  color: string;
  budgetCents: number;
  spentCents: number;
  archived: boolean;
};

const PRESET_COLORS = [
  "#6366f1", "#22c55e", "#3b82f6", "#f59e0b",
  "#a855f7", "#ef4444", "#ec4899", "#06b6d4",
];

export function ProjectsManager({
  projects,
  currency,
}: {
  projects: ProjectRowData[];
  currency: string;
}) {
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<
    ActionResult | undefined,
    FormData
  >(createProject, undefined);

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      setColor(PRESET_COLORS[0]);
    }
  }, [state]);

  const symbol = currencySymbol(currency);

  const active = projects.filter((p) => !p.archived);
  const archived = projects.filter((p) => p.archived);

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
          Nouveau projet
        </h2>
        <form ref={formRef} action={formAction} className="space-y-3">
          <input type="hidden" name="color" value={color} />
          <Input
            name="name"
            placeholder="Nom (ex: Rénovation, Mariage, Voyage)"
            required
            maxLength={80}
          />
          <Input
            name="description"
            placeholder="Description (optionnel)"
            maxLength={300}
          />
          <div className="relative">
            <Input
              name="budget"
              inputMode="decimal"
              placeholder="Budget alloué (optionnel)"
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

          {state?.error &&
            (state.upgrade ? (
              <UpgradeNotice message={state.error} />
            ) : (
              <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
                {state.error}
              </p>
            ))}

          <Button type="submit" disabled={pending} className="w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            {pending ? "Création…" : "Créer le projet"}
          </Button>
        </form>
      </Card>

      {active.length === 0 ? (
        <Card>
          <p className="py-6 text-center text-sm text-muted">
            Aucun projet en cours. Crée le premier ci-dessus ☝️
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {active.map((p) => (
            <ProjectCard key={p.id} project={p} currency={currency} />
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Projets terminés
          </h2>
          {archived.map((p) => (
            <ProjectCard key={p.id} project={p} currency={currency} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectCard({
  project,
  currency,
}: {
  project: ProjectRowData;
  currency: string;
}) {
  const hasBudget = project.budgetCents > 0;
  const pct = hasBudget
    ? Math.min(100, Math.round((project.spentCents / project.budgetCents) * 100))
    : 0;
  const over = hasBudget && project.spentCents > project.budgetCents;
  const remaining = project.budgetCents - project.spentCents;

  return (
    <Link href={`/projets/${project.id}`} className="block">
      <Card
        className={cn(
          "transition hover:border-primary/40 hover:shadow-md",
          project.archived && "opacity-70",
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{
              color: project.color,
              backgroundColor: `${project.color}1f`,
            }}
          >
            <Briefcase className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{project.name}</p>
            {project.description && (
              <p className="truncate text-sm text-muted">
                {project.description}
              </p>
            )}
            <p className="mt-0.5 text-sm text-muted">
              <span className="font-medium text-foreground">
                {formatMoney(project.spentCents, currency)}
              </span>
              {hasBudget && <> / {formatMoney(project.budgetCents, currency)}</>}
              {" dépensé"}
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
        </div>

        {hasBudget && (
          <div className="mt-3">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${pct}%`,
                  backgroundColor: over ? "var(--danger)" : project.color,
                }}
              />
            </div>
            <p
              className={cn(
                "mt-1 text-right text-xs",
                over ? "text-danger" : "text-muted",
              )}
            >
              {over
                ? `Dépassé de ${formatMoney(-remaining, currency)}`
                : `Reste ${formatMoney(remaining, currency)}`}
            </p>
          </div>
        )}
      </Card>
    </Link>
  );
}
