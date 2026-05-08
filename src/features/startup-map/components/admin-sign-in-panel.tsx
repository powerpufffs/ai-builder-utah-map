"use client";

import { useMutation } from "@tanstack/react-query";
import { LogOut, Mail, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type AdminSignInPanelProps = {
  isSignedIn: boolean;
  userEmail?: string | undefined;
};

export function AdminSignInPanel({
  isSignedIn,
  userEmail,
}: AdminSignInPanelProps) {
  const [email, setEmail] = useState(userEmail ?? "");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const signInMutation = useMutation({
    mutationFn: async () => {
      const targetEmail = email.trim().toLowerCase();

      if (!targetEmail) {
        throw new Error("Enter an admin email.");
      }

      const result = await authClient.signIn.magicLink({
        callbackURL: "/?view=admin",
        email: targetEmail,
      });

      if (result.error) {
        throw new Error(result.error.message ?? "Could not send sign-in link.");
      }

      return targetEmail;
    },
    onSuccess: (targetEmail) => setSentTo(targetEmail),
  });

  return (
    <div className="grid h-full min-h-[720px] place-items-center bg-[#071015] p-8">
      <div className="w-full max-w-lg border border-white/10 bg-white/[0.035] p-7">
        <div className="flex items-start gap-4">
          <div className="grid size-11 shrink-0 place-items-center border border-[#63d2c6]/50 bg-[#63d2c6]/10 text-[#63d2c6]">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <p className="startup-kicker text-[#63d2c6]">Admin auth</p>
            <h1 className="mt-3 font-heading text-3xl font-semibold uppercase text-white">
              Verify workspace access
            </h1>
            <p className="startup-body mt-4 text-slate-300">
              {isSignedIn
                ? "This account is signed in, but it is not in the Startup State admin workspace."
                : "Use a magic link to enter the review workspace. No passwords, no shared admin secrets."}
            </p>
          </div>
        </div>

        {isSignedIn ? (
          <div className="mt-6 border border-[#ff8a4c]/40 bg-[#ff8a4c]/10 px-4 py-3 font-mono text-xs text-[#ff8a4c]">
            Signed in as {userEmail}. Ask an owner to add this email, or sign
            out and use an authorized account.
          </div>
        ) : (
          <form
            className="mt-7"
            onSubmit={(event) => {
              event.preventDefault();
              signInMutation.mutate();
            }}
          >
            <label className="block">
              <span className="startup-label text-slate-500">Admin email</span>
              <input
                className="mt-2 h-12 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-[#63d2c6]"
                placeholder="you@startupstate.utah.gov"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <button
              className="startup-action-label mt-4 inline-flex h-12 w-full items-center justify-center gap-2 bg-[#f7c948] px-4 text-[#071015] transition hover:bg-[#ffd66e] disabled:opacity-60"
              disabled={signInMutation.isPending}
              type="submit"
            >
              <Mail className="size-4" />
              {signInMutation.isPending ? "Sending" : "Send magic link"}
            </button>
          </form>
        )}

        {sentTo ? (
          <div className="startup-body-compact mt-4 border border-[#63d2c6]/40 bg-[#63d2c6]/10 px-4 py-3 text-[#63d2c6]">
            Sign-in link sent to {sentTo}. In local development, the link is
            also printed in the Next.js server logs.
          </div>
        ) : null}
        {signInMutation.isError ? (
          <div className="startup-body-compact mt-4 border border-[#ff4f45]/40 bg-[#ff4f45]/10 px-4 py-3 text-[#ff4f45]">
            {signInMutation.error.message}
          </div>
        ) : null}

        {isSignedIn ? (
          <button
            className="startup-action-label mt-5 inline-flex h-11 w-full items-center justify-center gap-2 border border-white/10 px-4 text-slate-300 transition hover:border-[#ff8a4c]/60 hover:text-[#ff8a4c]"
            type="button"
            onClick={() => {
              void authClient.signOut({
                fetchOptions: {
                  onSuccess: () => window.location.reload(),
                },
              });
            }}
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        ) : null}
      </div>
    </div>
  );
}
