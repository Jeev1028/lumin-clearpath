import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { uniDb } from "@/lib/uni-db";
import type { FactCandidate } from "@/lib/uni-price-candidates";

const money = (n: number) =>
  "$" +
  n.toLocaleString("en-CA", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

type Prog = {
  id: number;
  title: string;
  tuition_first_year_cad: string | null;
  tuition_basis: string | null;
  tuition_includes_fees: boolean;
  application_deadline: string | null;
  prerequisites_text: string | null;
  universities: { name: string };
};
type Suggestion = { url: string; loaded: boolean; candidates: FactCandidate[] };
type Field = "tuition" | "deadline" | "courses";
const FIELDS: { id: Field; label: string }[] = [
  { id: "tuition", label: "Tuition" },
  { id: "deadline", label: "Application deadline" },
  { id: "courses", label: "Required courses" },
];

export function UniPricesAdmin() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-uni-programs"],
    queryFn: async () => {
      const { data, error } = await uniDb
        .from("programs")
        .select(
          "id,title,tuition_first_year_cad,tuition_basis,tuition_includes_fees,application_deadline,prerequisites_text,universities(name)",
        )
        .order("id");
      if (error) throw new Error(error.message);
      return data as Prog[];
    },
  });
  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-muted-foreground">
        Find suggestions reads each program&apos;s own source pages and lists amounts, dates or
        requirement sentences from them. They are only suggestions: open the page, confirm the right
        program, student type and year, then publish. Nothing changes until you press Publish.
      </p>
      {(data ?? []).map((p) => (
        <Row
          key={p.id}
          p={p}
          onPublished={() => void qc.invalidateQueries({ queryKey: ["admin-uni-programs"] })}
        />
      ))}
    </div>
  );
}

function Row({ p, onPublished }: { p: Prog; onPublished: () => void }) {
  const { session } = useAuth();
  const headers = { Authorization: `Bearer ${session?.access_token ?? ""}` };
  const [field, setField] = useState<Field>("tuition");
  const [busy, setBusy] = useState(false);
  const [sources, setSources] = useState<Suggestion[] | null>(null);
  const [value, setValue] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [basis, setBasis] = useState(p.tuition_basis ?? "");
  const [fees, setFees] = useState(p.tuition_includes_fees);

  const now =
    field === "tuition"
      ? p.tuition_first_year_cad
        ? money(+p.tuition_first_year_cad)
        : "none"
      : field === "deadline"
        ? (p.application_deadline ?? "none")
        : (p.prerequisites_text ?? "none");

  function pick(f: Field) {
    setField(f);
    setSources(null);
    setValue("");
    setSourceUrl("");
  }

  async function find() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/uni-prices?programId=${p.id}&field=${field}`, {
        headers,
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      setSources(((await res.json()) as { sources: Suggestion[] }).sources);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    const body =
      field === "tuition"
        ? { programId: p.id, tuition: Number(value), basis, includesFees: fees }
        : { programId: p.id, field, value, sourceUrl, note: basis };
    const res = await fetch("/api/admin/uni-prices", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok)
      return void toast.error(
        field === "tuition"
          ? "Not published. Check the amount and that the basis has a few words."
          : "Not published. Pick a suggestion from a source page, or check the format.",
      );
    toast.success(
      `Published ${p.universities.name} ${FIELDS.find((f) => f.id === field)!.label.toLowerCase()}`,
    );
    setValue("");
    onPublished();
  }

  return (
    <section className="rounded-2xl border border-border/70 bg-card/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-medium">
            {p.universities.name}: {p.title}
          </h3>
          <p className="text-sm text-muted-foreground tabular-nums">Published now: {now}</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="What to check"
            value={field}
            onChange={(e) => pick(e.target.value as Field)}
            className="rounded-xl border-2 border-border bg-background/60 px-3 py-1.5 text-sm"
          >
            {FIELDS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void find()}>
            {busy ? "Reading pages…" : "Find suggestions"}
          </Button>
        </div>
      </div>

      {sources?.map((s) => (
        <div key={s.url} className="mt-3 text-sm">
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-4"
          >
            {s.url}
          </a>
          {!s.loaded && (
            <p className="text-muted-foreground">
              Could not load this page (it may need a browser).
            </p>
          )}
          {s.loaded && s.candidates.length === 0 && (
            <p className="text-muted-foreground">Nothing found on this page.</p>
          )}
          <ul className="mt-1 space-y-1">
            {s.candidates.map((c) => (
              <li key={c.value}>
                <button
                  type="button"
                  className="text-left hover:text-accent"
                  onClick={() => {
                    setValue(field === "courses" ? c.value.slice(0, 600) : c.value);
                    setSourceUrl(s.url);
                  }}
                >
                  <b className="tabular-nums">
                    {field === "tuition" ? money(+c.value) : field === "deadline" ? c.value : ""}
                  </b>{" "}
                  <span className="text-muted-foreground">…{c.context}…</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {field === "courses" ? (
        <textarea
          aria-label="Required courses text"
          rows={3}
          maxLength={600}
          placeholder="Pick a suggestion, then trim it to the requirement sentence"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="mt-4 w-full rounded-xl border-2 border-border bg-background/60 px-3 py-2 text-sm"
        />
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-[160px_1fr]">
          <Input
            type={field === "deadline" ? "date" : undefined}
            inputMode={field === "tuition" ? "decimal" : undefined}
            placeholder={field === "tuition" ? "Tuition, e.g. 9290.10" : undefined}
            aria-label={field === "tuition" ? "Tuition" : "Deadline"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Input
            placeholder={
              field === "tuition"
                ? "What it covers, e.g. Domestic, 2026/27, 30 credits at $206.69"
                : "Note for students, e.g. Supplementary application due; confirm your date on OUAC"
            }
            aria-label={field === "tuition" ? "Tuition basis" : "Deadline note"}
            value={basis}
            onChange={(e) => setBasis(e.target.value)}
          />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        {field === "tuition" ? (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={fees} onChange={(e) => setFees(e.target.checked)} />
            Includes fees
          </label>
        ) : (
          <span className="text-xs text-muted-foreground">
            {sourceUrl ? `Source: ${sourceUrl}` : "Pick a suggestion so the source link is saved."}
          </span>
        )}
        <Button
          size="sm"
          disabled={!value || (field !== "tuition" && !sourceUrl)}
          onClick={() => void publish()}
        >
          Publish
        </Button>
      </div>
    </section>
  );
}
