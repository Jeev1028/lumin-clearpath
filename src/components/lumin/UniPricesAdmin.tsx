import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { uniDb } from "@/lib/uni-db";
import type { PriceCandidate } from "@/lib/uni-price-candidates";

const money = (n: number) =>
  "$" + n.toLocaleString("en-CA", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

type Prog = {
  id: number;
  title: string;
  tuition_first_year_cad: string | null;
  tuition_basis: string | null;
  tuition_includes_fees: boolean;
  universities: { name: string };
};
type Suggestion = { url: string; loaded: boolean; candidates: PriceCandidate[] };

export function UniPricesAdmin() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-uni-programs"],
    queryFn: async () => {
      const { data, error } = await uniDb
        .from("programs")
        .select(
          "id,title,tuition_first_year_cad,tuition_basis,tuition_includes_fees,universities(name)",
        )
        .order("id");
      if (error) throw new Error(error.message);
      return data as Prog[];
    },
  });
  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-muted-foreground">
        Find suggestions reads each program&apos;s own source pages and lists dollar amounts near
        words like tuition. They are only suggestions: confirm the right row, student type and year
        on the page, write what the figure covers, then publish. Nothing changes until you press
        Publish.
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
  const [busy, setBusy] = useState(false);
  const [sources, setSources] = useState<Suggestion[] | null>(null);
  const [amount, setAmount] = useState("");
  const [basis, setBasis] = useState(p.tuition_basis ?? "");
  const [fees, setFees] = useState(p.tuition_includes_fees);

  async function find() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/uni-prices?programId=${p.id}`, { headers });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      setSources(((await res.json()) as { sources: Suggestion[] }).sources);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    const tuition = Number(amount);
    if (!(tuition >= 1000)) return void toast.error("Enter the tuition as a number, like 9290.10");
    const res = await fetch("/api/admin/uni-prices", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ programId: p.id, tuition, basis, includesFees: fees }),
    });
    if (!res.ok)
      return void toast.error(
        "Not published. Check the amount and that the basis has a few words.",
      );
    toast.success(`Published ${p.universities.name} tuition`);
    setAmount("");
    onPublished();
  }

  return (
    <section className="rounded-2xl border border-border/70 bg-card/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-medium">
            {p.universities.name}: {p.title}
          </h3>
          <p className="text-sm text-muted-foreground tabular-nums">
            Published now: {p.tuition_first_year_cad ? money(+p.tuition_first_year_cad) : "none"}
          </p>
        </div>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void find()}>
          {busy ? "Reading pages…" : "Find suggestions"}
        </Button>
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
            <p className="text-muted-foreground">No tuition-like amounts found.</p>
          )}
          <ul className="mt-1 space-y-1">
            {s.candidates.map((c) => (
              <li key={c.amount}>
                <button
                  type="button"
                  className="text-left hover:text-accent"
                  onClick={() => setAmount(String(c.amount))}
                >
                  <b className="tabular-nums">{money(c.amount)}</b>{" "}
                  <span className="text-muted-foreground">…{c.context}…</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div className="mt-4 grid gap-3 sm:grid-cols-[160px_1fr]">
        <Input
          inputMode="decimal"
          placeholder="Tuition, e.g. 9290.10"
          aria-label={`Tuition for ${p.universities.name}`}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input
          placeholder="What it covers, e.g. Domestic, 2026/27, 30 credits at $206.69"
          aria-label="Tuition basis"
          value={basis}
          onChange={(e) => setBasis(e.target.value)}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={fees} onChange={(e) => setFees(e.target.checked)} />
          Includes fees
        </label>
        <Button size="sm" disabled={!amount} onClick={() => void publish()}>
          Publish
        </Button>
      </div>
    </section>
  );
}
