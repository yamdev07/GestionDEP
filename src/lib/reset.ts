/** Constantes partagées pour la réinitialisation des données (client + serveur). */

/** Mot à taper pour confirmer la réinitialisation. */
export const RESET_CONFIRM_WORD = "REINITIALISER";

/** Normalise une saisie de confirmation (majuscules, sans accents, sans espaces). */
export function normalizeResetConfirm(v: string): string {
  return v
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}
