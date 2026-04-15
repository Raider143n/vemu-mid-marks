import { useActor } from "@caffeineai/core-infrastructure";
import type {
  AnalyticsSummary,
  ClassReport,
  Department,
  DepartmentId,
  MarksEntry,
  MarksEntryInput,
  MidType,
  Result,
  Student,
  StudentId,
  StudentInput,
  StudentMarksView,
  Subject,
  SubjectId,
  SubjectInput,
  SubmissionSummary,
  UserProfile,
  UserRole,
} from "./types";

// Re-export useActor for hooks that need it
export { useActor };

// Typed result extraction helpers
export function unwrapResult<T>(result: {
  __kind__: "ok";
  ok: T;
} | {
  __kind__: "err";
  err: string;
}): { ok: T | null; err: string | null } {
  if (result.__kind__ === "ok") {
    return { ok: result.ok, err: null };
  }
  return { ok: null, err: result.err };
}

// These are typed wrappers that call the actor methods
// Actual calls happen via useActor() in hooks/useQueries.ts
export type {
  AnalyticsSummary,
  ClassReport,
  Department,
  DepartmentId,
  MarksEntry,
  MarksEntryInput,
  MidType,
  Result,
  Student,
  StudentId,
  StudentInput,
  StudentMarksView,
  Subject,
  SubjectId,
  SubjectInput,
  SubmissionSummary,
  UserProfile,
  UserRole,
};
