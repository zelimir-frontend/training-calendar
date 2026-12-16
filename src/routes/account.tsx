import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LogOut, MailCheck, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Field, invalidProps } from "@/components/field";
import { Page, PageHeader, Panel } from "@/components/page";
import { LoadingBlock, Spinner } from "@/components/spinner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { deleteAccount } from "@/lib/account.functions";
import { formatWorkoutDate } from "@/lib/workouts";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Account — Training Calendar" },
      {
        name: "description",
        content: "Sign in, create an account, sign out or delete your Training Calendar account.",
      },
      { property: "og:title", content: "Account — Training Calendar" },
      {
        property: "og:description",
        content: "Sign in or create an account to start logging your workouts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user, ready } = useAuth();

  return (
    <Page className="max-w-xl">
      <PageHeader
        eyebrow="Account"
        title={ready && user ? "Your account" : "Sign in to Training Calendar"}
        description={
          ready && user
            ? "Manage your sign-in and your data."
            : "Your workouts are saved to your own private account."
        }
      />
      {!ready ? (
        <LoadingBlock label="Checking your session…" />
      ) : user ? (
        <SignedIn />
      ) : (
        <AuthForms />
      )}
    </Page>
  );
}

const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { error: "Email is required" })
    .max(255, { error: "Email must be 255 characters or less" })
    .pipe(z.email({ error: "Enter a valid email address" })),
  password: z
    .string()
    .min(1, { error: "Password is required" })
    .max(72, { error: "Password must be 72 characters or less" }),
});

const signUpSchema = credentialsSchema.extend({
  password: z
    .string()
    .min(8, { error: "Password must be at least 8 characters" })
    .max(72, { error: "Password must be 72 characters or less" }),
});

type Mode = "sign-in" | "sign-up";
type FieldErrors = { email?: string; password?: string };

function friendlyAuthError(message: string, mode: Mode): string {
  const text = message.toLowerCase();
  if (text.includes("invalid login credentials")) return "Wrong email or password.";
  if (text.includes("email not confirmed"))
    return "Please confirm your email first — check your inbox for the confirmation link.";
  if (text.includes("already registered") || text.includes("already been registered"))
    return "An account with this email already exists. Try signing in instead.";
  if (text.includes("rate limit") || text.includes("too many"))
    return "Too many attempts. Please wait a moment and try again.";
  if (text.includes("password")) return message;
  if (text.includes("fetch") || text.includes("network"))
    return "We couldn't reach the server. Check your connection and try again.";
  return mode === "sign-in"
    ? "We couldn't sign you in. Please try again."
    : "We couldn't create your account. Please try again.";
}

function AuthForms() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);

  function switchMode(next: Mode) {
    setMode(next);
    setFieldErrors({});
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = (mode === "sign-in" ? credentialsSchema : signUpSchema).safeParse({
      email,
      password,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if ((key === "email" || key === "password") && !next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);

    try {
      if (mode === "sign-in") {
        const { error } = await supabase.auth.signInWithPassword(parsed.data);
        if (error) {
          setFormError(friendlyAuthError(error.message, mode));
          return;
        }
        toast.success("Signed in");
        await navigate({ to: "/" });
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        ...parsed.data,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) {
        setFormError(friendlyAuthError(error.message, mode));
        return;
      }
      // Supabase hides whether an address is taken: an existing one comes back with no identities.
      if (data.user && data.user.identities?.length === 0) {
        setFormError("An account with this email already exists. Try signing in instead.");
        return;
      }
      if (data.session) {
        toast.success("Account created — you're signed in");
        await navigate({ to: "/" });
      } else {
        setPassword("");
        setConfirmationSentTo(parsed.data.email);
      }
    } catch {
      setFormError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmationSentTo) {
    return (
      <Panel className="text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <MailCheck className="size-5" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold">Check your email</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          We sent a confirmation link to{" "}
          <span className="text-foreground">{confirmationSentTo}</span>. Open it to finish creating
          your account, then sign in here.
        </p>
        <Button
          className="mt-6"
          variant="outline"
          onClick={() => {
            setConfirmationSentTo(null);
            switchMode("sign-in");
          }}
        >
          Back to sign in
        </Button>
      </Panel>
    );
  }

  const isSignIn = mode === "sign-in";

  return (
    <Panel>
      <div
        role="tablist"
        aria-label="Account access"
        className="mb-6 grid grid-cols-2 rounded-lg bg-muted p-1"
      >
        {(
          [
            ["sign-in", "Sign in"],
            ["sign-up", "Create account"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => switchMode(value)}
            className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden aria-selected:bg-background aria-selected:text-foreground"
          >
            {label}
          </button>
        ))}
      </div>

      <form noValidate onSubmit={(event) => void handleSubmit(event)} className="grid gap-5">
        <Field id="email" label="Email" error={fieldErrors.email}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            maxLength={255}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            {...invalidProps("email", fieldErrors.email)}
          />
        </Field>
        <Field
          id="password"
          label="Password"
          error={fieldErrors.password}
          {...(isSignIn ? {} : { hint: "At least 8 characters." })}
        >
          <Input
            id="password"
            type="password"
            autoComplete={isSignIn ? "current-password" : "new-password"}
            maxLength={72}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            {...invalidProps("password", fieldErrors.password)}
          />
        </Field>

        {formError ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive-soft p-3 text-sm"
          >
            {formError}
          </div>
        ) : null}

        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? <Spinner size="sm" label="Please wait…" /> : null}
          {isSignIn ? "Sign in" : "Create account"}
        </Button>
      </form>
    </Panel>
  );
}

