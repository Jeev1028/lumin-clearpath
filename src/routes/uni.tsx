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
        <main id="main-content" className="mx-auto max-w-5xl px-6 py-20 text-muted-foreground">
          Loading…
        </main>
      </UniShell>
    );
  return user ? <UniDashboard /> : <UniShowcase />;
}
