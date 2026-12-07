import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { newUserNested } from "@/lib/new-account";
import { z } from "zod";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Nécessaire en auto-hébergé derrière un reverse proxy (Caddy/Nginx).
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({
          where: { email: email.toLowerCase() },
        });
        if (!user) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name ?? undefined,
        };
      },
    }),
    // Google n'est actif que si les identifiants OAuth sont configurés.
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],
  callbacks: {
    // À la connexion Google : on crée le compte s'il n'existe pas (par email),
    // avec les catégories et le compte par défaut, comme une inscription classique.
    async signIn({ user, account }) {
      if (account?.provider !== "google") return true;
      const email = user.email?.toLowerCase();
      if (!email) return false;

      const existing = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (!existing) {
        await prisma.user.create({
          data: {
            email,
            name: user.name ?? null,
            passwordHash: "", // compte Google : pas de mot de passe (connexion par Google)
            ...newUserNested(),
          },
        });
      }
      return true;
    },
    // On stocke l'id utilisateur (celui de NOTRE base) dans le token JWT...
    async jwt({ token, user, account }) {
      if (account?.provider === "google" && user?.email) {
        // L'id fourni par Google n'est pas le nôtre : on retrouve le compte par email.
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() },
          select: { id: true },
        });
        if (dbUser) token.id = dbUser.id;
      } else if (user) {
        token.id = user.id as string;
      }
      return token;
    },
    // ...puis on le réexpose dans la session côté serveur/client.
    async session({ session, token }) {
      if (token.id && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
});