function SignedIn() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const removeAccount = useServerFn(deleteAccount);
  const [busy, setBusy] = useState<"sign-out" | "delete" | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function clearSession() {
    await queryClient.cancelQueries();
    queryClient.clear();
    // Local scope: after account deletion the server no longer knows this session.
    await supabase.auth.signOut({ scope: "local" });
    await navigate({ to: "/account", replace: true });
  }

  async function handleSignOut() {
    setBusy("sign-out");
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) await supabase.auth.signOut({ scope: "local" });
      toast.success("Signed out");
      await navigate({ to: "/account", replace: true });
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    setBusy("delete");
    setDeleteError(null);
    try {
      await removeAccount();
      await clearSession();
      toast.success("Your account and workouts were deleted");
    } catch (error) {
      // Only our own server messages are shown; anything else gets a generic one.
      const known = error instanceof Error && /^(We couldn't|Your workouts)/.test(error.message);
      setDeleteError(known ? error.message : "We couldn't delete your account. Please try again.");
      setBusy(null);
    }
  }

  if (!user) return null;

  return (
    <div className="grid gap-6">
      <Panel>
        <h2 className="text-lg font-semibold">Signed in</h2>
        <dl className="mt-4 grid gap-3 text-sm">
          <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
            <dt className="text-muted-foreground">Email</dt>
            <dd className="truncate font-medium">{user.email}</dd>
          </div>
          <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
            <dt className="text-muted-foreground">Member since</dt>
            <dd className="font-medium">{formatWorkoutDate(user.created_at, "MMM d, yyyy")}</dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="outline" disabled={busy !== null} onClick={() => void handleSignOut()}>
            {busy === "sign-out" ? (
              <Spinner size="sm" label="Signing out…" />
            ) : (
              <LogOut aria-hidden="true" />
            )}
            Sign out
          </Button>
          <Button asChild variant="ghost">
            <Link to="/workouts">View my workouts</Link>
          </Button>
        </div>
      </Panel>

      <Panel className="border-destructive/30">
        <h2 className="text-lg font-semibold">Delete account</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Permanently deletes your account together with every workout and exercise you have logged.
          This can't be undone.
        </p>
        <AlertDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            if (busy !== "delete") setDialogOpen(open);
          }}
        >
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="mt-5" disabled={busy !== null}>
              <Trash2 aria-hidden="true" />
              Delete my account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                Your account ({user.email}) and all of your workouts and exercises will be
                permanently deleted, and you will be signed out. This can't be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {deleteError ? (
              <p
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive-soft p-3 text-sm"
              >
                {deleteError}
              </p>
            ) : null}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy === "delete"}>Cancel</AlertDialogCancel>
              <Button
                variant="destructive"
                disabled={busy === "delete"}
                onClick={() => void handleDelete()}
              >
                {busy === "delete" ? <Spinner size="sm" label="Deleting…" /> : null}
                Yes, delete everything
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Panel>
    </div>
  );
}
