import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { UniShell } from "@/components/uni/UniShell";
import { setAfterLogin } from "@/lib/after-login";
import { fetchPrograms, money } from "@/lib/uni-programs";

// What a signed-out visitor sees at /uni: what it is, a live slice of the real data, and the way in.
export function UniShowcase() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["uni-programs"],
    queryFn: fetchPrograms,
  });

  return (
    <UniShell>
      <main id="main-content" className="mx-auto max-w-5xl px-6 pb-20">
        <section className="grid items-center gap-10 pt-14 pb-12 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <h1 className="font-display text-4xl leading-[1.08] font-medium sm:text-5xl">
              Compare computer science at six BC and Ontario universities, then keep every deadline
              in one place
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              Tuition, published admission averages, deadlines and required courses side by side,
              each fact with the university page it came from. Built for Grade 11 and 12 students.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/auth"
                onClick={() => setAfterLogin("/uni")}
                className="rounded-md bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:opacity-90"
              >
                Sign in or sign up
              </Link>
              <Link
                to="/uni/compare"
                className="rounded-md border border-border px-5 py-2.5 font-medium hover:bg-secondary"
              >
                Try the comparison
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              An account lets you save programs and get a dashboard with what is due next and what
              changed.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-card p-5 shadow-panel">
            <h2 className="font-display text-xl font-medium">From the data today</h2>
            {isLoading && <p className="mt-4 text-sm text-muted-foreground">Loading programs…</p>}
            {isError && (
              <p className="mt-4 text-sm text-destructive">
                The programs could not be loaded. Reload the page.
              </p>
            )}
            {data && (
              <div className="scroll-x-contain mt-3">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">
                    First-year tuition, application deadline and published average by university
                  </caption>
                  <thead className="text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        University
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right font-medium">
                        First-year tuition
                      </th>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        Apply by
                      </th>
                      <th scope="col" className="py-2 font-medium">
                        Published average
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((p) => (
                      <tr key={p.id} className="border-t border-border align-top">
                        <th scope="row" className="py-2.5 pr-3 font-medium">
                          {p.universities.name}
                        </th>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {p.tuition_first_year_cad
                            ? money(+p.tuition_first_year_cad)
                            : "Not found"}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3 tabular-nums">
                          {p.application_deadline ?? "Not collected"}
                        </td>
                        <td className="py-2.5 text-muted-foreground">
                          {p.admission_range_text ?? "None published"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Live from the Lumin UNI database. Open a program in the comparison to see its sources
              and the date each fact was checked.
            </p>
          </div>
        </section>

        <section
          aria-label="What you can do"
          className="grid gap-8 border-t border-border pt-10 sm:grid-cols-3"
        >
          {[
            [
              "Compare",
              "Type your average and see it against each university's published range. Filter by province and tuition, and ask the guide a question about the programs.",
            ],
            [
              "Track",
              "Save a program, set its stage from interested to decision, and add your own to-dos like a supplemental essay or a reference letter.",
            ],
            [
              "Stay current",
              "Your dashboard lists what is due next. When a saved program's tuition, deadline, courses or average changes, it shows up there.",
            ],
          ].map(([h, t]) => (
            <div key={h}>
              <h2 className="font-display text-xl font-medium">{h}</h2>
              <p className="mt-2 text-muted-foreground">{t}</p>
            </div>
          ))}
        </section>

        <p className="mt-12 max-w-2xl rounded-md border border-border bg-card px-4 py-3 text-sm">
          <b className="font-medium">Read this first.</b> A student collected these facts from each
          university's own website. They can be out of date or wrong. Confirm on the university's
          page before you apply.
        </p>
      </main>
    </UniShell>
  );
}
