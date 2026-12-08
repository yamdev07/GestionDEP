"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { signIn } from "@/auth";
import { newUserNested } from "@/lib/new-account";
import { rateLimit, purgeExpired } from "@/lib/rate-limit";
import { BCRYPT_ROUNDS, passwordSchema } from "@/lib/security";

const registerSchema = z.object({
  name: z.string().trim().max(80).optional(),
  email: z.string().email("Email invalide").transform((e) => e.toLowerCase()),
  password: passwordSchema,
});

/** Adresse IP de l'appelant (derrière le reverse proxy), pour le rate-limit. */
async function clientIp(): Promise<string> {
  const hdrs = await headers();
  return (
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("x-real-ip") ||
    "local"
  );
}

/** Valide une destination de redirection interne (évite les redirections ouvertes). */
function safeInternalPath(raw: string): string {
  return raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
}

export type RegisterState = { error?: string } | undefined;

export async function registerUser(
  _prev: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  // Anti-abus : limite les créations de compte (et donc l'énumération d'emails)
  // à 5 tentatives / 15 min par IP.
  purgeExpired();
  const { allowed, retryAfter } = rateLimit(
    `register:${await clientIp()}`,
    5,
    15 * 60_000,
  );
  if (!allowed) {
    return {
      error: `Trop de tentatives. Réessaie dans ${Math.ceil(retryAfter / 60)} min.`,
    };
  }

  const parsed = registerSchema.safeParse({
    name: formData.get("name") || undefined,
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Un compte existe déjà avec cet email." };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // Modèle freemium : le nouveau compte démarre en Gratuit (bridé). Premium
  // uniquement après un paiement réussi.
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      ...newUserNested(),
    },
  });

  // Connexion automatique puis redirection (le nouveau ne se reconnecte pas).
  const redirectTo = safeInternalPath(String(formData.get("next") ?? ""));
  try {
    await signIn("credentials", { email, password, redirectTo });
  } catch (error) {
    if (error instanceof AuthError) {
      // Compte bien créé, mais la connexion auto a échoué : on renvoie vers /login.
      return { error: "Compte créé. Connecte-toi pour continuer." };
    }
    throw error; // redirection (NEXT_REDIRECT) : on laisse remonter.
  }

  return undefined; // succès (normalement inatteignable : signIn redirige)
}

export type LoginState = { error?: string } | undefined;

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  // Anti-force-brute : 5 tentatives / 5 min par IP + email.
  purgeExpired();
  const hdrs = await headers();
  const ip =
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("x-real-ip") ||
    "local";
  const email = String(formData.get("email") ?? "").toLowerCase();
  const { allowed, retryAfter } = rateLimit(`login:${ip}:${email}`);
  if (!allowed) {
    const minutes = Math.ceil(retryAfter / 60);
    return {
      error: `Trop de tentatives. Réessayez dans ${minutes} min.`,
    };
  }

  // Destination après connexion : on n'accepte qu'un chemin interne.
  const rawNext = String(formData.get("next") ?? "");
  const redirectTo =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Email ou mot de passe incorrect." };
    }
    // signIn lève une redirection en cas de succès : on la laisse remonter.
    throw error;
  }
  return undefined;
}

/** Connexion / inscription via Google (redirige vers Google puis revient). */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const redirectTo = safeInternalPath(String(formData.get("next") ?? ""));
  // signIn redirige (vers Google, puis vers redirectTo) : la redirection remonte.
  await signIn("google", { redirectTo });
}
