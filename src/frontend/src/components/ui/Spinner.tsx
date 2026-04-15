import { cn } from "@/lib/utils";

interface SpinnerProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizeClass = {
  sm: "h-4 w-4 border-2",
  md: "h-6 w-6 border-2",
  lg: "h-8 w-8 border-[3px]",
};

export function Spinner({ className, size = "md" }: SpinnerProps) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn(
        "inline-block rounded-full border-primary/30 border-t-primary animate-spin",
        sizeClass[size],
        className,
      )}
    />
  );
}

export function PageSpinner() {
  return (
    <div
      className="flex flex-1 items-center justify-center min-h-[200px]"
      data-ocid="page.loading_state"
    >
      <Spinner size="lg" />
    </div>
  );
}
