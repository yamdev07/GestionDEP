"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parseAmountToCents } from "@/lib/utils";
import { getPlanStatus, FREE_LIMITS } from "@/lib/subscription";
import type { ActionResult } from "@/lib/actions/transactions";

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Non authentifié");
  return session.user.id;
}

function revalidateProjects(projectId?: string) {
  revalidatePath("/");
  revalidatePath("/projets");
  if (projectId) revalidatePath(`/projets/${projectId}`);
}

const projectInput = z.object({
  name: z.string().trim().min(1, "Nom requis").max(80),
  description: z.string().trim().max(300).optional(),
  color: z.string().trim().max(9).optional(),
  budget: z.string().optional(),
});

export async function createProject(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const userId = await requireUserId();

  const parsed = projectInput.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    color: formData.get("color") || undefined,
    budget: formData.get("budget") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalide" };
  }

  // Limite du plan Gratuit (projets non archivés).
  const status = await getPlanStatus(userId);
  if (status.rank < 1) {
    const count = await prisma.project.count({
      where: { userId, archived: false },
    });
    if (count >= FREE_LIMITS.projects) {
      return {
        ok: false,
        upgrade: true,
        error: `Tu as atteint la limite du plan Gratuit (${FREE_LIMITS.projects} projet).`,
      };
    }
  }

  const budgetCents = parsed.data.budget
    ? (parseAmountToCents(parsed.data.budget) ?? 0)
    : 0;

  await prisma.project.create({
    data: {
      userId,
      name: parsed.data.name,
      description: parsed.data.description ?? "",
      color: parsed.data.color ?? "#6366f1",
      budgetCents,
    },
  });

  revalidateProjects();
  return { ok: true };
}

const updateInput = z.object({
  name: z.string().trim().min(1, "Nom requis").max(80),
  description: z.string().trim().max(300).optional(),
  color: z.string().trim().max(9).optional(),
  budget: z.string().optional(),
});

/** Modifie les informations d'un projet (nom, description, couleur, budget alloué). */
export async function updateProject(
  projectId: string,
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const userId = await requireUserId();

  const parsed = updateInput.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    color: formData.get("color") || undefined,
    budget: formData.get("budget") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalide" };
  }

  const budgetCents = parsed.data.budget
    ? (parseAmountToCents(parsed.data.budget) ?? 0)
    : 0;

  const res = await prisma.project.updateMany({
    where: { id: projectId, userId },
    data: {
      name: parsed.data.name,
      description: parsed.data.description ?? "",
      color: parsed.data.color ?? "#6366f1",
      budgetCents,
    },
  });
  if (res.count === 0) return { ok: false, error: "Projet introuvable" };

  revalidateProjects(projectId);
  return { ok: true };
}

/** Archive / réactive un projet (un projet archivé ne compte pas dans la limite). */
export async function setProjectArchived(
  projectId: string,
  archived: boolean,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const res = await prisma.project.updateMany({
    where: { id: projectId, userId },
    data: { archived },
  });
  if (res.count === 0) return { ok: false, error: "Projet introuvable" };
  revalidateProjects(projectId);
  return { ok: true };
}

export async function deleteProject(projectId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  await prisma.project.deleteMany({ where: { id: projectId, userId } });
  revalidateProjects();
  return { ok: true };
}

const expenseInput = z.object({
  label: z.string().trim().min(1, "Libellé requis").max(120),
  amount: z.string().min(1, "Montant requis"),
  date: z.string().optional(),
});

/** Ajoute une dépense à un projet : à quoi a servi tel montant. */
export async function addProjectExpense(
  projectId: string,
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const userId = await requireUserId();

  const parsed = expenseInput.safeParse({
    label: formData.get("label"),
    amount: formData.get("amount"),
    date: formData.get("date") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalide" };
  }

  const cents = parseAmountToCents(parsed.data.amount);
  if (cents === null || cents <= 0) {
    return { ok: false, error: "Montant invalide" };
  }

  // On vérifie que le projet appartient bien à l'utilisateur.
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { id: true },
  });
  if (!project) return { ok: false, error: "Projet introuvable" };

  const date = parsed.data.date ? new Date(parsed.data.date) : new Date();

  await prisma.projectExpense.create({
    data: {
      projectId,
      label: parsed.data.label,
      amountCents: cents,
      date: isNaN(date.getTime()) ? new Date() : date,
    },
  });

  revalidateProjects(projectId);
  return { ok: true };
}

export async function deleteProjectExpense(
  expenseId: string,
): Promise<ActionResult> {
  const userId = await requireUserId();

  // On ne supprime que si la dépense appartient à un projet de l'utilisateur.
  const expense = await prisma.projectExpense.findFirst({
    where: { id: expenseId, project: { userId } },
    select: { id: true, projectId: true },
  });
  if (!expense) return { ok: false, error: "Dépense introuvable" };

  await prisma.projectExpense.delete({ where: { id: expense.id } });

  revalidateProjects(expense.projectId);
  return { ok: true };
}
