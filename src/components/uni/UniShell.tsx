import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { setAfterLogin } from "@/lib/after-login";

// Lumin UNI's own frame: its own header and nav, a way back to ClearPath, and the .uni-theme look
// (colours and type are defined in one place, styles.css).
export function UniShell({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const nav = [
    { to: "/uni", label: session ? "Dashboard" : "Overview", exact: true },
    { to: "/uni/compare", label: "Compare", exact: false },
    ...(session ? [{ to: "/uni/saved", label: "My applications", exact: false }] : []),
  ] as const;

  return (
    <div className="uni-theme min-h-screen">
      <header className="safe-top sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-6 py-3">
          <Link
            to="/uni"
            className="flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight"
          >
            <UniMark />
            Lumin UNI
          </Link>
          <nav
            aria-label="Lumin UNI"
            className="scroll-x-contain order-last flex w-full items-center gap-1 sm:order-none sm:w-auto"
          >
            {nav.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                activeOptions={{ exact: l.exact }}
                className="shrink-0 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                activeProps={{ className: "bg-secondary text-foreground" }}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link
              to={session ? "/home" : "/"}
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              ← <span className="hidden sm:inline">Lumin </span>ClearPath
            </Link>
            {session ? (
              <button
                type="button"
                onClick={() => void supabase.auth.signOut()}
                className="rounded-md border border-border px-3 py-1.5 font-medium hover:bg-secondary"
              >
                Sign out
              </button>
            ) : (
              <Link
                to="/auth"
                onClick={() => setAfterLogin("/uni")}
                className="rounded-md border border-border px-3.5 py-1.5 font-medium transition-colors hover:bg-secondary"
              >
                Sign in<span className="hidden sm:inline"> or sign up</span>
              </Link>
            )}
          </div>
        </div>
      </header>
      {children}
      <footer className="border-t border-border">
        <p className="mx-auto max-w-5xl px-6 py-6 text-sm text-muted-foreground">
          Lumin UNI is a student project and is not affiliated with any university. It is part of{" "}
          <Link to="/" className="underline underline-offset-4">
            Lumin ClearPath
          </Link>
          , and uses the same account.
        </p>
      </footer>
    </div>
  );
}

// The mark: three published ranges stacked, the same bars the comparison draws.
export function UniMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--primary)" />
      <rect x="6" y="7" width="13" height="4" rx="2" fill="var(--accent)" />
      <rect x="11" y="14" width="15" height="4" rx="2" fill="var(--accent)" />
      <rect x="8" y="21" width="11" height="4" rx="2" fill="var(--accent)" />
    </svg>
  );
}

// The dark page head every Lumin UNI page opens with.
export function UniBand({ children }: { children: ReactNode }) {
  return (
    <section className="bg-primary text-primary-foreground">
      <div className="mx-auto max-w-5xl px-6 py-12 sm:py-16">{children}</div>
    </section>
  );
}

export function UniError() {
  return (
    <UniShell>
      <main className="mx-auto max-w-3xl px-6 py-20">
        <h1 className="font-display text-3xl font-semibold">Lumin UNI hit a problem</h1>
        <p className="mt-3 text-muted-foreground">
          Reload the page to try again. The rest of ClearPath is not affected.
        </p>
      </main>
    </UniShell>
  );
}
