import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/**
 * En-têtes de sécurité appliqués à toutes les réponses. La Content-Security-
 * Policy n'est PAS ici : elle est posée par src/proxy.ts (elle contient un
 * nonce qui change à chaque requête).
 */
const securityHeaders = [
  // Empêche le navigateur de « deviner » un type MIME (anti drive-by).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Anti-clickjacking (doublon moderne : frame-ancestors dans la CSP).
  { key: "X-Frame-Options", value: "DENY" },
  // Ne fuite pas l'URL complète vers les sites tiers.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Coupe les API sensibles du navigateur dont l'app n'a pas besoin.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // HSTS seulement en production (HTTPS) : force HTTPS pendant 2 ans.
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
