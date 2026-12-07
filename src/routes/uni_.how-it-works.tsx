import { createFileRoute, Link } from "@tanstack/react-router";

import { UniBand, UniError, UniShell } from "@/components/uni/UniShell";
import { LuminWordmark } from "@/components/lumin/LuminMark";

const TITLE = "How it works — Lumin UNI";
const DESC =
  "How Lumin UNI collects, checks and shows facts about computer science programs at six universities in BC and Ontario, and how to use it.";

export const Route = createFileRoute("/uni_/how-it-works")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: HowItWorks,
  errorComponent: UniError,
});

const STEPS: [string, string][] = [
  [
    "Only official pages",
    "Every fact comes from the university's own public pages: tuition, degree length, the average it publishes, the application deadline and the required courses. Guides like OUInfo and EducationPlannerBC help find programs, but their content is not copied.",
  ],
  [
    "Read by hand, with a source",
    "A student read each page in a browser and wrote the fact in their own words. Each fact is stored with the link to its page, the sentence it came from and the date it was read. Sites' terms of use were read first, so the site states facts and links back instead of copying text.",
  ],
  [
    "Checked a second time",
    'Where a second official page agrees, the fact is marked "Checked twice". If only one page was found, it is marked "Checked once". Re-checking has already caught wrong dates and a mixed-up campus, which were fixed.',
  ],
  [
    "Re-checked every week",
    "An automatic job reads each source page every Monday and looks for each stored fact. It never edits the data. If a page no longer says what we stored, a person looks at it and updates the fact.",
  ],
];

const USE: [string, string][] = [
  [
    "Compare your average",
    "Type your average on the Compare page. Each university draws the range it publishes as a bar. The bar is bright when your average is inside it. A bar that fades to the right is a minimum with no top end.",
  ],
  [
    "Read the ranges carefully",
    'Universities publish bands such as "low 90s", not exact cutoffs. We read high 80s as 87 to 89, low 90s as 90 to 93 and mid 90s as 94 to 96. Treat the edges as soft. UBC publishes no first-year range, so it has no bar.',
  ],
  [
    'Open "How we know this"',
    "Every card lists its sources with links and says whether each fact was checked once or twice. Tuition says whether fees are included.",
  ],
  [
    "Ask the guide",
    "The guide answers only from the facts on the page. It says when something was not found and never predicts whether you will get in.",
  ],
  [
    "Save and track",
    "With an account, save a program and move it through Interested, In progress, Submitted, Accepted, Waitlisted or Rejected. Add your own to-dos with due dates.",
  ],
  [
    "Stay current",
    "Your dashboard shows what is due next and what changed on a program you saved. Deadlines that are close also show in the bell, the same one ClearPath uses.",
  ],
];

const LIMITS = [
  "Six programs at six universities, computer science only.",
  "Facts can be out of date or wrong. Confirm on the university's page before you apply.",
  "Published averages are bands from past years, not cutoffs or promises.",
  "Required courses are shown as published. They are not matched to your own marks.",
  "This site is a student project and is not affiliated with any university.",
];

function List({ items }: { items: [string, string][] }) {
  return (
    <ol className="divide-y divide-border">
      {items.map(([h, t], i) => (
        <li key={h} className="grid gap-x-6 gap-y-1 py-6 first:pt-0 sm:grid-cols-[2rem_1fr]">
          <span className="font-display text-xl text-muted-foreground tabular-nums">{i + 1}</span>
          <div>
            <h3 className="font-display text-xl font-medium">{h}</h3>
            <p className="mt-2 text-muted-foreground">{t}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function HowItWorks() {
  return (
    <UniShell>
      <UniBand>
        <div className="mb-6 flex items-center gap-3 opacity-90"><LuminWordmark className="[&_.font-display]:text-sm [&_.text-xs]:hidden" /></div>
        <h1 className="font-display text-4xl font-medium sm:text-5xl">How Lumin UNI works</h1>
        <p className="mt-3 max-w-2xl text-primary-foreground/75">
          Where the facts come from, how they are checked, and how to use them.
        </p>
      </UniBand>
      <main id="main-content" className="mx-auto max-w-3xl px-6 pt-10 pb-20">
        <h2 className="font-display text-2xl font-medium">Where the facts come from</h2>
        <div className="mt-6">
          <List items={STEPS} />
        </div>

        <h2 className="mt-14 font-display text-2xl font-medium">Using it</h2>
        <div className="mt-6">
          <List items={USE} />
        </div>

        <h2 className="mt-14 font-display text-2xl font-medium">What it does not do</h2>
        <ul className="mt-4 space-y-2 text-muted-foreground">
          {LIMITS.map((l) => (
            <li key={l} className="flex gap-3">
              <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
              {l}
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            to="/uni/compare"
            className="rounded-lg bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:opacity-90"
          >
            Try the comparison
          </Link>
          <Link
            to="/uni/about"
            className="rounded-lg border border-border px-5 py-2.5 font-medium transition-colors hover:bg-secondary"
          >
            About
          </Link>
        </div>
      </main>
    </UniShell>
  );
}
