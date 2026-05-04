import type { MarksEntry, Student, SubmissionSummary } from "@/backend";
import Layout from "@/components/Layout";
import { MidTypeBadge, StatusBadge } from "@/components/RoleBadge";
import { toast } from "@/components/ToastProvider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import { type MidType, SubmissionStatus } from "@/lib/types";
import { formatDate, formatMidType, truncatePrincipal } from "@/lib/utils";
import { useNavigate } from "@tanstack/react-router";
import {
  CheckCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  XCircle,
} from "lucide-react";
import { Fragment, useCallback, useEffect, useState } from "react";

// ── types ────────────────────────────────────────────────────────────────────

interface SubmissionKey {
  subjectId: bigint;
  midType: MidType;
  section: string;
}

interface ReviewState {
  key: SubmissionKey;
  entries: MarksEntry[];
  students: Student[];
  loading: boolean;
}

interface ApproveLoadingKey {
  subjectId: string;
  midType: MidType;
  section: string;
}

interface AllSubmissionEntry {
  subjectId: bigint;
  subjectName: string;
  section: string;
  midType: MidType;
  totalStudents: bigint;
  submittedBy: { toString(): string };
  status: SubmissionStatus;
  resolvedAt?: bigint;
  resolvedBy?: { toString(): string };
}

// ── helpers ──────────────────────────────────────────────────────────────────

function keyFor(s: SubmissionSummary): string {
  return `${s.subjectId}|${s.midType}|${s.section}`;
}

function fmt(n: bigint): string {
  return String(n);
}

function ApprovalsSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-12 w-full rounded" />
      ))}
    </div>
  );
}

// ── Marks preview table ───────────────────────────────────────────────────────

