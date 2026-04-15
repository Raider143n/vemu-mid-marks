import Layout from "@/components/Layout";
import { StatusBadge } from "@/components/RoleBadge";
import { PageSpinner } from "@/components/ui/Spinner";
import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import {
  type FinalMarks,
  type MarksEntry,
  type StudentMarksView,
  SubmissionStatus,
  UserRole,
} from "@/lib/types";
import { classifyGrade, computeFinalMark, formatMidType } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Info,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { useEffect } from "react";

// --- Grade badge -------------------------------------------------------

type GradeStyle = { bg: string; text: string; border: string };

const gradeConfig: Record<string, GradeStyle> = {
  "A+": {
    bg: "bg-accent/10",
    text: "text-accent",
    border: "border-accent/30",
  },
  A: {
    bg: "bg-primary/10",
    text: "text-primary",
    border: "border-primary/30",
  },
  B: {
    bg: "bg-chart-5/10",
    text: "text-chart-5",
    border: "border-chart-5/30",
  },
  C: {
    bg: "bg-chart-3/10",
    text: "text-chart-3",
    border: "border-chart-3/30",
  },
  F: {
    bg: "bg-destructive/10",
    text: "text-destructive",
    border: "border-destructive/30",
  },
};

function GradeBadge({ grade }: { grade: string }) {
  const cfg = gradeConfig[grade] ?? gradeConfig.F;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {grade}
    </span>
  );
}

// --- Marks value cell --------------------------------------------------

function MarksCell({
  value,
  max,
  label,
}: {
  value: bigint;
  max: number;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center min-w-[56px]">
      <span className="text-xs text-muted-foreground mb-0.5">{label}</span>
      <span className="font-semibold text-foreground text-sm">
        {Number(value)}
        <span className="text-muted-foreground font-normal text-xs">
          /{max}
        </span>
      </span>
    </div>
  );
}

// --- Mid row (approved) ------------------------------------------------

function ApprovedMidRow({ entry }: { entry: MarksEntry }) {
  return (
    <div className="flex flex-wrap items-center gap-3 sm:gap-5 py-3 px-4 bg-background rounded border border-border">
      <span className="text-sm font-medium text-foreground w-14 shrink-0">
        {formatMidType(entry.midType)}
      </span>
      <div className="flex items-center gap-4 sm:gap-6 flex-1 flex-wrap">
        <MarksCell value={entry.questionMarks} max={25} label="Exam" />
        <div className="w-px h-6 bg-border hidden sm:block" />
        <MarksCell value={entry.assignmentMarks} max={5} label="Assignment" />
        <div className="w-px h-6 bg-border hidden sm:block" />
        <MarksCell value={entry.total} max={30} label="Total" />
      </div>
      <StatusBadge status={entry.submissionStatus} />
    </div>
  );
}

// --- Mid row (pending) -------------------------------------------------

function PendingMidRow({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 py-3 px-4 bg-muted/30 rounded border border-dashed border-border">
      <span className="text-sm font-medium text-muted-foreground w-14 shrink-0">
        {label}
      </span>
      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
      <span className="text-sm text-muted-foreground">
        Marks pending approval
      </span>
    </div>
  );
}

// --- Final marks row ---------------------------------------------------

function FinalMarksRow({ finalMarks }: { finalMarks: FinalMarks }) {
  const grade = classifyGrade(Number(finalMarks.finalMark));
  return (
    <div className="flex items-center gap-3 py-3 px-4 bg-primary/5 rounded border border-primary/20 mt-1">
      <TrendingUp className="h-4 w-4 text-primary shrink-0" />
      <span className="text-sm font-semibold text-primary w-14 shrink-0">
        Final
      </span>
      <div className="flex items-center gap-4 flex-1 flex-wrap">
        <div className="flex flex-col items-center min-w-[56px]">
          <span className="text-xs text-muted-foreground mb-0.5">
            Mid-1 (best)
          </span>
          <span className="text-sm text-foreground font-medium">
            {Number(finalMarks.mid1Total)}
          </span>
        </div>
        <div className="w-px h-6 bg-border hidden sm:block" />
        <div className="flex flex-col items-center min-w-[56px]">
          <span className="text-xs text-muted-foreground mb-0.5">
            Mid-2 (best)
          </span>
          <span className="text-sm text-foreground font-medium">
            {Number(finalMarks.mid2Total)}
          </span>
        </div>
        <div className="w-px h-6 bg-border hidden sm:block" />
        <div className="flex flex-col items-center min-w-[56px]">
          <span className="text-xs text-muted-foreground mb-0.5">Score</span>
          <span className="text-base font-bold text-primary">
            {Number(finalMarks.finalMark)}
            <span className="text-muted-foreground font-normal text-xs">
              /30
            </span>
          </span>
        </div>
      </div>
      <GradeBadge grade={grade} />
    </div>
  );
}

