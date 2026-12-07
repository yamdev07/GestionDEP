import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import {
  ProjectsManager,
  type ProjectRowData,
} from "@/components/projects-manager";

export default async function ProjectsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [user, projects, spentGroups] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { currency: true },
    }),
    prisma.project.findMany({
      where: { userId },
      orderBy: [{ archived: "asc" }, { createdAt: "desc" }],
    }),
    prisma.projectExpense.groupBy({
      by: ["projectId"],
      where: { project: { userId } },
      _sum: { amountCents: true },
    }),
  ]);
  if (!user) redirect("/login");

  const spentBy = new Map<string, number>();
  for (const g of spentGroups) {
    spentBy.set(g.projectId, g._sum.amountCents ?? 0);
  }

  const rows: ProjectRowData[] = projects.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    color: p.color,
    budgetCents: p.budgetCents,
    spentCents: spentBy.get(p.id) ?? 0,
    archived: p.archived,
  }));

  return (
    <AppShell>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold">Mes projets</h1>
          <p className="text-sm text-muted">
            Donne un budget à un projet et note à quoi sert chaque dépense.
          </p>
        </div>

        <ProjectsManager projects={rows} currency={user.currency} />
      </div>
    </AppShell>
  );
}
