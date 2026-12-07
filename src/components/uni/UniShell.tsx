import { Link } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { LuminBookMark } from "@/components/lumin/LuminMark";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { setAfterLogin } from "@/lib/after-login";

const TOUR_KEY = "lumin-uni-tour-seen";
const STEPS = [
  [
    "Compare",
    "Type your average to see it against each university's published range. Every fact links to its source.",
  ],
  ["Save", "Sign in to save programs. Set each one's stage from interested to decision."],
  [
    "Track",
    "Add your own to-dos, like an essay or a reference letter, and see what is due next on your dashboard.",
  ],
  [
    "Check the source",
    "Facts can be out of date or wrong. Confirm on the university's page before you apply.",
  ],
] as const;

const TourContext = createContext<{ open: () => void }>({ open: () => {} });
export const useUniTour = () => useContext(TourContext);

// First visit only: four short steps. Reopen anytime from "Guide" in the menu.
function UniTour({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (isOpen) setStep(0);
  }, [isOpen]);
  const last = step === STEPS.length - 1;
  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="uni-theme max-w-md border-border bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-medium">{STEPS[step]![0]}</DialogTitle>
          <DialogDescription>{STEPS[step]![1]}</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-1.5" aria-hidden>
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-accent" : "bg-muted"}`}
            />
          ))}
        </div>
        <DialogFooter className="flex-row items-center justify-between sm:justify-between">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Skip
          </Button>
          <div className="flex gap-2">
            {step > 0 && (
              <Button type="button" variant="outline" size="sm" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            <Button type="button" size="sm" onClick={() => (last ? onClose() : setStep(step + 1))}>
              {last ? "Done" : "Next"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Lumin UNI's own frame: a wordmark row and one rounded menu strip, like ClearPath's, in the .uni-theme look
// (colours and type are defined in one place, styles.css).
export function UniShell({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const [tourOpen, setTourOpen] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(TOUR_KEY)) setTourOpen(true);
    } catch {
      // private mode: skip the first-visit guide
    }
  }, []);
  const closeTour = () => {
    setTourOpen(false);
    try {
      localStorage.setItem(TOUR_KEY, "1");
    } catch {
      // ignore
    }
  };
  const nav = [
    { to: "/uni", label: session ? "Dashboard" : "Overview", exact: true },
    { to: "/uni/compare", label: "Compare", exact: false },
    ...(session ? [{ to: "/uni/saved", label: "My applications", exact: false }] : []),
    { to: "/uni/how-it-works", label: "How it works", exact: false },
    { to: "/uni/about", label: "About", exact: false },
  ] as const;

  return (
    <TourContext.Provider value={{ open: () => setTourOpen(true) }}>
      <div className="uni-theme min-h-screen">
        <header className="safe-top sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur">
          <div className="mx-auto max-w-5xl px-6 py-3">
            <div className="flex items-center justify-between gap-3">
              <Link
                to="/uni"
                className="flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight"
              >
                <UniMark className="h-9 w-9" />
                <span>
                  <span className="block leading-none">Lumin UNI</span>
                  <span className="mt-1 hidden text-[9px] font-sans font-semibold tracking-[0.18em] text-muted-foreground uppercase sm:block">
                    Find your next step
                  </span>
                </span>
              </Link>
              <div className="flex items-center gap-3 text-sm">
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
                    className="rounded-full border border-border px-3.5 py-1.5 font-medium transition-colors hover:bg-secondary"
                  >
                    Sign out
                  </button>
                ) : (
                  <Link
                    to="/auth?product=uni"
                    onClick={() => setAfterLogin("/uni")}
                    className="rounded-full border border-border px-3.5 py-1.5 font-medium transition-colors hover:bg-secondary"
                  >
                    Sign in<span className="hidden sm:inline"> or sign up</span>
                  </Link>
                )}
              </div>
            </div>
            <nav
              aria-label="Lumin UNI"
              className="scroll-x-contain mt-3 flex items-center gap-1 rounded-full border border-border bg-card p-1"
            >
              {nav.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  activeOptions={{ exact: l.exact }}
                  className="shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                  activeProps={{ className: "bg-secondary text-foreground" }}
                >
                  {l.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => setTourOpen(true)}
                className="shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Guide
              </button>
            </nav>
          </div>
        </header>
        {children}
        <footer className="border-t border-border">
          <p className="mx-auto max-w-5xl px-6 py-6 text-sm text-muted-foreground">
            Lumin UNI is a student project and is not affiliated with any university. It is part of{" "}
            <Link to="/" className="underline underline-offset-4">
              Lumin ClearPath
            </Link>
            , and uses your Lumin Account.
          </p>
        </footer>
        <UniTour isOpen={tourOpen} onClose={closeTour} />
      </div>
    </TourContext.Provider>
  );
}

// The mark: three published ranges stacked, the same bars the comparison draws.
export function UniMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <filter id="uni-mark-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.4" result="blur" />
          <feFlood floodColor="var(--accent)" floodOpacity=".55" />
          <feComposite in2="blur" operator="in" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width="32" height="32" rx="10" fill="var(--primary)" />
      {/* A cap and an open-book fold share one silhouette; the amber center is Lumin's light. */}
      <path
        d="M4.5 13.5 16 6l11.5 7.5L16 21 4.5 13.5Z"
        fill="none"
        stroke="var(--background)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8 16.1v5.2L16 27l8-5.7v-5.2M16 21v6"
        fill="none"
        stroke="var(--background)"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="m16 9.2.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z"
        fill="var(--accent)"
        filter="url(#uni-mark-glow)"
      />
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
