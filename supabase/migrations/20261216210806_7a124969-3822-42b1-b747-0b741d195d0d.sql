CREATE TABLE public.workouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 100),
  workout_date date NOT NULL DEFAULT CURRENT_DATE,
  duration_minutes integer NOT NULL CHECK (duration_minutes BETWEEN 1 AND 1440),
  category text NOT NULL CHECK (char_length(category) BETWEEN 1 AND 40),
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.workout_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id uuid NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
  sets integer NOT NULL CHECK (sets BETWEEN 1 AND 100),
  reps integer NOT NULL CHECK (reps BETWEEN 1 AND 1000),
  weight numeric(7,2) NOT NULL DEFAULT 0 CHECK (weight BETWEEN 0 AND 2000),
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX workouts_user_date_idx ON public.workouts (user_id, workout_date DESC, created_at DESC);
CREATE INDEX workout_exercises_workout_idx ON public.workout_exercises (workout_id, position);
CREATE INDEX workout_exercises_user_idx ON public.workout_exercises (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.workouts TO authenticated;
GRANT ALL ON public.workouts TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_exercises TO authenticated;
GRANT ALL ON public.workout_exercises TO service_role;

ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own workouts" ON public.workouts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own workouts" ON public.workouts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own workouts" ON public.workouts
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own workouts" ON public.workouts
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own exercises" ON public.workout_exercises
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can add exercises to their own workouts" ON public.workout_exercises
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id AND w.user_id = auth.uid())
  );
CREATE POLICY "Users can update their own exercises" ON public.workout_exercises
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id AND w.user_id = auth.uid())
  );
CREATE POLICY "Users can delete their own exercises" ON public.workout_exercises
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_workouts_updated_at
  BEFORE UPDATE ON public.workouts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Saves a workout and its exercises in one transaction, as the signed-in user (RLS applies).
CREATE OR REPLACE FUNCTION public.create_workout(
  p_title text,
  p_workout_date date,
  p_duration_minutes integer,
  p_category text,
  p_notes text,
  p_exercises jsonb
) RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;
  IF p_exercises IS NULL OR jsonb_typeof(p_exercises) <> 'array' OR jsonb_array_length(p_exercises) < 1 THEN
    RAISE EXCEPTION 'A workout needs at least one exercise' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(p_exercises) > 50 THEN
    RAISE EXCEPTION 'A workout can have at most 50 exercises' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.workouts (user_id, title, workout_date, duration_minutes, category, notes)
  VALUES (auth.uid(), btrim(p_title), p_workout_date, p_duration_minutes, p_category, COALESCE(btrim(p_notes), ''))
  RETURNING id INTO v_id;

  INSERT INTO public.workout_exercises (workout_id, user_id, name, sets, reps, weight, position)
  SELECT v_id, auth.uid(), btrim(e.value->>'name'), (e.value->>'sets')::integer,
         (e.value->>'reps')::integer, COALESCE((e.value->>'weight')::numeric, 0), (e.ordinality - 1)::integer
  FROM jsonb_array_elements(p_exercises) WITH ORDINALITY AS e(value, ordinality);

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_workout(text, date, integer, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_workout(text, date, integer, text, text, jsonb) TO authenticated;