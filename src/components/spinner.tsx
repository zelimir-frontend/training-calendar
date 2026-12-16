import { cn } from "@/lib/utils";

type SpinnerProps = {
  label?: string;
  size?: "sm" | "md";
  className?: string;
};

/** Bootstrap's border spinner (styles come from src/styles/bootstrap.scss). */
export function Spinner({ label = "Loading…", size = "md", className }: SpinnerProps) {
  return (
    <span
      role="status"
      className={cn("spinner-border", size === "sm" && "spinner-border-sm", className)}
    >
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Centered spinner with a caption, for a page or section that is loading. */
export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 py-12 text-muted-foreground">
      <Spinner label={label} className="text-primary" />
      <p className="text-sm" aria-hidden="true">
        {label}
      </p>
    </div>
  );
}
