import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { MidType, SubmissionStatus, UserRole } from "./types";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatMidType(mid: MidType): string {
  return mid === MidType.Mid1 ? "Mid-1" : "Mid-2";
}

export function formatRole(role: UserRole): string {
  switch (role) {
    case UserRole.HOD:
      return "HOD";
    case UserRole.ClassTeacher:
      return "Class Teacher";
    case UserRole.SubjectTeacher:
      return "Subject Teacher";
    case UserRole.Student:
      return "Student";
  }
}

export function formatStatus(status: SubmissionStatus): string {
  switch (status) {
    case SubmissionStatus.Draft:
      return "Draft";
    case SubmissionStatus.Submitted:
      return "Submitted";
    case SubmissionStatus.Approved:
      return "Approved";
    case SubmissionStatus.Rejected:
      return "Rejected";
  }
}

export function computeFinalMark(mid1: number, mid2: number): number {
  const best = Math.max(mid1, mid2);
  const other = Math.min(mid1, mid2);
  return Math.round(0.8 * best + 0.2 * other);
}

export function classifyGrade(mark: number): string {
  if (mark >= 24) return "A+";
  if (mark >= 21) return "A";
  if (mark >= 18) return "B";
  if (mark >= 15) return "C";
  return "F";
}

export function formatDate(timestamp: bigint): string {
  const ms = Number(timestamp / BigInt(1_000_000));
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function truncatePrincipal(principal: string): string {
  if (principal.length <= 12) return principal;
  return `${principal.slice(0, 6)}...${principal.slice(-4)}`;
}