// --- Subject card ------------------------------------------------------

function SubjectCard({
  view,
  index,
}: {
  view: StudentMarksView;
  index: number;
}) {
  const mid1Approved =
    view.mid1?.submissionStatus === SubmissionStatus.Approved;
  const mid2Approved =
    view.mid2?.submissionStatus === SubmissionStatus.Approved;
  const bothApproved = mid1Approved && mid2Approved;

  // compute local final if backend doesn't have it yet but both mids are approved
  const derivedFinal: FinalMarks | undefined = (() => {
    if (view.finalMarks) return view.finalMarks;
    if (bothApproved && view.mid1 && view.mid2) {
      const m1 = Number(view.mid1.total);
      const m2 = Number(view.mid2.total);
      const finalMark = computeFinalMark(m1, m2);
      return {
        studentId: view.mid1.studentId,
        subjectId: view.subjectId,
        mid1Total: view.mid1.total,
        mid2Total: view.mid2.total,
        finalMark: BigInt(finalMark),
      };
    }
    return undefined;
  })();

  return (
    <div
      data-ocid={`my_marks.subject_card.${index + 1}`}
      className="bg-card rounded-lg shadow-sm border border-border border-l-4 border-l-primary overflow-hidden"
    >
      {/* Card header */}
      <div className="px-4 py-3 border-b border-border flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="h-4 w-4 text-primary shrink-0" />
          <div className="min-w-0">
            <p className="font-semibold text-foreground text-sm truncate">
              {view.subjectName}
            </p>
          </div>
        </div>
        {derivedFinal && (
          <GradeBadge grade={classifyGrade(Number(derivedFinal.finalMark))} />
        )}
      </div>

      {/* Mid rows */}
      <div className="px-4 py-3 flex flex-col gap-2">
        {view.mid1 ? (
          <ApprovedMidRow entry={view.mid1} />
        ) : (
          <PendingMidRow label="Mid-1" />
        )}
        {view.mid2 ? (
          <ApprovedMidRow entry={view.mid2} />
        ) : (
          <PendingMidRow label="Mid-2" />
        )}

        {/* Final row */}
        {derivedFinal ? (
          <FinalMarksRow finalMarks={derivedFinal} />
        ) : (
          <div className="flex items-center gap-2 py-2.5 px-4 text-sm text-muted-foreground bg-muted/20 rounded border border-dashed border-border mt-1">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Final marks will be available once both mids are approved.
          </div>
        )}
      </div>
    </div>
  );
}

// --- Summary strip -----------------------------------------------------

function SummaryStrip({ marks }: { marks: StudentMarksView[] }) {
  const approvedFinals = marks.filter(
    (m) =>
      m.finalMarks ||
      (m.mid1?.submissionStatus === SubmissionStatus.Approved &&
        m.mid2?.submissionStatus === SubmissionStatus.Approved),
  );

  const finals = approvedFinals.map((m) => {
    if (m.finalMarks) return Number(m.finalMarks.finalMark);
    if (m.mid1 && m.mid2)
      return computeFinalMark(Number(m.mid1.total), Number(m.mid2.total));
    return 0;
  });

  const avg =
    finals.length > 0
      ? (finals.reduce((a, b) => a + b, 0) / finals.length).toFixed(1)
      : null;

  const passCount = finals.filter((f) => f >= 15).length;
  const failCount = finals.filter((f) => f < 15).length;

  return (
    <div
      data-ocid="my_marks.summary_strip"
      className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6"
    >
      <SummaryCard
        icon={<BookOpen className="h-4 w-4 text-primary" />}
        label="Total Subjects"
        value={String(marks.length)}
        bg="bg-primary/5 border-primary/20"
      />
      <SummaryCard
        icon={<TrendingUp className="h-4 w-4 text-chart-5" />}
        label="Overall Average"
        value={avg ?? "—"}
        bg="bg-chart-5/5 border-chart-5/20"
      />
      <SummaryCard
        icon={<CheckCircle2 className="h-4 w-4 text-accent" />}
        label="Passed"
        value={String(passCount)}
        bg="bg-accent/5 border-accent/20"
      />
      <SummaryCard
        icon={<XCircle className="h-4 w-4 text-destructive" />}
        label="Failed"
        value={String(failCount)}
        bg="bg-destructive/5 border-destructive/20"
      />
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  bg,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  bg: string;
}) {
  return (
    <div className={`rounded-lg border p-3 flex items-center gap-3 ${bg}`}>
      <div className="shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground truncate">{label}</p>
        <p className="text-lg font-bold text-foreground leading-tight">
          {value}
        </p>
      </div>
    </div>
  );
}

// --- No student record state -------------------------------------------

