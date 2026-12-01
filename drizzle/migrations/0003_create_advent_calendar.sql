CREATE TABLE public.advent_calendar (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  days jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.advent_calendar TO anon;
GRANT SELECT, INSERT, UPDATE ON public.advent_calendar TO authenticated;
GRANT ALL ON public.advent_calendar TO service_role;

ALTER TABLE public.advent_calendar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "advent public read" ON public.advent_calendar
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "advent admin insert" ON public.advent_calendar
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "advent admin update" ON public.advent_calendar
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

INSERT INTO public.advent_calendar (id) VALUES (1);