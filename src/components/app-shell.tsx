import Link from "next/link";
import { Bell, User } from "lucide-react";
import { BottomNav, TopNavLinks } from "@/components/nav";
import { Logo } from "@/components/logo";
import { requireAppAccess } from "@/lib/access";

export async function AppShell({
  children,
  gate = true,
}: {
  children: React.ReactNode;
  /** false pour les pages accessibles sans abonnement (abonnement, profil…). */
  gate?: boolean;
}) {
  if (gate) await requireAppAccess();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col">
      {/* En-tête */}
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface/80 px-4 py-3 backdrop-blur">
        <Link href="/" className="transition hover:opacity-90">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 sm:flex">
          <TopNavLinks />
        </nav>

        <div className="flex items-center gap-1">
          <Link
            href="/operations"
            title="Opérations"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-surface-muted hover:text-foreground"
          >
            <Bell className="h-5 w-5" />
          </Link>
          <Link
            href="/profil"
            title="Mon profil"
            aria-label="Mon profil"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-muted text-foreground transition hover:bg-surface"
          >
            <User className="h-5 w-5" />
          </Link>
        </div>
      </header>

      {/* Contenu */}
      <main className="flex-1 px-4 py-5 pb-28 sm:pb-8">{children}</main>

      {/* Navigation mobile + FAB */}
      <BottomNav />
    </div>
  );
}
