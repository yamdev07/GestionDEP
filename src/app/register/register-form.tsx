"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerUser, type RegisterState } from "@/lib/actions/auth";
import { Button, Input, Label } from "@/components/ui";
import { PasswordInput } from "@/components/password-input";
import { GoogleButton } from "@/components/google-button";
import { AuthDivider } from "@/components/auth-divider";

export function RegisterForm({ next = null }: { next?: string | null }) {
  const [state, formAction, pending] = useActionState<RegisterState, FormData>(
    registerUser,
    undefined,
  );

  return (
    <div className="space-y-4">
      <GoogleButton label="S'inscrire avec Google" next={next} />
      <AuthDivider />
      <form action={formAction} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <Label htmlFor="name">Nom (optionnel)</Label>
        <Input id="name" name="name" type="text" placeholder="Ton prénom" />
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="toi@exemple.com"
        />
      </div>
      <div>
        <Label htmlFor="password">Mot de passe</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="8 caractères minimum"
        />
      </div>

      {state?.error && (
        <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Création…" : "Créer mon compte"}
      </Button>

      <p className="text-center text-sm text-muted">
        Déjà inscrit ?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Se connecter
        </Link>
      </p>
      </form>
    </div>
  );
}
