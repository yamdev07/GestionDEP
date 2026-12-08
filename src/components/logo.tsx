import Image from "next/image";
import logoMark from "@/assets/logo-mark.png";
import { cn } from "@/lib/utils";

// Largeur / hauteur du pictogramme détouré (src/assets/logo-mark.png).
const RATIO = 730 / 569;

/**
 * Pictogramme MonBudget seul (M + portefeuille + barres), fond transparent.
 * S'intègre aussi bien sur fond clair que sombre. `size` = hauteur en pixels.
 */
export function LogoMark({
  className,
  size = 48,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <Image
      src={logoMark}
      alt="MonBudget"
      height={size}
      width={Math.round(size * RATIO)}
      priority
      className={cn("select-none", className)}
    />
  );
}

/**
 * Logo complet : pictogramme + nom « MonBudget » rendu en texte, pour qu'il
 * suive le thème (clair/sombre) et reste net à toute taille.
 */
export function Logo({
  className,
  size = 28,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark size={size} />
      <span className="text-xl font-extrabold leading-none tracking-tight">
        <span className="text-foreground">Mon</span>
        <span className="text-primary">Budget</span>
      </span>
    </span>
  );
}
