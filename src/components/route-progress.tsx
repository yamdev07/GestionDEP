"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Barre de chargement fine en haut de l'écran pendant les navigations.
 * Donne un retour immédiat quand l'utilisateur clique un lien et que la page
 * suivante met un instant à s'afficher (« ça charge »), sans dépendance externe.
 *
 * Fonctionnement : on intercepte les clics sur les liens internes pour démarrer
 * la barre, et on la termine dès que le chemin change (navigation aboutie).
 */
export function RouteProgress() {
  const pathname = usePathname();
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  const activeRef = useRef(false);
  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function start() {
    if (activeRef.current) return;
    activeRef.current = true;
    if (hideRef.current) clearTimeout(hideRef.current);
    setVisible(true);
    setWidth(8);
    trickleRef.current = setInterval(() => {
      setWidth((w) => (w < 90 ? w + Math.max(0.6, (90 - w) * 0.08) : w));
    }, 180);
  }

  function done() {
    if (!activeRef.current) return;
    activeRef.current = false;
    if (trickleRef.current) clearInterval(trickleRef.current);
    setWidth(100);
    hideRef.current = setTimeout(() => {
      setVisible(false);
      setWidth(0);
    }, 250);
  }

  // Démarre la barre au clic sur un lien interne.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      const target = anchor.getAttribute("target");
      if (!href || !href.startsWith("/") || target === "_blank") return;
      if (anchor.hasAttribute("download")) return;
      const url = new URL(href, window.location.origin);
      // Même page : rien à charger.
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      )
        return;
      start();
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Le chemin a changé → la navigation est terminée.
  useEffect(() => {
    done();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Nettoyage des timers au démontage.
  useEffect(
    () => () => {
      if (trickleRef.current) clearInterval(trickleRef.current);
      if (hideRef.current) clearTimeout(hideRef.current);
    },
    [],
  );

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]"
      style={{ opacity: visible ? 1 : 0, transition: "opacity 200ms ease" }}
    >
      <div
        className="gradient-primary h-full rounded-r-full"
        style={{
          width: `${width}%`,
          transition: "width 180ms ease",
          boxShadow: "0 0 8px var(--primary)",
        }}
      />
    </div>
  );
}
