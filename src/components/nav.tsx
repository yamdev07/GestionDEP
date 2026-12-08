"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  BarChart3,
  ScrollText,
  Target,
  User,
  Plus,
  LayoutGrid,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Liens complets (barre du haut, sur grand écran).
const LINKS = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/journal", label: "Historique", icon: ScrollText },
  { href: "/statistiques", label: "Analyse", icon: BarChart3 },
  { href: "/budgets", label: "Mes limites", icon: Target },
  { href: "/profil", label: "Mon profil", icon: User },
];

// Barre du bas (mobile) : 4 entrées équilibrées autour du bouton « + » central.
// « Plus » mène au profil, qui regroupe limites, comptes, épargne, récurrences…
const BOTTOM = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/journal", label: "Historique", icon: ScrollText },
  { href: "/statistiques", label: "Analyse", icon: BarChart3 },
  { href: "/profil", label: "Plus", icon: LayoutGrid },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function TopNavLinks() {
  const pathname = usePathname();
  return (
    <>
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
              active
                ? "bg-surface-muted text-foreground"
                : "text-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const left = BOTTOM.slice(0, 2);
  const right = BOTTOM.slice(2);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
      <div className="relative mx-auto flex max-w-3xl items-stretch">
        {left.map((l) => (
          <NavItem key={l.href} {...l} active={isActive(pathname, l.href)} />
        ))}

        {/* Espace réservé, centré, pour le bouton flottant. */}
        <div className="w-16 shrink-0" aria-hidden />

        {right.map((l) => (
          <NavItem key={l.href} {...l} active={isActive(pathname, l.href)} />
        ))}

        {/* Bouton « + » flottant : positionné en absolu (ne décale aucun item). */}
        <Link
          href="/ajouter"
          aria-label="Ajouter une opération"
          className="gradient-primary absolute left-1/2 top-0 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white shadow-md shadow-primary/30 ring-4 ring-surface transition active:scale-95"
        >
          <Plus className="h-6 w-6" />
        </Link>
      </div>
    </nav>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof Home;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition",
        active ? "text-primary" : "text-muted hover:text-foreground",
      )}
    >
      <Icon className="h-5 w-5" />
      {label}
    </Link>
  );
}