function NoStudentRecord() {
  return (
    <div
      data-ocid="my_marks.no_record_state"
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
    >
      <GraduationCap className="h-12 w-12 text-muted-foreground/40 mb-4" />
      <h2 className="text-lg font-semibold text-foreground mb-2">
        No Student Record Found
      </h2>
      <p className="text-sm text-muted-foreground max-w-sm">
        Your account is not yet linked to a student record. Please contact your
        HOD or Class Teacher to complete your registration.
      </p>
    </div>
  );
}

// --- Empty marks state -------------------------------------------------

function EmptyMarksState() {
  return (
    <div
      data-ocid="my_marks.empty_state"
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
    >
      <BookOpen className="h-12 w-12 text-muted-foreground/40 mb-4" />
      <h2 className="text-lg font-semibold text-foreground mb-2">
        No Marks Available Yet
      </h2>
      <p className="text-sm text-muted-foreground max-w-sm">
        Your subject marks have not been entered or approved yet. Check back
        after your teachers submit marks for approval.
      </p>
    </div>
  );
}

// --- Page ---------------------------------------------------------------

export default function MyMarksPage() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { actor, isFetching: actorFetching } = useBackendActor();

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  // Fetch the student record tied to this user
  const {
    data: studentData,
    isLoading: studentLoading,
    isError: studentError,
  } = useQuery<{ studentId: bigint | null }>({
    queryKey: ["my_student_id", user?.principal?.toString()],
    queryFn: async () => {
      if (!actor) return { studentId: null };
      // getStudents returns all students; filter by userId matching current principal
      const allStudents = await actor.getStudents(null, null, null);
      const myStudent = allStudents.find(
        (s) => s.userId.toString() === user?.principal?.toString(),
      );
      return { studentId: myStudent?.id ?? null };
    },
    enabled: !!actor && !actorFetching && !!user,
  });

  // Fetch marks once we have a student ID
  const {
    data: marks,
    isLoading: marksLoading,
    isError: marksError,
  } = useQuery<StudentMarksView[]>({
    queryKey: ["student_marks", studentData?.studentId?.toString()],
    queryFn: async () => {
      if (!actor || studentData?.studentId == null) return [];
      return actor.getStudentMarks(studentData.studentId);
    },
    enabled: !!actor && !actorFetching && studentData?.studentId != null,
  });

  const isLoading =
    authLoading || actorFetching || studentLoading || marksLoading;
  const hasError = studentError || marksError;
  const noStudentRecord =
    !isLoading && !studentLoading && studentData?.studentId == null;

  if (authLoading || !user) return <PageSpinner />;

  const deptInfo =
    user.role === UserRole.Student ? "Student Portal" : "My Marks";

  return (
    <Layout title="My Marks">
      <div data-ocid="my_marks.page" className="max-w-3xl mx-auto">
        {/* Page header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <GraduationCap className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold font-display text-foreground">
              My Marks
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 ml-9">
            <span className="text-sm font-medium text-foreground">
              {user.name}
            </span>
            <span className="text-muted-foreground text-sm">·</span>
            <span className="text-sm text-muted-foreground">{deptInfo}</span>
          </div>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div
            data-ocid="my_marks.loading_state"
            className="flex flex-col items-center justify-center py-16"
          >
            <PageSpinner />
            <p className="text-sm text-muted-foreground mt-3">
              Loading your marks…
            </p>
          </div>
        )}

        {/* Error state */}
        {!isLoading && hasError && (
          <div
            data-ocid="my_marks.error_state"
            className="flex items-center gap-3 p-4 rounded-lg border border-destructive/30 bg-destructive/5 text-destructive text-sm"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            Failed to load marks. Please refresh the page or contact support.
          </div>
        )}

        {/* No student record */}
        {!isLoading && !hasError && noStudentRecord && <NoStudentRecord />}

        {/* Marks content */}
        {!isLoading &&
          !hasError &&
          !noStudentRecord &&
          marks &&
          marks.length > 0 && (
            <div>
              <SummaryStrip marks={marks} />
              <div
                data-ocid="my_marks.subjects_list"
                className="flex flex-col gap-4"
              >
                {marks.map((view, idx) => (
                  <SubjectCard
                    key={String(view.subjectId)}
                    view={view}
                    index={idx}
                  />
                ))}
              </div>
            </div>
          )}
        {!isLoading &&
          !hasError &&
          !noStudentRecord &&
          marks &&
          marks.length === 0 && <EmptyMarksState />}

        {/* Read-only note */}
        {!isLoading && (
          <p
            data-ocid="my_marks.readonly_note"
            className="mt-8 flex items-center gap-2 text-xs text-muted-foreground border-t border-border pt-4"
          >
            <Info className="h-3.5 w-3.5 shrink-0" />
            Marks are read-only. Contact your teacher or HOD for any
            discrepancies.
          </p>
        )}
      </div>
    </Layout>
  );
}
