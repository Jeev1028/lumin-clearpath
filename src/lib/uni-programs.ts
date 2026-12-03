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
  // The uni tables are not in the generated Database types, so query untyped.
  const { data, error } = await (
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
  if (error || !data) throw new Error("Could not load programs");
  return data;
}
