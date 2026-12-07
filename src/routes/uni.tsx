import { createFileRoute } from "@tanstack/react-router";

import { UniDashboard } from "@/components/uni/UniDashboard";
import { UniError, UniShell } from "@/components/uni/UniShell";
import { UniShowcase } from "@/components/uni/UniShowcase";
import { useAuth } from "@/hooks/useAuth";

const TITLE = "Lumin UNI — Compare computer science in BC and Ontario";
const DESC =
  "Compare first-year tuition, degree length and published admission averages for computer science at six universities in BC and Ontario, with a source for every fact. Save programs and track your deadlines.";

export const Route = createFileRoute("/uni")({
  head: () => ({
    links: [{ rel: "icon", href: "/uni-favicon.svg", type: "image/svg+xml" }],
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: UniHome,
  // A crash here must stay on /uni and never take down the rest of the app.
  errorComponent: UniError,
});

// Signed in: your dashboard. Signed out: what Lumin UNI is, and the way in.
function UniHome() {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <UniShell>
        <main id="main-content" aria-busy="true" aria-label="Loading Lumin UNI" className="uni-loading">
          <section className="bg-primary text-primary-foreground">
            <div className="mx-auto grid max-w-5xl items-center gap-12 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="space-y-5">
                <div className="h-3 w-40 rounded-full bg-primary-foreground/15" />
                <div className="h-16 max-w-xl rounded-lg bg-primary-foreground/15 sm:h-24" />
                <div className="h-5 max-w-md rounded-full bg-primary-foreground/10" />
                <div className="h-5 max-w-sm rounded-full bg-primary-foreground/10" />
                <div className="flex gap-3 pt-3">
                  <div className="h-11 w-32 rounded-lg bg-accent/60" />
                  <div className="h-11 w-36 rounded-lg border border-primary-foreground/15" />
                </div>
              </div>
              <div className="h-80 rounded-xl border border-primary-foreground/15 bg-primary-foreground/[0.05]" />
            </div>
          </section>
          <div className="mx-auto max-w-5xl px-6 py-14">
            <div className="grid gap-10 sm:grid-cols-3">
              {[1, 2, 3].map((n) => <div key={n} className="h-32 border-t border-border pt-5" />)}
            </div>
          </div>
        </main>
      </UniShell>
    );
  return user ? <UniDashboard /> : <UniShowcase />;
}
