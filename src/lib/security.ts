import { z } from "zod";

/**
 * Paramètres de sécurité des mots de passe, centralisés pour rester cohérents
 * entre l'inscription, le changement de mot de passe et le reset par l'admin.
 */

/** Coût bcrypt (2^12 itérations) : bon compromis sécurité / latence. */
export const BCRYPT_ROUNDS = 12;

/** Longueur minimale d'un mot de passe à la création / au changement. */
export const PASSWORD_MIN = 8;

/** Schéma Zod d'un nouveau mot de passe (création, changement, reset admin). */
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `${PASSWORD_MIN} caractères minimum`);
