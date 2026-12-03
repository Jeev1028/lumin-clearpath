import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { SiteHeader } from "@/components/lumin/SiteHeader";
import { useAuth } from "@/hooks/useAuth";
import { STAGES, type StageId, uniDb, urgency, type Urgency } from "@/lib/uni-db";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/uni_/dashboard")({
  head: () => ({ meta: [{ title: "My dashboard — Lumin UNI" }] }),
  component: DashboardPage,
  errorComponent: () => (
    <div className="min-h-screen bg-deep">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-6 py-20">
        <h1 className="font-display text-3xl font-semibold">Your dashboard hit a problem</h1>
        <p className="mt-3 text-muted-foreground">
          Reload the page. The rest of ClearPath is not affected.
        </p>
      </main>
    </div>
  ),
});

type Task = { id: string; title: string; due_date: string | null; done: boolean };
type App = {
  id: string;
  stage: StageId;
  programs: {
    id: number;
    title: string;
    application_deadline: string | null;
    universities: { name: string };
  };
  uni_application_tasks: Task[];
};
type Change = {
  id: number;
  program_id: number;
  field: string;
  old_value: string | null;
  new_value: string | null;
  changed_at: string;
};

const TONE: Record<Urgency, string> = {
  none: "bg-muted/60 text-muted-foreground",
  overdue: "bg-red-500/25 text-red-200",
  urgent: "bg-red-500/25 text-red-200",
  soon: "bg-amber-400/25 text-amber-100",
  ok: "bg-emerald-500/20 text-emerald-200",
};

const FIELD: Record<string, string> = {
  tuition_first_year_cad: "First-year tuition",
  application_deadline: "Application deadline",
  deadline_note: "Deadline note",
  prerequisites_text: "Required courses",
  admission_range_text: "Published average",
};

const showValue = (field: string, v: string | null) =>
  v == null || v === ""
    ? "none"
    : field === "tuition_first_year_cad"
      ? `$${Number(v).toLocaleString("en-CA")}`
      : v;

function when(days: number | null) {
  if (days == null) return "";
  if (days < 0) return `${-days} day${days === -1 ? "" : "s"} ago`;
  if (days === 0) return "today";
  return `in ${days} day${days === 1 ? "" : "s"}`;
}

const SEEN_KEY = (id: string) => `uni-dashboard-seen:${id}`;

function DashboardPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) void navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  // When you last opened this page; changes after it are marked New. Kept for this visit only.
  const [lastSeen] = useState(() => {
    try {
      return (user && localStorage.getItem(SEEN_KEY(user.id))) || "";
    } catch {
      return "";
    }
  });

  const apps = useQuery({
    queryKey: ["uni-dash-apps", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await uniDb
        .from("uni_applications")
        .select(
          "id,stage,programs(id,title,application_deadline,universities(name)),uni_application_tasks(id,title,due_date,done)",
        )
        .order("created_at");
      if (error) throw new Error(error.message);
      return data as App[];
    },
  });

  const ids = (apps.data ?? []).map((a) => a.programs.id);
  const since = new Date(Date.now() - 90 * 86_400_000).toISOString();
  const changes = useQuery({
    queryKey: ["uni-dash-changes", user?.id, ids.join(",")],
    enabled: !!user && ids.length > 0,
    queryFn: async () => {
      const { data, error } = await uniDb
        .from("uni_program_changes")
        .select("id,program_id,field,old_value,new_value,changed_at")
        .in("program_id", ids)
        .gte("changed_at", since)
        .order("changed_at", { ascending: false })
        .limit(30);
      if (error) throw new Error(error.message);
      return data as Change[];
    },
  });

  useEffect(() => {
    if (!user || !apps.isSuccess) return;
    try {
      localStorage.setItem(SEEN_KEY(user.id), new Date().toISOString());
    } catch {
      /* private window: New markers just won't persist */
    }
  }, [user, apps.isSuccess]);

  if (loading || !user) return null;
  const list = apps.data ?? [];
  const count = (...s: StageId[]) => list.filter((a) => s.includes(a.stage)).length;
  const openTasks = list.flatMap((a) => a.uni_application_tasks.filter((t) => !t.done));
  const name = (programId: number) => {
    const p = list.find((a) => a.programs.id === programId)?.programs;
    return p ? `${p.universities.name}: ${p.title}` : "";
  };

  // The next things that need you: deadlines for programs you haven't submitted, and dated to-dos.
  const next = [
    ...list
      .filter(
        (a) => ["interested", "in_progress"].includes(a.stage) && a.programs.application_deadline,
      )
      .map((a) => ({
        key: `d-${a.id}`,
        date: a.programs.application_deadline!,
        label: `${a.programs.universities.name} application deadline`,
      })),
    ...list.flatMap((a) =>
      a.uni_application_tasks
        .filter((t) => !t.done && t.due_date)
        .map((t) => ({
          key: `t-${t.id}`,
          date: t.due_date!,
          label: `${t.title} (${a.programs.universities.name})`,
        })),
    ),
  ]
    .sort((x, y) => (x.date > y.date ? 1 : -1))
    .slice(0, 6);

  const stats: [string, number][] = [
    ["Saved", list.length],
    ["In progress", count("interested", "in_progress")],
    ["Submitted", count("submitted")],
    ["Open to-dos", openTasks.length],
  ];

  return (
    <div className="min-h-screen bg-deep">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-6 pb-20">
        <section className="pt-10 pb-4">
          <h1 className="font-display text-4xl font-semibold sm:text-5xl">My dashboard</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Your saved programs, what is due next, and anything that changed on a program you saved.{" "}
            <Link to="/uni" className="text-accent underline underline-offset-4">
              Compare programs
            </Link>
            {" · "}
            <Link to="/uni/saved" className="text-accent underline underline-offset-4">
              Edit applications and to-dos
            </Link>
          </p>
        </section>

        {apps.isLoading && <p className="text-muted-foreground">Loading…</p>}
        {apps.isError && (
          <p className="text-destructive">Could not load your dashboard. Reload the page.</p>
        )}

        {apps.isSuccess && list.length === 0 && (
          <p className="rounded-2xl border border-border/70 bg-card/70 p-6 text-muted-foreground">
            Nothing saved yet. Open a program on the{" "}
            <Link to="/uni" className="text-accent underline underline-offset-4">
              Lumin UNI page
            </Link>{" "}
            and choose "Save to my applications". Deadlines, to-dos and changes to your programs
            show up here.
          </p>
        )}

        {list.length > 0 && (
          <>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map(([k, v]) => (
                <div key={k} className="rounded-2xl border border-border/70 bg-card/70 p-4">
                  <dt className="text-sm text-muted-foreground">{k}</dt>
                  <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <section
                aria-labelledby="next-h"
                className="rounded-2xl border border-border/70 bg-card/70 p-5"
              >
                <h2 id="next-h" className="font-display text-lg font-semibold">
                  Due next
                </h2>
                {next.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    No dated deadlines or to-dos.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2 text-sm">
                    {next.map((n) => {
                      const u = urgency(n.date);
                      return (
                        <li key={n.key} className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                              TONE[u.level],
                            )}
                          >
                            {n.date}, {when(u.days)}
                          </span>
                          <span>{n.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section
                aria-labelledby="stage-h"
                className="rounded-2xl border border-border/70 bg-card/70 p-5"
              >
                <h2 id="stage-h" className="font-display text-lg font-semibold">
                  Where each program stands
                </h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {list.map((a) => (
                    <li key={a.id} className="flex items-baseline justify-between gap-3">
                      <span>
                        {a.programs.universities.name}: {a.programs.title}
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        {STAGES.find((s) => s.id === a.stage)?.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <section
              aria-labelledby="chg-h"
              className="mt-6 rounded-2xl border border-border/70 bg-card/70 p-5"
            >
              <h2 id="chg-h" className="font-display text-lg font-semibold">
                What changed on your programs
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Updates to tuition, deadlines, required courses and published averages in the last
                90 days.
              </p>
              {changes.isError && (
                <p className="mt-3 text-sm text-destructive">Could not load changes.</p>
              )}
              {changes.isSuccess && (changes.data ?? []).length === 0 && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Nothing has changed on your saved programs.
                </p>
              )}
              <ul className="mt-3 space-y-3 text-sm">
                {(changes.data ?? []).map((c) => (
                  <li key={c.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <b className="font-medium">{FIELD[c.field] ?? c.field}</b>
                      <span className="text-muted-foreground">{name(c.program_id)}</span>
                      {(!lastSeen || c.changed_at > lastSeen) && (
                        <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-semibold text-accent">
                          New
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-muted-foreground">
                      {showValue(c.field, c.old_value)} to {showValue(c.field, c.new_value)}
                      {" · "}
                      {c.changed_at.slice(0, 10)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
