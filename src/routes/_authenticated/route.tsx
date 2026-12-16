import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { LoadingBlock } from "@/components/spinner";
import { supabase } from "@/integrations/supabase/client";

// Everything under src/routes/_authenticated/ requires a signed-in user.
// The session lives in the browser, so this subtree is client-rendered.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/account" });
    return { user: data.user };
  },
  pendingComponent: () => <LoadingBlock />,
  component: () => <Outlet />,
});
