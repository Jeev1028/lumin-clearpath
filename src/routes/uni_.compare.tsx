import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { uniDb } from "@/lib/uni-db";
import { useMemo, useState } from "react";

import { UniChat } from "@/components/lumin/UniChat";
import { UniBand, UniError, UniShell } from "@/components/uni/UniShell";
import { setAfterLogin } from "@/lib/after-login";
import { fetchPrograms, money, type Row } from "@/lib/uni-programs";
import { cn } from "@/lib/utils";

const TITLE = "Compare programs — Lumin UNI";
const DESC =
  "Compare first-year tuition, degree length and published admission averages for computer science at six universities in BC and Ontario, with a source for every fact.";

export const Route = createFileRoute("/uni_/compare")({
  head: () => ({
    links: [{ rel: "icon", href: "/uni-favicon.svg", type: "image/svg+xml" }],
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: UniPage,
  // A crash here must stay on /uni and never take down the rest of the app.
  errorComponent: UniError,
});

function SaveButton({ programId }: { programId: number }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: saved, isLoading: savedLoading } = useQuery({
    queryKey: ["uni-saved-ids", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await uniDb.from("uni_applications").select("program_id");
      return new Set(((data as { program_id: number }[]) ?? []).map((r) => r.program_id));
    },
  });
  if (saved?.has(programId))
    return (
      <Link to="/uni" className="inline-block text-sm text-accent underline underline-offset-4">
        Saved, view on my dashboard
      </Link>
    );
  return (
    <button
      type="button"
      className="rounded-xl border-2 border-border px-3 py-1 text-sm font-medium hover:border-accent disabled:cursor-wait disabled:opacity-60"
      disabled={savedLoading}
      onClick={async () => {
        if (!user) {
          setAfterLogin("/uni");
          return void navigate({ to: "/auth", search: { product: "uni" } });
        }
        const { error } = await uniDb
          .from("uni_applications")
          .insert({ user_id: user.id, program_id: programId });
        if (error) return void toast.error(error.message);
        void qc.invalidateQueries({ queryKey: ["uni-saved-ids"] });
        toast.success("Saved to My applications");
      }}
    >
      Save to my applications
    </button>
  );
}

const MIN = 75;
const MAX = 100;
const pct = (v: number) => Math.min(100, Math.max(0, ((v - MIN) / (MAX - MIN)) * 100));
function UniPage() {
  const { session } = useAuth();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["uni-programs"],
    queryFn: fetchPrograms,
    retry: 2,
  });
  const [avg, setAvg] = useState(90);
  const [prov, setProv] = useState<"" | "BC" | "ON">("");
  const [sort, setSort] = useState<"name" | "tuition" | "avg">("name");
  const [tmax, setTmax] = useState(17000);

  const list = useMemo(() => {
    const rows = (data ?? []).filter(
      (p) =>
        (!prov || p.universities.province === prov) &&
        (tmax >= 17000 || (p.tuition_first_year_cad != null && +p.tuition_first_year_cad <= tmax)),
    );
    return rows.sort((x, y) =>
      sort === "tuition"
        ? +(x.tuition_first_year_cad ?? 1e9) - +(y.tuition_first_year_cad ?? 1e9)
        : sort === "avg"
          ? Number(x.avg_low == null) - Number(y.avg_low == null) ||
            +(x.avg_low ?? 0) - +(y.avg_low ?? 0)
          : x.universities.name.localeCompare(y.universities.name),
    );
  }, [data, prov, sort, tmax]);

  return (
    <UniShell>
      {session ? (
        <div className="border-b border-border bg-card/70">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-6">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-accent uppercase">Workspace / Discovery</p>
              <h1 className="mt-1 font-display text-3xl font-medium">Compare programs</h1>
              <p className="mt-1 text-sm text-muted-foreground">Find, shortlist and understand your next applications.</p>
            </div>
            <Link to="/uni" className="hidden rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-secondary sm:inline-flex">Back to dashboard</Link>
          </div>
        </div>
      ) : (
        <UniBand>
          <h1 className="max-w-3xl font-display text-4xl leading-[1.05] font-medium sm:text-6xl">
            Where can your average take you in computer science?
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-primary-foreground/75">
            Six universities in BC and Ontario, side by side: first-year tuition, degree length and
            the admission average each one publishes. Every fact links to the page it came from.
          </p>
        </UniBand>
      )}
      <main id="main-content" className={cn("mx-auto px-6 pb-20", session ? "max-w-6xl pt-6" : "max-w-5xl")}>
        <p className="mt-8 max-w-2xl rounded-xl border border-border bg-card px-4 py-3 text-sm">
          <b className="font-medium">Read this first.</b> A student collected these facts from each
          university's own website. They can be out of date or wrong, and this site is not
          affiliated with any university. Confirm on the university's page before you apply.
        </p>

        {isLoading && (
          <div className="grid gap-3 py-10 sm:grid-cols-2" role="status" aria-label="Loading programs">
            {[1, 2, 3, 4].map((n) => <div key={n} className="h-28 animate-pulse rounded-2xl border border-border bg-card/60" />)}
          </div>
        )}
        {isError && (
          <div className="my-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
            <h2 className="font-display text-xl font-semibold">Programs could not load</h2>
            <p className="mt-1 text-sm text-muted-foreground">Check your connection, then try again. Your account and saved applications are unchanged.</p>
            <button type="button" onClick={() => void refetch()} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Try again</button>
          </div>
        )}

        {data && (
          <>
            <section
              aria-labelledby="ladder-h"
              className="mt-6 rounded-3xl border border-border/70 bg-card/70 p-5 shadow-panel sm:p-7"
            >
              <h2 id="ladder-h" className="font-display text-2xl font-semibold">
                Your average against published ranges
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Universities mostly publish bands such as "low 90s", not exact cutoffs. Each bar is
                our reading of that wording, so treat the edges as soft.
              </p>
              <div className="mt-5 flex flex-wrap items-end gap-4">
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Your average (%)
                  <input
                    type="number"
                    min={60}
                    max={100}
                    step={0.5}
                    value={avg}
                    inputMode="decimal"
                    onChange={(e) => setAvg(Math.min(MAX, Math.max(MIN, +e.target.value || MIN)))}
                    className="w-32 rounded-xl border-2 border-border bg-background/60 px-3 py-1.5 font-display text-2xl font-semibold"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Slide to try a different average
                  <input
                    type="range"
                    min={70}
                    max={100}
                    step={0.5}
                    value={avg}
                    onChange={(e) => setAvg(+e.target.value)}
                    className="w-72 max-w-[80vw] accent-[var(--primary)]"
                  />
                </label>
              </div>

              <div
                className="mt-6 grid grid-cols-[84px_1fr] items-center gap-x-3 sm:grid-cols-[130px_1fr]"
                role="list"
              >
                <div />
                <div className="relative pt-7 text-xs text-muted-foreground" aria-hidden>
                  <div className="flex justify-between">
                    {[75, 80, 85, 90, 95, 100].map((n) => (
                      <span key={n}>{n}%</span>
                    ))}
                  </div>
                  <b
                    className="absolute top-0 -translate-x-1/2 rounded-md bg-primary px-2 py-0.5 text-xs whitespace-nowrap text-primary-foreground transition-[left]"
                    style={{ left: `${pct(avg)}%` }}
                  >
                    You: {avg}%
                  </b>
                </div>
                {data.map((p) => {
                  const none = p.avg_low == null;
                  const lo = +(p.avg_low ?? 0);
                  const hi = +(p.avg_high ?? 0);
                  const inside = !none && avg >= lo && (!!p.avg_open_ended || avg <= hi);
                  const status = none
                    ? "No published range to compare with."
                    : avg < lo
                      ? `Your ${avg}% is below the published range.`
                      : avg > hi && !p.avg_open_ended
                        ? `Your ${avg}% is above the published range.`
                        : `Your ${avg}% is inside the published range.`;
                  return (
                    <div key={p.id} className="contents" role="listitem">
                      <div className="border-t border-border/60 py-3 font-display text-sm font-semibold">
                        {p.universities.name}
                      </div>
                      <div className="relative h-12 border-t border-border/60">
                        {none ? (
                          <div className="absolute inset-x-0 top-3 h-6 overflow-hidden rounded-full bg-muted/60 pl-3 text-xs leading-6 whitespace-nowrap text-muted-foreground">
                            No first-year range published
                          </div>
                        ) : (
                          <div
                            className={cn(
                              "absolute top-3 z-[6] h-6",
                              inside ? "bg-accent" : "bg-muted-foreground/30",
                              p.avg_open_ended
                                ? "rounded-l-full [mask-image:linear-gradient(90deg,#000_55%,transparent)]"
                                : "rounded-full",
                            )}
                            style={{ left: `${pct(lo)}%`, width: `${pct(hi) - pct(lo)}%` }}
                          />
                        )}
                        {!none && (
                          <span
                            className={cn(
                              "absolute top-3 z-10 hidden pl-3 text-xs leading-6 font-medium whitespace-nowrap sm:block",
                              inside ? "text-accent-foreground" : "text-foreground",
                            )}
                            style={{ left: `${pct(lo)}%` }}
                          >
                            {p.admission_range_text}
                          </span>
                        )}
                        <div
                          className="absolute top-0 bottom-0 z-[5] border-l-2 border-primary"
                          style={{ left: `${pct(avg)}%` }}
                        />
                      </div>
                      <div className="col-start-2 pb-2 text-xs text-muted-foreground">
                        {!none && (
                          <b className="text-foreground sm:hidden">{p.admission_range_text}. </b>
                        )}
                        {status}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 max-w-3xl text-xs text-muted-foreground">
                Bar: the published range, bright when your average is inside it. A bar that fades to
                the right is a minimum with no top end. Grey: no first-year range published. Reading
                used: high 80s is 87–89, low 90s is 90–93, mid 90s is 94–96.
              </p>
            </section>

            <section className="mt-8">
              <UniChat average={avg} />
            </section>

            <section aria-labelledby="cmp-h" className="mt-10">
              <h2 id="cmp-h" className="font-display text-2xl font-semibold">
                Compare the programs
              </h2>
              <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4">
                <div>
                  <div className="mb-1 text-sm font-medium" id="prov-l">
                    Province
                  </div>
                  <div
                    role="group"
                    aria-labelledby="prov-l"
                    className="inline-flex overflow-hidden rounded-xl border-2 border-border"
                  >
                    {(
                      [
                        ["", "All"],
                        ["BC", "BC"],
                        ["ON", "Ontario"],
                      ] as const
                    ).map(([v, label]) => (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={prov === v}
                        onClick={() => setProv(v)}
                        className={cn(
                          "px-4 py-2 text-sm font-semibold",
                          prov === v ? "bg-primary text-primary-foreground" : "bg-background/40",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Sort by
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as typeof sort)}
                    className="rounded-xl border-2 border-border bg-background/60 px-3 py-2 text-sm"
                  >
                    <option value="name">University</option>
                    <option value="tuition">First-year tuition, lowest first</option>
                    <option value="avg">Admission average, lowest first</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium">
                  <span>
                    Max tuition: <b>{tmax >= 17000 ? "any" : `$${tmax.toLocaleString()}`}</b>
                  </span>
                  <input
                    type="range"
                    min={6000}
                    max={17000}
                    step={500}
                    value={tmax}
                    onChange={(e) => setTmax(+e.target.value)}
                    className="w-52 accent-[var(--primary)]"
                  />
                </label>
              </div>
              <p className="mt-4 mb-3 text-sm text-muted-foreground" aria-live="polite">
                {list.length
                  ? `${list.length} of ${data.length} programs shown.`
                  : "No program fits those filters. Raise the tuition limit or choose All provinces."}
              </p>
              <div className="space-y-3">
                {list.map((p) => (
                  <ProgramCard key={p.id} p={p} />
                ))}
              </div>
            </section>

            <footer className="mt-12 max-w-3xl text-sm text-muted-foreground">
              Facts are collected one page at a time from each university's public pages, then
              re-checked against a second page where we could. "Checked twice" means two official
              pages agree. "Checked once" means we found it on one page. Tuition is for Canadian
              students for 2026/27, and what it includes differs by university, so read the note
              under each figure. Waterloo information is the property of the University of Waterloo
              (uwaterloo.ca); every program links to its own official page.
            </footer>
          </>
        )}
      </main>
    </UniShell>
  );
}

function ProgramCard({ p }: { p: Row }) {
  const f = p.fact_sources[0];
  const twice = !!f?.verified;
  const srcs = (f?.source_url ?? p.application_url).split(" ; ");
  const host = (u: string) => {
    try {
      return new URL(u).hostname;
    } catch {
      return u;
    }
  };
  return (
    <article className="overflow-hidden rounded-2xl border border-border/70 bg-card/70">
      <div className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="col-span-full sm:col-span-1">
          <h3 className="font-display text-lg leading-tight font-medium">
            {p.universities.name}: {p.title}
          </h3>
          <div className="mt-1 text-sm text-muted-foreground">
            {p.campus ?? "Campus not confirmed"},{" "}
            {p.universities.province === "BC" ? "British Columbia" : "Ontario"}
          </div>
        </div>
        <Stat
          k="First-year tuition"
          note={p.tuition_includes_fees ? "includes fees" : "tuition only"}
        >
          {p.tuition_first_year_cad ? money(+p.tuition_first_year_cad) : "Not found"}
        </Stat>
        <Stat k="Degree length">
          {p.degree_length_years ? `${+p.degree_length_years} years` : "Not found"}
        </Stat>
        <Stat k="Published average">{p.admission_range_text ?? "None"}</Stat>
        <div className="col-span-full grid gap-x-6 gap-y-3 border-t border-border/60 pt-4 sm:grid-cols-[1.5fr_3fr]">
          <div>
            <div className="text-xs text-muted-foreground">Apply by</div>
            <div className="text-base font-medium tabular-nums">
              {p.application_deadline ?? "Not collected yet"}
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Required courses: </span>
            {p.prerequisites_text ?? "not collected yet"}
          </p>
        </div>
        <div className="col-span-full flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <SaveButton programId={p.id} />
          <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <span
              aria-hidden
              className={cn("h-2 w-2 rounded-full", twice ? "bg-emerald-400" : "bg-amber-300")}
            />
            {twice ? "Checked twice" : "Checked once"}
          </span>
        </div>
      </div>
      <details className="group border-t border-border/60">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3 text-sm font-semibold">
          How we know this
          <span aria-hidden className="text-xl leading-none group-open:hidden">
            +
          </span>
          <span aria-hidden className="hidden text-xl leading-none group-open:inline">
            −
          </span>
        </summary>
        <div className="grid gap-5 px-5 pb-5 text-sm sm:grid-cols-2">
          <div>
            <h4 className="font-semibold">Tuition basis</h4>
            <p className="text-muted-foreground">{p.tuition_basis}</p>
          </div>
          <div>
            <h4 className="font-semibold">Admission notes</h4>
            <p className="text-muted-foreground">{p.min_average_note}</p>
          </div>
          <div>
            <h4 className="font-semibold">Sources, checked {f?.date_accessed}</h4>
            <ul className="list-disc pl-5">
              {srcs.map((u) => (
                <li key={u}>
                  <a
                    href={u}
                    rel="noopener noreferrer"
                    className="text-accent underline underline-offset-4"
                  >
                    {host(u)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold">Ready to apply?</h4>
            <a
              href={p.application_url}
              rel="noopener noreferrer"
              className="mt-1 inline-block rounded-xl bg-gradient-lumin px-4 py-2 font-semibold text-primary-foreground"
            >
              Open the university's application page
            </a>
          </div>
        </div>
      </details>
    </article>
  );
}

function Stat({ k, note, children }: { k: string; note?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{k}</div>
      <div className="font-display text-lg font-medium tabular-nums">{children}</div>
      {note && <div className="text-xs text-muted-foreground">{note}</div>}
    </div>
  );
}
