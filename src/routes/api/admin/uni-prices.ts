import { createFileRoute } from "@tanstack/react-router";

import { getAdminRecord, getCallerEmail, hasCapability } from "@/lib/admin-auth";
import { getAdminClient, requireUser } from "@/lib/api-auth";
import { allowedUrl } from "@/lib/local-gate";
import { htmlToText, priceCandidates } from "@/lib/uni-price-candidates";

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
        const id = Number(new URL(request.url).searchParams.get("programId"));
        if (!Number.isInteger(id)) return new Response("Bad programId", { status: 400 });

        const { data } = await db.from("fact_sources").select("source_url").eq("program_id", id);
        const urls: string[] = [
          ...new Set<string>(
            ((data ?? []) as { source_url: string }[]).flatMap((r) => r.source_url.split(" ; ")),
          ),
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
            candidates: html ? priceCandidates(htmlToText(html)) : [],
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
          tuition?: number;
          basis?: string;
          includesFees?: boolean;
        } | null;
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
