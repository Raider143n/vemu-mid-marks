import { MidType, SubmissionStatus, UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatMidType, formatRole, formatStatus } from "@/lib/utils";
import type { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  className?: string;
  variant?: "default" | "success" | "warning" | "destructive" | "muted";
}

export function Badge({
  children,
  className,
  variant = "default",
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border",
        variant === "default" && "bg-primary/10 text-primary border-primary/20",
        variant === "success" && "bg-accent/10 text-accent border-accent/20",
        variant === "warning" && "bg-chart-5/10 text-chart-5 border-chart-5/20",
        variant === "destructive" &&
          "bg-destructive/10 text-destructive border-destructive/20",
        variant === "muted" && "bg-muted text-muted-foreground border-border",
        className,
      )}
    >
      {children}
    </span>
  );
}

const roleVariant: Record<UserRole, BadgeProps["variant"]> = {
  [UserRole.HOD]: "default",
  [UserRole.ClassTeacher]: "success",
  [UserRole.SubjectTeacher]: "warning",
  [UserRole.Student]: "muted",
};

export function RoleBadge({ role }: { role: UserRole }) {
  return <Badge variant={roleVariant[role]}>{formatRole(role)}</Badge>;
}

const statusVariant: Record<SubmissionStatus, BadgeProps["variant"]> = {
  [SubmissionStatus.Draft]: "muted",
  [SubmissionStatus.Submitted]: "warning",
  [SubmissionStatus.Approved]: "success",
  [SubmissionStatus.Rejected]: "destructive",
};

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  return <Badge variant={statusVariant[status]}>{formatStatus(status)}</Badge>;
}

export function MidTypeBadge({ midType }: { midType: MidType }) {
  return (
    <Badge variant={midType === MidType.Mid1 ? "default" : "warning"}>
      {formatMidType(midType)}
    </Badge>
  );
}
