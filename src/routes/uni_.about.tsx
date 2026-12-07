import { createFileRoute, Link } from "@tanstack/react-router";

import { UniBand, UniError, UniShell, useUniTour } from "@/components/uni/UniShell";
import { LuminWordmark } from "@/components/lumin/LuminMark";

const TITLE = "About — Lumin UNI";
const DESC =
  "What Lumin UNI is, where its facts come from, and what it does not do. A student project, not affiliated with any university.";

export const Route = createFileRoute("/uni_/about")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: UniAbout,
  errorComponent: UniError,
});

const SECTIONS = [
  [
    "What it is",
    "A student project that puts computer science programs at six universities in BC and Ontario side by side, so Grade 11 and 12 students can compare them and keep track of their applications.",
  ],
  [
    "Where the facts come from",
    'Each fact is collected from the university\'s own public pages and links back to the page it came from. Where a second page agrees, it is marked "Checked twice". Otherwise it is marked "Checked once".',
  ],
  [
    "What it does not do",
    "It is not affiliated with any university, it does not predict whether you will get in, and facts can be out of date or wrong. Confirm on the university's page before you apply.",
  ],
  [
    "Your account",
    "Lumin UNI uses your Lumin Account, shared with ClearPath. You only need one account to save programs and get a dashboard. The comparison works without one.",
  ],
] as const;

function UniAbout() {
  const tour = useUniTour();
  return (
    <UniShell>
      <UniBand>
        <div className="mb-6 flex items-center gap-3 opacity-90"><LuminWordmark className="[&_.font-display]:text-sm [&_.text-xs]:hidden" /></div>
        <h1 className="font-display text-4xl font-medium sm:text-5xl">About Lumin UNI</h1>
        <p className="mt-3 max-w-2xl text-primary-foreground/75">
          Compare programs, then keep every deadline in one place.
        </p>
      </UniBand>
      <main id="main-content" className="mx-auto max-w-3xl px-6 pt-10 pb-20">
        <div className="divide-y divide-border">
          {SECTIONS.map(([h, t]) => (
            <section key={h} className="py-6 first:pt-0">
              <h2 className="font-display text-xl font-medium">{h}</h2>
              <p className="mt-2 text-muted-foreground">{t}</p>
            </section>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/uni/compare"
            className="rounded-lg bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:opacity-90"
          >
            Try the comparison
          </Link>
          <button
            type="button"
            onClick={tour.open}
            className="rounded-lg border border-border px-5 py-2.5 font-medium transition-colors hover:bg-secondary"
          >
            Show the guide
          </button>
        </div>
      </main>
    </UniShell>
  );
}
