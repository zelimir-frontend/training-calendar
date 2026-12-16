import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Permanently removes the signed-in user's workouts, exercises and account.
 * The caller is identified by the verified bearer token, never by input.
 */
export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    const exercises = await supabaseAdmin.from("workout_exercises").delete().eq("user_id", userId);
    if (exercises.error) {
      console.error("[account] deleting exercises failed:", exercises.error.message);
      throw new Error(
        "We couldn't delete your workout data. Nothing was removed from your account.",
      );
    }

    const workouts = await supabaseAdmin.from("workouts").delete().eq("user_id", userId);
    if (workouts.error) {
      console.error("[account] deleting workouts failed:", workouts.error.message);
      throw new Error("We couldn't delete your workout data. Please try again.");
    }

    const account = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (account.error) {
      console.error("[account] deleting user failed:", account.error.message);
      throw new Error(
        "Your workouts were deleted, but the account could not be removed. Please try again.",
      );
    }

    return { deleted: true };
  });
