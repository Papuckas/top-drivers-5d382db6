ALTER TABLE public.catalog ADD COLUMN IF NOT EXISTS deleted_car_ids jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE OR REPLACE FUNCTION public.filter_deleted_profile_cars() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE removed jsonb;
BEGIN
 SELECT deleted_car_ids INTO removed FROM public.catalog WHERE id = 1;
 removed := COALESCE(removed, '[]'::jsonb);
 NEW.data := jsonb_set(COALESCE(NEW.data, '{}'::jsonb), '{garage}', COALESCE((SELECT jsonb_agg(item) FROM jsonb_array_elements(COALESCE(NEW.data->'garage','[]'::jsonb)) item WHERE NOT removed ? (item->>'carId')), '[]'::jsonb));
 NEW.data := jsonb_set(NEW.data, '{parking}', COALESCE((SELECT jsonb_agg(item) FROM jsonb_array_elements(COALESCE(NEW.data->'parking','[]'::jsonb)) item WHERE NOT removed ? (item->>'carId')), '[]'::jsonb));
 IF EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(NEW.data->'activeRandomScenario'->'rounds', '[]'::jsonb)) r WHERE removed ? (r->>'aiCarId')) THEN NEW.data := jsonb_set(NEW.data, '{activeRandomScenario}', 'null'::jsonb); END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER filter_deleted_profile_cars BEFORE INSERT OR UPDATE OF data ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.filter_deleted_profile_cars();
CREATE OR REPLACE FUNCTION public.remove_catalog_car(car_id text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Iba správca môže odstrániť vozidlo.'; END IF;
 IF car_id IS NULL OR length(trim(car_id)) = 0 THEN RAISE EXCEPTION 'Chýba model vozidla.'; END IF;
 UPDATE public.catalog SET deleted_car_ids = CASE WHEN deleted_car_ids ? car_id THEN deleted_car_ids ELSE deleted_car_ids || jsonb_build_array(car_id) END, custom_cars = COALESCE((SELECT jsonb_agg(c) FROM jsonb_array_elements(custom_cars) c WHERE c->>'id' <> car_id), '[]'::jsonb), car_overrides = car_overrides - car_id, updated_at = now() WHERE id = 1;
 UPDATE public.profiles SET data = jsonb_set(data, '{activeRandomScenario}', 'null'::jsonb), updated_at = now() WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(data->'garage','[]'::jsonb) || COALESCE(data->'parking','[]'::jsonb)) c WHERE c->>'carId' = car_id) OR EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(data->'activeRandomScenario'->'rounds','[]'::jsonb)) r WHERE r->>'aiCarId' = car_id);
END $$;
REVOKE ALL ON FUNCTION public.remove_catalog_car(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.remove_catalog_car(text) TO authenticated, service_role;