function MarksPreviewTable({
  entries,
  students,
  loading,
}: {
  entries: MarksEntry[];
  students: Student[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="space-y-1 py-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-8 w-full rounded" />
        ))}
      </div>
    );
  }
  if (!entries.length) {
    return (
      <p className="py-4 text-center text-sm text-muted-foreground">
        No marks entries found for this submission.
      </p>
    );
  }

  const studentMap = new Map(students.map((s) => [String(s.id), s]));

  return (
    <div className="overflow-x-auto rounded border border-border text-xs">
      <table className="w-full min-w-[900px]">
        <thead>
          {/* Top grouped header row */}
          <tr className="bg-muted/60 border-b border-border">
            <th
              rowSpan={2}
              className="px-3 py-1.5 text-left font-semibold text-foreground border-r border-border"
            >
              Roll No
            </th>
            <th
              rowSpan={2}
              className="px-3 py-1.5 text-left font-semibold text-foreground border-r border-border"
            >
              Name
            </th>
            <th
              colSpan={6}
              className="px-3 py-1.5 text-center font-semibold text-foreground border-r border-border"
            >
              QUESTION WISE
            </th>
            <th
              rowSpan={2}
              className="px-3 py-1.5 text-center font-semibold text-foreground border-r border-border"
            >
              DES 30M
            </th>
            <th
              rowSpan={2}
              className="px-3 py-1.5 text-center font-semibold text-foreground border-r border-border"
            >
              DES 15M
            </th>
            <th
              rowSpan={2}
              className="px-3 py-1.5 text-center font-semibold text-foreground border-r border-border"
            >
              SHA 10M
            </th>
            <th
              rowSpan={2}
              className="px-3 py-1.5 text-center font-semibold text-foreground border-r border-border"
            >
              ASG 5M
            </th>
            <th
              rowSpan={2}
              className="px-3 py-1.5 text-center font-semibold text-foreground border-r border-border"
            >
              Total
            </th>
            <th
              rowSpan={2}
              className="px-3 py-1.5 text-center font-semibold text-foreground"
            >
              Status
            </th>
          </tr>
          {/* Q1/Q2/Q3 A/B sub-row */}
          <tr className="bg-muted/40 border-b border-border">
            {["Q1", "Q2", "Q3"].map((q) => (
              <Fragment key={q}>
                <th className="px-2 py-1 text-center font-medium text-muted-foreground border-r border-border">
                  {q} A
                </th>
                <th className="px-2 py-1 text-center font-medium text-muted-foreground border-r border-border">
                  {q} B
                </th>
              </Fragment>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, idx) => {
            const student = studentMap.get(String(entry.studentId));
            const qm = entry.questionMarks;
            const dm = entry.descriptiveMarks;
            const status =
              entry.submissionStatus as unknown as SubmissionStatus;
            return (
              <tr
                key={String(entry.studentId)}
                className={`border-b border-border transition-colors ${
                  idx % 2 === 1 ? "bg-muted/20" : ""
                } hover:bg-primary/5`}
                data-ocid={`approval.preview_row.${idx + 1}`}
              >
                <td className="px-3 py-1.5 font-mono text-foreground border-r border-border">
                  {student?.rollNumber ?? `#${String(entry.studentId)}`}
                </td>
                <td className="px-3 py-1.5 text-foreground border-r border-border max-w-[140px] truncate">
                  {student?.name ?? "—"}
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums border-r border-border">
                  {fmt(qm.q1a)}
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums border-r border-border">
                  {fmt(qm.q1b)}
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums border-r border-border">
                  {fmt(qm.q2a)}
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums border-r border-border">
                  {fmt(qm.q2b)}
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums border-r border-border">
                  {fmt(qm.q3a)}
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums border-r border-border">
                  {fmt(qm.q3b)}
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums border-r border-border">
                  {fmt(dm.des30)}
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums border-r border-border">
                  {fmt(dm.des15)}
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums border-r border-border">
                  {fmt(dm.sha10)}
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums border-r border-border">
                  {fmt(dm.asg5)}
                </td>
                <td className="px-2 py-1.5 text-center font-semibold tabular-nums border-r border-border">
                  {fmt(entry.totalMarks)}
                </td>
                <td className="px-2 py-1.5 text-center">
                  <StatusBadge status={status} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Rejection dialog ─────────────────────────────────────────────────────────

function RejectDialog({
  open,
  onOpenChange,
  submitting,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  submitting: boolean;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");

  function handleSubmit() {
    if (!reason.trim()) return;
    onSubmit(reason.trim());
  }

  function handleOpenChange(v: boolean) {
    if (!v) setReason("");
    onOpenChange(v);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent data-ocid="rejection.dialog" className="max-w-md">
        <DialogHeader>
          <DialogTitle>Reject Submission</DialogTitle>
          <DialogDescription>
            Provide a clear reason so the teacher can revise and resubmit.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-1">
          <Label htmlFor="rejection-reason" className="text-sm font-medium">
            Rejection Reason{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Textarea
            id="rejection-reason"
            placeholder="Describe what needs to be corrected…"
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="resize-none"
            data-ocid="rejection.textarea"
          />
          {reason.trim() === "" && reason.length > 0 && (
            <p
              className="text-xs text-destructive"
              data-ocid="rejection.field_error"
            >
              Reason cannot be empty.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={submitting}
            data-ocid="rejection.cancel_button"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleSubmit}
            disabled={!reason.trim() || submitting}
            data-ocid="rejection.submit_button"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Submitting…
              </>
            ) : (
              "Submit Rejection"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Pending row ───────────────────────────────────────────────────────────────

function PendingRow({
  submission,
  rowIndex,
  onApprove,
  onReject,
  approveKey,
  reviewState,
  onToggleReview,
}: {
  submission: SubmissionSummary;
  rowIndex: number;
  onApprove: (s: SubmissionSummary) => void;
  onReject: (s: SubmissionSummary) => void;
  approveKey: ApproveLoadingKey | null;
  reviewState: ReviewState | null;
  onToggleReview: (s: SubmissionSummary) => void;
}) {
  const isThisApproving =
    approveKey?.subjectId === String(submission.subjectId) &&
    approveKey?.midType === submission.midType &&
    approveKey?.section === submission.section;

  const isReviewOpen =
    reviewState?.key.subjectId === submission.subjectId &&
    reviewState?.key.midType === submission.midType &&
    reviewState?.key.section === submission.section;

  return (
    <>
      <tr
        className="border-b border-border hover:bg-muted/30 transition-colors"
        data-ocid={`approvals.pending.item.${rowIndex}`}
      >
        <td className="px-4 py-3 font-medium text-foreground">
          {submission.subjectName}
        </td>
        <td className="px-4 py-3 text-foreground">{submission.section}</td>
        <td className="px-4 py-3">
          <MidTypeBadge midType={submission.midType} />
        </td>
        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
          {truncatePrincipal(submission.submittedBy.toString())}
        </td>
        <td className="px-4 py-3 text-right tabular-nums text-foreground">
          {String(submission.totalStudents)}
        </td>
        <td className="px-4 py-3 text-muted-foreground text-sm">
          {formatDate(submission.submittedAt)}
        </td>
        <td className="px-4 py-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onToggleReview(submission)}
            className="text-xs gap-1"
            data-ocid={`approvals.review_button.${rowIndex}`}
          >
            Review
            {isReviewOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </Button>
        </td>
      </tr>

      {isReviewOpen && (
        <tr
          className="border-b border-border bg-secondary/30"
          data-ocid={`approvals.review_panel.${rowIndex}`}
        >
          <td colSpan={7} className="px-6 py-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {submission.subjectName} —{" "}
                    {formatMidType(submission.midType)} · Section{" "}
                    {submission.section}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Read-only marks preview · {String(submission.totalStudents)}{" "}
                    students
                  </p>
                </div>
              </div>

              <MarksPreviewTable
                entries={reviewState?.entries ?? []}
                students={reviewState?.students ?? []}
                loading={reviewState?.loading ?? false}
              />

              <div className="flex items-center gap-3 pt-1">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onApprove(submission)}
                  disabled={!!approveKey || isThisApproving}
                  className="gap-1.5"
                  data-ocid={`approvals.approve_button.${rowIndex}`}
                >
                  {isThisApproving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Approving…
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-3.5 w-3.5" />
                      Approve
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => onReject(submission)}
                  disabled={!!approveKey}
                  className="gap-1.5"
                  data-ocid={`approvals.reject_button.${rowIndex}`}
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject
                </Button>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// ── All submissions row ───────────────────────────────────────────────────────

function AllSubmissionRow({
  entry,
  rowIndex,
}: {
  entry: AllSubmissionEntry;
  rowIndex: number;
}) {
  return (
    <tr
      className="border-b border-border hover:bg-muted/30 transition-colors"
      data-ocid={`approvals.all.item.${rowIndex}`}
    >
      <td className="px-4 py-3 font-medium text-foreground">
        {entry.subjectName}
      </td>
      <td className="px-4 py-3 text-foreground">{entry.section}</td>
      <td className="px-4 py-3">
        <MidTypeBadge midType={entry.midType} />
      </td>
      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
        {truncatePrincipal(entry.submittedBy.toString())}
      </td>
      <td className="px-4 py-3 text-right tabular-nums text-foreground">
        {String(entry.totalStudents)}
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={entry.status} />
      </td>
      <td className="px-4 py-3 text-muted-foreground text-sm">
        {entry.resolvedAt ? formatDate(entry.resolvedAt) : "—"}
      </td>
      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
        {entry.resolvedBy
          ? truncatePrincipal(entry.resolvedBy.toString())
          : "—"}
      </td>
    </tr>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ApprovalsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { actor, isFetching } = useBackendActor();

  const [pending, setPending] = useState<SubmissionSummary[]>([]);
  const [allEntries, setAllEntries] = useState<AllSubmissionEntry[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [reviewState, setReviewState] = useState<ReviewState | null>(null);
  const [approveKey, setApproveKey] = useState<ApproveLoadingKey | null>(null);
  const [rejectTarget, setRejectTarget] = useState<SubmissionSummary | null>(
    null,
  );
  const [rejectSubmitting, setRejectSubmitting] = useState(false);

  // Auth guard
  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  const fetchData = useCallback(async () => {
    if (!actor) return;
    setDataLoading(true);
    try {
      const summaries = await actor.getPendingApprovals();
      setPending(summaries);
      setAllEntries((prev) => {
        const pendingKeys = new Set(summaries.map((s) => keyFor(s)));
        const resolved = prev.filter(
          (e) => e.status !== SubmissionStatus.Submitted,
        );
        const submitted: AllSubmissionEntry[] = summaries
          .filter(
            (s) =>
              !resolved.some(
                (r) =>
                  r.subjectId === s.subjectId &&
                  r.midType === s.midType &&
                  r.section === s.section,
              ),
          )
          .map((s) => ({
            subjectId: s.subjectId,
            subjectName: s.subjectName,
            section: s.section,
            midType: s.midType,
            totalStudents: s.totalStudents,
            submittedBy: s.submittedBy,
            status: SubmissionStatus.Submitted,
          }));
        const filtered = resolved.filter(
          (r) => !pendingKeys.has(`${r.subjectId}|${r.midType}|${r.section}`),
        );
        return [...submitted, ...filtered];
      });
    } finally {
      setDataLoading(false);
    }
  }, [actor]);

  useEffect(() => {
    if (!isFetching && actor) fetchData();
  }, [actor, isFetching, fetchData]);

  async function handleToggleReview(s: SubmissionSummary) {
    const sameKey =
      reviewState?.key.subjectId === s.subjectId &&
      reviewState?.key.midType === s.midType &&
      reviewState?.key.section === s.section;

    if (sameKey) {
      setReviewState(null);
      return;
    }

    const key: SubmissionKey = {
      subjectId: s.subjectId,
      midType: s.midType,
      section: s.section,
    };
    setReviewState({ key, entries: [], students: [], loading: true });

    if (actor) {
      try {
        const [entries, students] = await Promise.all([
          actor.getMarksEntries(s.subjectId, s.midType, null, null, s.section),
          actor.getStudents(null, null, s.section),
        ]);
        setReviewState({ key, entries, students, loading: false });
      } catch {
        setReviewState({ key, entries: [], students: [], loading: false });
      }
    }
  }

  async function handleApprove(s: SubmissionSummary) {
    if (!actor) return;
    const loadKey: ApproveLoadingKey = {
      subjectId: String(s.subjectId),
      midType: s.midType,
      section: s.section,
    };
    setApproveKey(loadKey);
    try {
      const result = await actor.approveMarks(
        s.subjectId,
        s.midType,
        s.section,
      );
      if (result.__kind__ === "ok") {
        toast.success("Marks approved and locked");
        setPending((prev) => prev.filter((p) => keyFor(p) !== keyFor(s)));
        setAllEntries((prev) =>
          prev.map((e) =>
            e.subjectId === s.subjectId &&
            e.midType === s.midType &&
            e.section === s.section
              ? { ...e, status: SubmissionStatus.Approved }
              : e,
          ),
        );
        setReviewState(null);
      } else {
        toast.error(result.err ?? "Failed to approve marks");
      }
    } catch {
      toast.error("Unexpected error. Please try again.");
    } finally {
      setApproveKey(null);
    }
  }

  async function handleRejectSubmit(reason: string) {
    if (!actor || !rejectTarget) return;
    setRejectSubmitting(true);
    try {
      const s = rejectTarget;
      const result = await actor.rejectMarks(
        s.subjectId,
        s.midType,
        s.section,
        reason,
      );
      if (result.__kind__ === "ok") {
        toast.success("Marks sent back for revision");
        setPending((prev) => prev.filter((p) => keyFor(p) !== keyFor(s)));
        setAllEntries((prev) =>
          prev.map((e) =>
            e.subjectId === s.subjectId &&
            e.midType === s.midType &&
            e.section === s.section
              ? { ...e, status: SubmissionStatus.Rejected }
              : e,
          ),
        );
        setReviewState(null);
      } else {
        toast.error(result.err ?? "Failed to reject marks");
      }
    } catch {
      toast.error("Unexpected error. Please try again.");
    } finally {
      setRejectSubmitting(false);
      setRejectTarget(null);
    }
  }

  if (authLoading || !user) return <></>;

  return (
    <Layout title="Approvals">
      <div data-ocid="approvals.page" className="space-y-6">
        {/* Page header */}
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl font-semibold font-display text-foreground">
              Approvals
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Review and approve marks submitted by subject teachers.
            </p>
          </div>
          {!dataLoading && pending.length > 0 && (
            <span
              className="ml-2 inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-destructive/10 text-destructive border border-destructive/20"
              data-ocid="approvals.pending_count_badge"
            >
              {pending.length} pending
            </span>
          )}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="pending" data-ocid="approvals.tabs">
          <TabsList className="border border-border bg-muted/30 h-9">
            <TabsTrigger
              value="pending"
              className="text-sm"
              data-ocid="approvals.pending_tab"
            >
              Pending
              {pending.length > 0 && (
                <span className="ml-1.5 text-xs font-medium bg-destructive/15 text-destructive rounded-full px-1.5 py-0.5">
                  {pending.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="all"
              className="text-sm"
              data-ocid="approvals.all_tab"
            >
              All Submissions
            </TabsTrigger>
          </TabsList>

          {/* ── Pending tab ── */}
          <TabsContent value="pending" className="mt-4">
            {dataLoading ? (
              <div className="rounded-lg border border-border bg-card p-4">
                <ApprovalsSkeleton />
              </div>
            ) : pending.length === 0 ? (
              <div
                className="rounded-lg border border-border bg-card px-6 py-16 flex flex-col items-center gap-3 text-center"
                data-ocid="approvals.pending.empty_state"
              >
                <CheckCircle2 className="h-12 w-12 text-accent opacity-70" />
                <div>
                  <p className="font-semibold text-foreground">
                    No pending approvals
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    All submissions have been reviewed. Check back when teachers
                    submit new marks.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-card overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Subject
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Section
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Mid
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Submitted By
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                        Students
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Date
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pending.map((s, idx) => (
                      <PendingRow
                        key={keyFor(s)}
                        submission={s}
                        rowIndex={idx + 1}
                        onApprove={handleApprove}
                        onReject={setRejectTarget}
                        approveKey={approveKey}
                        reviewState={reviewState}
                        onToggleReview={handleToggleReview}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          {/* ── All submissions tab ── */}
          <TabsContent value="all" className="mt-4">
            {dataLoading ? (
              <div className="rounded-lg border border-border bg-card p-4">
                <ApprovalsSkeleton />
              </div>
            ) : allEntries.length === 0 ? (
              <div
                className="rounded-lg border border-border bg-card px-6 py-16 flex flex-col items-center gap-3 text-center"
                data-ocid="approvals.all.empty_state"
              >
                <CheckCircle2 className="h-12 w-12 text-muted-foreground opacity-40" />
                <p className="text-sm text-muted-foreground">
                  No submissions found.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-card overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Subject
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Section
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Mid
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Submitted By
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                        Students
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Resolved At
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Resolved By
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {allEntries.map((e, idx) => (
                      <AllSubmissionRow
                        key={`${e.subjectId}|${e.midType}|${e.section}`}
                        entry={e}
                        rowIndex={idx + 1}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Rejection dialog */}
      <RejectDialog
        open={!!rejectTarget}
        onOpenChange={(v) => {
          if (!v) setRejectTarget(null);
        }}
        submitting={rejectSubmitting}
        onSubmit={handleRejectSubmit}
      />
    </Layout>
  );
}
