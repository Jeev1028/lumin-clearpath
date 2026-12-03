-- Records when a published fact about a program changes, so signed-in students can see
-- "what changed" on the programs they saved. Written only by the trigger below.
CREATE TABLE public.uni_program_changes (
  id BIGSERIAL PRIMARY KEY,
  program_id INTEGER NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  field TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX uni_program_changes_program_idx ON public.uni_program_changes (program_id, changed_at DESC);
ALTER TABLE public.uni_program_changes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed-in users read changes" ON public.uni_program_changes
  FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.log_program_changes() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY['tuition_first_year_cad','application_deadline','deadline_note','prerequisites_text','admission_range_text']
  LOOP
    IF to_jsonb(NEW)->>f IS DISTINCT FROM to_jsonb(OLD)->>f THEN
      INSERT INTO public.uni_program_changes (program_id, field, old_value, new_value)
      VALUES (NEW.id, f, to_jsonb(OLD)->>f, to_jsonb(NEW)->>f);
    END IF;
  END LOOP;
  RETURN NEW;
END $$;

CREATE TRIGGER programs_log_changes AFTER UPDATE ON public.programs
  FOR EACH ROW EXECUTE FUNCTION public.log_program_changes();
