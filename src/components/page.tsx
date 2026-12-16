import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WorkoutDataError } from "@/lib/workouts";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main
      className={cn(
        "mx-auto w-full max-w-5xl px-4 pt-8 pb-28 sm:px-6 md:pt-12 md:pb-16",
        className,
      )}
    >
      <div className="animate-rise">{children}</div>
    </main>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-2 font-mono text-xs tracking-widest text-primary uppercase">{eyebrow}</p>
        ) : null}
        <h1 className="text-3xl font-semibold text-balance sm:text-4xl">{title}</h1>
        {description ? <p className="mt-2 max-w-xl text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
    </header>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card p-5 shadow-card sm:p-6", className)}>
      {children}
    </section>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary [&_svg]:size-5">
        {icon}
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

/** Route-level error screen with a retry that re-runs the loader. */
export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const message =
    error instanceof WorkoutDataError
      ? error.message
      : "Something went wrong while loading this page. Please try again.";
  return (
    <Page>
      <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive-soft p-6">
        <h1 className="text-lg font-semibold">This page didn't load</h1>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            onClick={() => {
              void router.invalidate();
              reset();
            }}
          >
            Try again
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Back to Overview</Link>
          </Button>
        </div>
      </div>
    </Page>
  );
}
