<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Workout data is read and written from the browser with the Supabase client under RLS (`src/lib/workouts.ts`); only work that needs the service role, such as account deletion, goes in a server function. Why: RLS already scopes every row to its owner.
- A workout and its exercises are saved through the `create_workout` database function, never as separate inserts. Why: one transaction, so no half-saved workouts.
- Signed-in pages live under `src/routes/_authenticated/`; the gate redirects to `/account`, which is the sign-in page. Why: the spec has no separate auth page.
- `src/hooks/use-auth.tsx` holds the only `onAuthStateChange` listener; components read `useAuth()`. Why: a second listener thrashes the router and cache.
- Bootstrap is imported partial by partial in `src/styles/bootstrap.scss` (currently spinners only), never as the full bundle. Why: its base styles conflict with Tailwind.
- Loading states use `Spinner` / `LoadingBlock` from `src/components/spinner.tsx` (Bootstrap's spinner).
