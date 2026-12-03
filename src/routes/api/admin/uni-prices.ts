import { createFileRoute } from "@tanstack/react-router";

import { getAdminRecord, getCallerEmail, hasCapability } from "@/lib/admin-auth";
import { getAdminClient, requireUser } from "@/lib/api-auth";
import { allowedUrl } from "@/lib/local-gate";
import {
  courseCandidates,
  deadlineCandidates,
  htmlToText,
  priceCandidates,
} from "@/lib/uni-price-candidates";

// The Lumin UNI tables are not in the generated Database types.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

async function requireUniAdmin(request: Request) {
  const auth = await requireUser(request);
  if (!auth) return null;
  const admin = getAdminClient();
  const email = await getCallerEmail(admin, auth.userId);
  const record = await getAdminRecord(admin, auth.userId, email);
  return hasCapability(record, "can_manage_uni") ? (admin as unknown as Db) : null;
}

async function fetchAllowed(raw: string): Promise<string | null> {
  let url = allowedUrl(raw);
  for (let hop = 0; url && hop <= 3; hop++) {
    const res = await fetch(url, {
      redirect: "manual",
      headers: {
        "User-Agent": "LuminUNI-check/1.0 (student project, admin-triggered, one page at a time)",
      },
      signal: AbortSignal.timeout(15_000),
    });
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) {
      url = allowedUrl(new URL(loc, url).toString());
      continue;
    }
    return res.ok ? await res.text() : null;
  }
  return null;
}

export const Route = createFileRoute("/api/admin/uni-prices")({
  server: {
    handlers: {
      // Suggestions for one program: dollar amounts found on its own source pages. Changes nothing.
      GET: async ({ request }) => {
        const db = await requireUniAdmin(request);
        if (!db) return new Response("Forbidden", { status: 403 });
        const q = new URL(request.url).searchParams;
        const id = Number(q.get("programId"));
        const field = q.get("field") ?? "tuition";
        if (!["tuition", "deadline", "courses"].includes(field))
          return new Response("Bad field", { status: 400 });
        if (!Number.isInteger(id)) return new Response("Bad programId", { status: 400 });

        const { data } = await db.from("fact_sources").select("source_url").eq("program_id", id);
        // The page the stored deadline/courses came from is the best place to look first.
        const { data: prog } = await db
          .from("programs")
          .select("deadline_source_url,prerequisites_source_url")
          .eq("id", id)
          .maybeSingle();
        const own: string[] =
          field === "deadline"
            ? [prog?.deadline_source_url]
            : field === "courses"
              ? [prog?.prerequisites_source_url]
              : [];
        const urls: string[] = [
          ...new Set<string>([
            ...own.filter(Boolean).flatMap((u) => u.split(" ; ")),
            ...((data ?? []) as { source_url: string }[]).flatMap((r) => r.source_url.split(" ; ")),
          ]),
        ].slice(0, 4);

        const sources = [];
        for (const url of urls) {
          let html: string | null = null;
          try {
            html = await fetchAllowed(url);
          } catch {
            html = null;
          }
          sources.push({
            url,
            loaded: html !== null,
            candidates: !html
              ? []
              : field === "deadline"
                ? deadlineCandidates(htmlToText(html))
                : field === "courses"
                  ? courseCandidates(htmlToText(html))
                  : priceCandidates(htmlToText(html)).map((c) => ({
                      value: String(c.amount),
                      context: c.context,
                    })),
          });
          await new Promise((r) => setTimeout(r, 1000)); // one request per second
        }
        return Response.json({ sources });
      },

      // Publish a figure the admin has checked.
      POST: async ({ request }) => {
        const db = await requireUniAdmin(request);
        if (!db) return new Response("Forbidden", { status: 403 });
        const b = (await request.json().catch(() => null)) as {
          programId?: number;
          field?: string;
          value?: string;
          sourceUrl?: string;
          note?: string;
          tuition?: number;
          basis?: string;
          includesFees?: boolean;
        } | null;
        if (
          b &&
          Number.isInteger(b.programId) &&
          (b.field === "deadline" || b.field === "courses")
        ) {
          const value = (b.value ?? "").trim();
          if (!allowedUrl(b.sourceUrl ?? ""))
            return new Response("Source must be an official page", { status: 400 });
          const patch =
            b.field === "deadline"
              ? /^20\d{2}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
                ? {
                    application_deadline: value,
                    deadline_note: (b.note ?? "").trim().slice(0, 400) || null,
                    deadline_source_url: b.sourceUrl,
                    deadline_checked: new Date().toISOString().slice(0, 10),
                  }
                : null
              : value.length >= 5 && value.length <= 600
                ? { prerequisites_text: value, prerequisites_source_url: b.sourceUrl }
                : null;
          if (!patch) return new Response("Bad request", { status: 400 });
          const { error } = await db.from("programs").update(patch).eq("id", b.programId);
          return error
            ? new Response("Update failed", { status: 500 })
            : Response.json({ ok: true });
        }
        if (
          !b ||
          !Number.isInteger(b.programId) ||
          typeof b.tuition !== "number" ||
          !(b.tuition >= 1000 && b.tuition <= 60000) ||
          typeof b.basis !== "string" ||
          b.basis.trim().length < 5 ||
          b.basis.length > 400 ||
          typeof b.includesFees !== "boolean"
        ) {
          return new Response("Bad request", { status: 400 });
        }
        const { error } = await db
          .from("programs")
          .update({
            tuition_first_year_cad: b.tuition,
            tuition_basis: b.basis.trim(),
            tuition_includes_fees: b.includesFees,
          })
          .eq("id", b.programId);
        if (error) return new Response("Update failed", { status: 500 });
        return Response.json({ ok: true });
      },
    },
  },
});
