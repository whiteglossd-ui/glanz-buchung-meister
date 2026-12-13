import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { authClient, authEnabled, signInWithGoogle } from "@/lib/auth/client";
import { emailAndPasswordEnabled } from "@/lib/auth/email-password";
import { BrandMark } from "@/components/media";
import { Button, Field, inputClass } from "@/components/ui";
import { site } from "@/data/site";
import "../styles/operations.css";

export const Route = createFileRoute("/login")({
  component: Login,
  head: () => ({
    meta: [
      { title: `Anmeldung Betrieb | ${site.name}` },
      { name: "description", content: "Anmeldung für den Inhaber und freigeschaltete Mitarbeiter von White-Gloss Detailing." },
      { name: "robots", content: "noindex,nofollow" },
    ],
    links: [{ rel: "canonical", href: `${site.origin}/login` }],
  }),
});

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onEmail(e: FormEvent) {
    e.preventDefault();
    setError("");
    setPending(true);
    try {
      const { error: err } = await authClient.signIn.email({
        email,
        password,
        callbackURL: "/admin",
      });
      if (err) {
        setError("Anmeldung fehlgeschlagen. Prüfe deine E-Mail-Adresse und dein Passwort.");
        setPending(false);
        return;
      }
      window.location.href = "/admin";
    } catch {
      setError("Anmeldung zurzeit nicht möglich. Bitte versuche es später erneut.");
      setPending(false);
    }
  }

  async function onGoogle() {
    setError("");
    setPending(true);
    try {
      await signInWithGoogle({ callbackURL: "/admin", errorCallbackURL: "/login" });
    } catch {
      setError("Google-Anmeldung fehlgeschlagen. Verwende ein freigeschaltetes Konto und versuche es erneut.");
      setPending(false);
    }
  }

  return (
    <main id="main-content" className="wg-operations grid min-h-dvh place-items-center px-4 py-16" tabIndex={-1}>
      <div className="wg-signin w-full space-y-6">
        <div>
          <BrandMark variant="auth" />
          <h1 className="mt-5 font-display text-4xl">Betrieb</h1>
          <p className="mt-2 text-sm text-muted">
            Anmeldung nur für den Inhaber und beauftragte Mitarbeiter. Google ist nur für
            Adressen @white-gloss.de und ausdrücklich freigeschaltete Postfächer zugelassen.
          </p>
        </div>
        {authEnabled ? (
          <>
            <button
              type="button"
              onClick={onGoogle}
              disabled={pending}
              className="w-full min-h-11 rounded-full border border-line px-4 text-sm hover:bg-elevated disabled:opacity-50"
            >
              Weiter mit Google
            </button>
            {error ? (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
            {emailAndPasswordEnabled ? (
              <form onSubmit={onEmail} className="space-y-3 border-t border-line pt-5">
                <p className="text-xs text-subtle">
                  Oder mit E-Mail und Passwort.
                </p>
                <Field id="email" label="E-Mail">
                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    className={inputClass}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </Field>
                <Field id="password" label="Passwort">
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    className={inputClass}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                </Field>
                <Button type="submit" className="w-full" disabled={pending}>
                  Mit E-Mail anmelden
                </Button>
              </form>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-muted">Anmeldung ist deaktiviert.</p>
        )}
        <Link to="/" className="inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4 hover:text-fg">
          Zur Website
        </Link>
      </div>
    </main>
  );
}
