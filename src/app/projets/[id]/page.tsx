import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import {
  ProjectDetail,
  type ProjectExpenseData,
} from "@/components/project-detail";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const { id } = await params;

  const [user, project] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { currency: true },
    }),
    prisma.project.findFirst({
      where: { id, userId },
      include: {
        expenses: { orderBy: { date: "desc" } },
      },
    }),
  ]);
  if (!user) redirect("/login");
  if (!project) notFound();

  const expenses: ProjectExpenseData[] = project.expenses.map((e) => ({
    id: e.id,
    label: e.label,
    amountCents: e.amountCents,
    date: e.date.toISOString(),
  }));
  const spentCents = expenses.reduce((s, e) => s + e.amountCents, 0);

  return (
    <AppShell>
      <div className="space-y-5">
        <Link
          href="/projets"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Mes projets
        </Link>

        <ProjectDetail
          project={{
            id: project.id,
            name: project.name,
            description: project.description,
            color: project.color,
            budgetCents: project.budgetCents,
            archived: project.archived,
          }}
          expenses={expenses}
          spentCents={spentCents}
          currency={user.currency}
        />
      </div>
    </AppShell>
  );
}
