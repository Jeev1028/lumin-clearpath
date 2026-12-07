import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { UniShell } from "@/components/uni/UniShell";
import { setAfterLogin } from "@/lib/after-login";
import { fetchPrograms, money } from "@/lib/uni-programs";

const short = (d: string) =>
  new Date(`${d}T00:00`).toLocaleDateString("en-CA", { month: "short", day: "numeric" });

// What a signed-out visitor sees at /uni: what it is, a live slice of the real data, and the way in.
export function UniShowcase() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["uni-programs"],
    queryFn: fetchPrograms,
  });

  return (
    <UniShell>
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full border border-primary-foreground/10" />
        <div className="pointer-events-none absolute right-12 top-24 hidden size-40 rounded-full border border-accent/20 sm:block" />
        <div className="relative mx-auto grid max-w-5xl items-center gap-12 px-6 py-14 sm:py-20 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="mb-5 flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-accent uppercase">
              <span className="h-px w-8 bg-accent" />
              Make the next step clearer
            </p>
            <h1 className="max-w-xl font-display text-5xl leading-[0.98] font-medium tracking-tight sm:text-7xl">
              Find the programs that fit your future.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-8 text-primary-foreground/75">
              Compare computer science at six BC and Ontario universities—tuition, admission ranges,
              deadlines and required courses—with the official page behind every fact.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/auth"
                onClick={() => setAfterLogin("/uni")}
                className="rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-foreground hover:opacity-90"
              >
                Sign in or sign up
              </Link>
              <Link
                to="/uni/compare"
                className="rounded-lg border border-primary-foreground/30 px-5 py-2.5 font-medium hover:bg-primary-foreground/10"
              >
                Try the comparison
              </Link>
            </div>
            <p className="mt-4 text-sm text-primary-foreground/60">
              An account lets you save programs and get a dashboard with what is due next and what
              changed.
            </p>
          </div>

          <div className="rounded-xl border border-primary-foreground/15 bg-primary-foreground/[0.05] p-5 shadow-panel sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-accent uppercase">The live picture</p>
                <h2 className="mt-2 font-display text-xl font-medium">
                  Published averages, as universities state them
                </h2>
              </div>
              <span className="shrink-0 rounded-full border border-primary-foreground/15 px-2.5 py-1 text-xs text-primary-foreground/60">
                6 programs
              </span>
            </div>
            {isLoading && (
              <div className="mt-5 space-y-3" role="status" aria-label="Loading university programs">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="flex items-center gap-4 py-2">
                    <span className="h-4 w-20 animate-pulse rounded-full bg-primary-foreground/10" />
                    <span className="h-2 flex-1 animate-pulse rounded-full bg-primary-foreground/10" />
                    <span className="h-4 w-16 animate-pulse rounded-full bg-primary-foreground/10" />
                  </div>
                ))}
                <span className="sr-only">Loading programs…</span>
              </div>
            )}
            {isError && (
              <p className="mt-4 text-sm text-primary-foreground/80">
                The programs could not be loaded. Reload the page.
              </p>
            )}
            {data && (
              <>
                <ul className="mt-5 divide-y divide-primary-foreground/10">
                  {data.map((p) => {
                    const lo = p.avg_low == null ? null : +p.avg_low;
                    const hi = p.avg_high == null ? null : +p.avg_high;
                    const open = !!p.avg_open_ended;
                    const left = lo == null ? 0 : ((lo - 75) / 25) * 100;
                    const width = lo == null ? 0 : (((open ? 100 : hi!) - lo) / 25) * 100;
                    return (
                      <li
                        key={p.id}
                        className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-x-4 py-3 sm:grid-cols-[6.5rem_1fr_5rem]"
                      >
                        <div>
                          <div className="font-medium">{p.universities.name}</div>
                          <div className="text-xs text-primary-foreground/60 tabular-nums">
                            Apply {p.application_deadline ? short(p.application_deadline) : "n/a"}
                          </div>
                        </div>
                        <div
                          className="relative h-2.5 rounded-full bg-primary-foreground/12"
                          role="img"
                          aria-label={`${p.universities.name}: ${p.admission_range_text ?? "no average published"}`}
                        >
                          {lo == null && (
                            <span className="absolute top-4 text-[11px] text-primary-foreground/60">
                              No range published
                            </span>
                          )}
                          {lo != null && (
                            <div
                              className={
                                "absolute inset-y-0 rounded-full bg-accent " +
                                (open
                                  ? "[mask-image:linear-gradient(90deg,#000_55%,transparent)]"
                                  : "")
                              }
                              style={{ left: `${left}%`, width: `${width}%` }}
                            />
                          )}
                        </div>
                        <div className="text-right text-sm tabular-nums">
                          {p.tuition_first_year_cad ? money(+p.tuition_first_year_cad) : "n/a"}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-1 grid grid-cols-[5.5rem_1fr_4.5rem] gap-x-4 text-xs text-primary-foreground/60 sm:grid-cols-[6.5rem_1fr_5rem]">
                  <span />
                  <span className="relative h-4 tabular-nums">
                    {[75, 85, 95].map((n) => (
                      <span
                        key={n}
                        className="absolute -translate-x-1/2"
                        style={{ left: `${((n - 75) / 25) * 100}%` }}
                      >
                        {n}%
                      </span>
                    ))}
                  </span>
                  <span className="text-right">1st-year tuition</span>
                </div>
              </>
            )}
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-primary-foreground/60">
              <span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full bg-accent" /> Published range</span>
              <span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full bg-accent/40" /> Minimum, no upper limit</span>
              <span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full bg-primary-foreground/20" /> Not published</span>
            </div>
            <p className="mt-3 text-xs text-primary-foreground/60">
              Live from the Lumin UNI database. Every fact links to its source page.
            </p>
          </div>
        </div>
      </section>

      <main id="main-content" className="mx-auto max-w-5xl px-6 pb-20">
        <section aria-label="What you can do" className="grid gap-10 pt-14 sm:grid-cols-3 sm:gap-8">
          {[
            [
              "01 / Compare",
              "Type your average and see it against each university's published range. Filter by province and tuition, and ask the guide a question about the programs.",
              <div key="v" className="relative h-2.5 rounded-full bg-muted">
                <div className="absolute inset-y-0 left-[44%] w-[26%] rounded-full bg-accent" />
                <div className="absolute -top-1.5 -bottom-1.5 left-[58%] w-0.5 bg-primary" />
              </div>,
            ],
            [
              "02 / Track",
              "Save a program, set its stage from interested to decision, and add your own to-dos like a supplemental essay or a reference letter.",
              <div key="v" className="flex items-center gap-1.5" aria-hidden>
                {[1, 1, 1, 0, 0].map((on, i) => (
                  <span
                    key={i}
                    className={"h-2.5 flex-1 rounded-full " + (on ? "bg-accent" : "bg-muted")}
                  />
                ))}
              </div>,
            ],
            [
              "03 / Stay current",
              "Your dashboard lists what is due next. When a saved program's tuition, deadline, courses or average changes, it shows up there.",
              <div
                key="v"
                className="flex items-center gap-2 text-xs text-muted-foreground"
                aria-hidden
              >
                <span className="size-2 rounded-full bg-accent" />
                Tuition changed vs last check
              </div>,
            ],
          ].map(([h, t, v]) => (
            <div key={h as string} className="border-t border-border pt-5">
              <div className="h-4">{v}</div>
              <h2 className="mt-5 font-display text-xl font-medium">{h}</h2>
              <p className="mt-2 text-muted-foreground">{t}</p>
            </div>
          ))}
        </section>

        <section className="mt-16 flex flex-wrap items-center justify-between gap-4 border-y border-border py-8">
          <div>
            <h2 className="font-display text-2xl font-medium">Start with your own average</h2>
            <p className="mt-1 max-w-md text-muted-foreground">
              Try the comparison without an account. Sign up when you want to save a program.
            </p>
          </div>
          <Link
            to="/uni/compare"
            className="rounded-lg bg-primary px-5 py-2.5 font-medium text-primary-foreground transition-colors hover:opacity-90"
          >
            Try the comparison
          </Link>
        </section>

        <p className="mt-8 max-w-2xl rounded-lg border border-border bg-card px-4 py-3 text-sm">
          <b className="font-medium">Read this first.</b> A student collected these facts from each
          university's own website. They can be out of date or wrong. Confirm on the university's
          page before you apply.
        </p>
      </main>
    </UniShell>
  );
}
