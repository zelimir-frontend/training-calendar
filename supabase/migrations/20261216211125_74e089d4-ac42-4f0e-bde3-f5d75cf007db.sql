ALTER POLICY "Users can view their own workouts" ON public.workouts USING ((select auth.uid()) = user_id);
ALTER POLICY "Users can create their own workouts" ON public.workouts WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Users can update their own workouts" ON public.workouts USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Users can delete their own workouts" ON public.workouts USING ((select auth.uid()) = user_id);

ALTER POLICY "Users can view their own exercises" ON public.workout_exercises USING ((select auth.uid()) = user_id);
ALTER POLICY "Users can add exercises to their own workouts" ON public.workout_exercises WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id AND w.user_id = (select auth.uid()))
);
ALTER POLICY "Users can update their own exercises" ON public.workout_exercises USING ((select auth.uid()) = user_id) WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id AND w.user_id = (select auth.uid()))
);
ALTER POLICY "Users can delete their own exercises" ON public.workout_exercises USING ((select auth.uid()) = user_id);