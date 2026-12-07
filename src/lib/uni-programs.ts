import { supabase } from "@/integrations/supabase/client";
import type { UniProgramRow } from "@/lib/uni-assistant-prompt";

export type Row = UniProgramRow & {
  id: number;
  application_deadline?: string | null;
  prerequisites_text?: string | null;
};

export const money = (n: number) =>
  "$" + n.toLocaleString("en-CA", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

export async function fetchPrograms(): Promise<Row[]> {
  // The public showcase must fail visibly instead of spinning forever when Supabase is unavailable.
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("UNI data request timed out")), 8000),
  );
  // The uni tables are not in the generated Database types, so query untyped.
  const request = (
    supabase as unknown as {
      from: (t: string) => {
        select: (s: string) => {
          order: (c: string) => Promise<{ data: Row[] | null; error: unknown }>;
        };
      };
    }
  )
    .from("programs")
    .select("*,universities(name,province),fact_sources(source_url,verified,date_accessed)")
    .order("id");
  const { data, error } = await Promise.race([request, timeout]);
  if (error || !data) throw new Error("Could not load programs");
  return data;
}
