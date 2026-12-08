import { timingSafeEqual } from "crypto";

/**
 * Compare deux secrets en temps constant (évite les attaques par mesure de
 * temps). Retourne false si l'un est vide ou si les longueurs diffèrent.
 */
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  return timingSafeEqual(ab, bb);
}

/**
 * Autorise un appel cron protégé par CRON_SECRET.
 * Le secret doit être fourni dans l'en-tête `Authorization: Bearer <secret>`
 * ou `x-cron-secret`. Il n'est JAMAIS accepté en query string, pour éviter de
 * le laisser fuiter dans les journaux du serveur ou du reverse proxy.
 *
 * @returns 0 si autorisé, 500 si CRON_SECRET n'est pas configuré, 401 sinon.
 */
export function authorizeCron(req: Request): 0 | 401 | 500 {
  const secret = process.env.CRON_SECRET;
  if (!secret) return 500;

  const provided =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    req.headers.get("x-cron-secret") ||
    "";

  return safeEqual(provided, secret) ? 0 : 401;
}
