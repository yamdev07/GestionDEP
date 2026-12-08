import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Proxy (ex-« middleware », renommé en Next 16) : génère un nonce par requête
 * et pose une Content-Security-Policy stricte fondée sur ce nonce.
 *
 * Next/React attachent automatiquement ce nonce à leurs scripts ; tout autre
 * script (injecté par une faille XSS, une extension malveillante, etc.) est
 * bloqué par le navigateur. C'est la principale défense anti-XSS côté client.
 *
 * Les en-têtes de sécurité « statiques » (HSTS, nosniff, X-Frame-Options…)
 * sont dans next.config.ts ; seule la CSP vit ici, car elle change à chaque
 * requête (nonce).
 */
export function proxy(request: NextRequest) {
  const isDev = process.env.NODE_ENV === "development";
  const nonce = btoa(crypto.randomUUID());

  // style-src 'unsafe-inline' est nécessaire : React pose des styles en ligne
  // (attributs style="…" pour les couleurs de catégories, barres de budget…)
  // qu'un nonce ne couvre pas. Le risque d'injection de style est faible ; le
  // durcissement porte surtout sur script-src (nonce + strict-dynamic).
  const directives = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data:`,
    `font-src 'self'`,
    `connect-src 'self'`,
    `worker-src 'self'`,
    `manifest-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    // Force HTTPS en production. Omis en dev (http://localhost) pour ne pas
    // tenter d'upgrader les assets locaux vers https.
    ...(isDev ? [] : [`upgrade-insecure-requests`]),
  ];
  const csp = directives.join("; ");

  // Next lit la CSP dans les en-têtes de la requête pour en extraire le nonce
  // pendant le rendu serveur ; on la pose donc des deux côtés.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("content-security-policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Toutes les pages, sauf les routes d'API et les fichiers statiques
      // (qui n'ont pas besoin de nonce). On ignore aussi les prefetchs de
      // next/link pour ne pas poser de CSP sur une réponse mise en cache.
      source:
        "/((?!api|_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
