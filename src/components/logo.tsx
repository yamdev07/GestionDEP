import Image from "next/image";
import logoSrc from "@/assets/logo.png";
import { cn } from "@/lib/utils";

/**
 * Logo MonBudget : image complète de la marque (portefeuille + nom + slogan).
 * `size` règle le côté en pixels (l'image est carrée).
 */
export function Logo({
  className,
  size = 44,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <Image
      src={logoSrc}
      alt="MonBudget"
      width={size}
      height={size}
      priority
      className={cn("select-none", className)}
    />
  );
}

/** Alias historique : même image de marque. */
export function LogoMark({
  className,
  size = 48,
}: {
  className?: string;
  size?: number;
}) {
  return <Logo className={className} size={size} />;
}
