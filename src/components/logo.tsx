import { cn } from "@/lib/utils";

/**
 * Logo MonBudget : monogramme « M » géométrique sur une tuile au dégradé violet.
 * Mark réutilisable (header, landing, connexion, favicon). `className` règle la taille.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "gradient-primary inline-flex items-center justify-center rounded-xl text-white",
        className,
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 512 512"
        fill="none"
        className="h-[58%] w-[58%]"
        role="img"
      >
        <path
          d="M168 350 L168 176 L256 300 L344 176 L344 350"
          stroke="currentColor"
          strokeWidth={52}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/** Logo complet : mark + nom. Pour les en-têtes. */
export function Logo({
  className,
  markClassName,
  textClassName,
}: {
  className?: string;
  markClassName?: string;
  textClassName?: string;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className={cn("h-9 w-9", markClassName)} />
      <span className={cn("text-lg font-bold tracking-tight", textClassName)}>
        MonBudget
      </span>
    </span>
  );
}
