import type { FinalMarks, MarksEntry, StudentMarksView } from "@/backend.d";
import Layout from "@/components/Layout";
import { StatusBadge } from "@/components/RoleBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import { SubmissionStatus, UserRole } from "@/lib/types";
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
  Printer,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { useEffect } from "react";

// --- Grade badge -----------------------------------------------------------

type GradeStyle = { bg: string; text: string; border: string };

const gradeConfig: Record<string, GradeStyle> = {
  "A+": { bg: "bg-accent/10", text: "text-accent", border: "border-accent/30" },
  A: { bg: "bg-primary/10", text: "text-primary", border: "border-primary/30" },
  B: { bg: "bg-chart-5/10", text: "text-chart-5", border: "border-chart-5/30" },
  C: { bg: "bg-chart-3/10", text: "text-chart-3", border: "border-chart-3/30" },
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
      Grade {grade}
    </span>
  );
}

// --- Marks stat cell -------------------------------------------------------

function StatCell({
  label,
  value,
  max,
}: { label: string; value: bigint; max: number }) {
  return (
    <div className="flex flex-col items-center min-w-[64px]">
      <span className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wide">
        {label}
      </span>
      <span className="font-semibold text-foreground text-sm">
        {Number(value)}
        <span className="text-muted-foreground font-normal text-xs">
          /{max}
        </span>
      </span>
    </div>
  );
}

// --- Mid section row -------------------------------------------------------

function MidEntryRow({ entry }: { entry: MarksEntry }) {
  const label = formatMidType(entry.midType);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 px-4 bg-background rounded-md border border-border">
      <span className="text-sm font-semibold text-foreground w-14 shrink-0">
        {label}
      </span>
      <div className="flex items-center gap-4 flex-wrap flex-1">
        <StatCell label="Total" value={entry.totalMarks} max={30} />
        <div className="hidden sm:block w-px h-6 bg-border" />
        <div className="flex flex-col items-center min-w-[64px]">
          <span className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wide">
            Q1
          </span>
          <span className="text-sm font-medium text-foreground">
            {Number(entry.questionMarks.q1a) + Number(entry.questionMarks.q1b)}
          </span>
        </div>
        <div className="flex flex-col items-center min-w-[64px]">
          <span className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wide">
            Q2
          </span>
          <span className="text-sm font-medium text-foreground">
            {Number(entry.questionMarks.q2a) + Number(entry.questionMarks.q2b)}
          </span>
        </div>
        <div className="flex flex-col items-center min-w-[64px]">
          <span className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wide">
            Q3
          </span>
          <span className="text-sm font-medium text-foreground">
            {Number(entry.questionMarks.q3a) + Number(entry.questionMarks.q3b)}
          </span>
        </div>
      </div>
      <StatusBadge status={entry.submissionStatus} />
    </div>
  );
}

function MidPendingRow({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 py-3 px-4 bg-muted/30 rounded-md border border-dashed border-border">
      <span className="text-sm font-semibold text-muted-foreground w-14 shrink-0">
        {label}
      </span>
      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
      <span className="text-sm text-muted-foreground">
        Marks not yet entered
      </span>
    </div>
  );
}

// --- Final marks row -------------------------------------------------------

function FinalMarksRow({ finalMarks }: { finalMarks: FinalMarks }) {
  const grade = classifyGrade(Number(finalMarks.finalMark));
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 px-4 bg-primary/5 rounded-md border border-primary/20">
      <TrendingUp className="h-4 w-4 text-primary shrink-0" />
      <span className="text-sm font-bold text-primary w-14 shrink-0">
        Final
      </span>
      <div className="flex items-center gap-4 flex-wrap flex-1">
        <div className="flex flex-col items-center min-w-[64px]">
          <span className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wide">
            Mid-1
          </span>
          <span className="text-sm text-foreground font-medium">
            {Number(finalMarks.mid1Total)}
          </span>
        </div>
        <div className="hidden sm:block w-px h-6 bg-border" />
        <div className="flex flex-col items-center min-w-[64px]">
          <span className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wide">
            Mid-2
          </span>
          <span className="text-sm text-foreground font-medium">
            {Number(finalMarks.mid2Total)}
          </span>
        </div>
        <div className="hidden sm:block w-px h-6 bg-border" />
        <div className="flex flex-col items-center min-w-[64px]">
          <span className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wide">
            Score
          </span>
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

// --- Subject card ----------------------------------------------------------

function deriveFinal(view: StudentMarksView): FinalMarks | undefined {
  if (view.finalMarks) return view.finalMarks;
  if (
    view.mid1?.submissionStatus === SubmissionStatus.Approved &&
    view.mid2?.submissionStatus === SubmissionStatus.Approved
  ) {
    const m1 = Number(view.mid1.totalMarks);
    const m2 = Number(view.mid2.totalMarks);
    return {
      studentId: view.mid1.studentId,
      subjectId: view.subjectId,
      mid1Total: view.mid1.totalMarks,
      mid2Total: view.mid2.totalMarks,
      finalMark: BigInt(computeFinalMark(m1, m2)),
    };
  }
  return undefined;
}

function noMarksAtAll(view: StudentMarksView): boolean {
  return !view.mid1 && !view.mid2;
}

function SubjectCard({
  view,
  index,
}: { view: StudentMarksView; index: number }) {
  const final = deriveFinal(view);
  const grade = final ? classifyGrade(Number(final.finalMark)) : null;
  const isEmpty = noMarksAtAll(view);

  return (
    <div
      data-ocid={`my_marks.subject_card.${index + 1}`}
      className="bg-card rounded-xl shadow-sm border border-border overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-3 bg-card">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 shrink-0">
            <BookOpen className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-foreground text-sm truncate">
              {view.subjectName}
            </p>
            <p className="text-xs text-muted-foreground">
              Subject #{String(view.subjectId)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {grade && <GradeBadge grade={grade} />}
          {isEmpty && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-muted text-muted-foreground border-border">
              Not started
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="px-5 py-4 flex flex-col gap-2.5">
        {isEmpty ? (
          <div
            data-ocid={`my_marks.subject_card.${index + 1}.empty`}
            className="flex items-center gap-3 py-6 px-4 text-sm text-muted-foreground bg-muted/20 rounded-md border border-dashed border-border justify-center"
          >
            <Clock className="h-4 w-4 shrink-0" />
            <span>Marks not yet entered by your teacher.</span>
          </div>
        ) : (
          <>
            {view.mid1 ? (
              <MidEntryRow entry={view.mid1} />
            ) : (
              <MidPendingRow label="Mid-1" />
            )}
            {view.mid2 ? (
              <MidEntryRow entry={view.mid2} />
            ) : (
              <MidPendingRow label="Mid-2" />
            )}
            {final ? (
              <FinalMarksRow finalMarks={final} />
            ) : (
              <div className="flex items-center gap-2 py-2.5 px-4 text-xs text-muted-foreground bg-muted/20 rounded-md border border-dashed border-border">
                <Info className="h-3.5 w-3.5 shrink-0" />
                Final marks will be available once both Mid-1 and Mid-2 are
                approved.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// --- Skeleton card ---------------------------------------------------------

function SkeletonCard() {
  return (
    <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Skeleton className="w-8 h-8 rounded-lg" />
          <div>
            <Skeleton className="h-4 w-36 mb-1.5" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <div className="px-5 py-4 flex flex-col gap-2.5">
        <Skeleton className="h-12 w-full rounded-md" />
        <Skeleton className="h-12 w-full rounded-md" />
        <Skeleton className="h-12 w-full rounded-md" />
      </div>
    </div>
  );
}

// --- Summary strip ---------------------------------------------------------

function computeOverallGrade(avg: number | null): string | null {
  if (avg === null) return null;
  return classifyGrade(avg);
}

function SummaryCard({
  icon,
  label,
  value,
  sub,
  colorClass,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  colorClass: string;
}) {
  return (
    <div
      className={`rounded-xl border p-4 flex items-start gap-3 ${colorClass}`}
    >
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground truncate mb-0.5">{label}</p>
        <p className="text-xl font-bold text-foreground leading-tight">
          {value}
        </p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function SummaryStrip({ marks }: { marks: StudentMarksView[] }) {
  const finals = marks
    .map((m) => deriveFinal(m))
    .filter((f): f is FinalMarks => !!f)
    .map((f) => Number(f.finalMark));

  const avg =
    finals.length > 0
      ? finals.reduce((a, b) => a + b, 0) / finals.length
      : null;
  const overallGrade = computeOverallGrade(
    avg !== null ? Math.round(avg) : null,
  );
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
        colorClass="bg-primary/5 border-primary/20"
      />
      <SummaryCard
        icon={<TrendingUp className="h-4 w-4 text-chart-5" />}
        label="Overall Average"
        value={avg !== null ? avg.toFixed(1) : "—"}
        sub={overallGrade ? `Grade ${overallGrade}` : undefined}
        colorClass="bg-chart-5/5 border-chart-5/20"
      />
      <SummaryCard
        icon={<CheckCircle2 className="h-4 w-4 text-accent" />}
        label="Passed"
        value={String(passCount)}
        sub={finals.length > 0 ? `of ${finals.length} finalised` : undefined}
        colorClass="bg-accent/5 border-accent/20"
      />
      <SummaryCard
        icon={<XCircle className="h-4 w-4 text-destructive" />}
        label="Failed"
        value={String(failCount)}
        colorClass="bg-destructive/5 border-destructive/20"
      />
    </div>
  );
}

// --- Empty / No-record states ----------------------------------------------

function NoStudentRecord() {
  return (
    <div
      data-ocid="my_marks.no_record_state"
      className="flex flex-col items-center justify-center py-20 px-6 text-center"
    >
      <div className="flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-5">
        <GraduationCap className="h-8 w-8 text-muted-foreground/60" />
      </div>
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

function EmptyMarksState() {
  return (
    <div
      data-ocid="my_marks.empty_state"
      className="flex flex-col items-center justify-center py-20 px-6 text-center"
    >
      <div className="flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-5">
        <BookOpen className="h-8 w-8 text-muted-foreground/60" />
      </div>
      <h2 className="text-lg font-semibold text-foreground mb-2">
        No Subjects Assigned Yet
      </h2>
      <p className="text-sm text-muted-foreground max-w-sm">
        Your subjects haven't been set up yet. Check back after your department
        configures your semester subjects.
      </p>
    </div>
  );
}

// --- Printable Marksheet --------------------------------------------------

const PASS_THRESHOLD = 16;

function PrintableMarksheet({
  studentName,
  marks,
}: {
  studentName: string;
  marks: StudentMarksView[];
}) {
  const year = new Date().getFullYear();
  const academicYear = `${year - 1}–${year}`;

  const rows = marks.map((view) => {
    const m1 = view.mid1 ? Number(view.mid1.totalMarks) : null;
    const m2 = view.mid2 ? Number(view.mid2.totalMarks) : null;
    const final = deriveFinal(view);
    const finalNum = final ? Number(final.finalMark) : null;
    const grade = finalNum !== null ? classifyGrade(finalNum) : "—";
    const isFail = finalNum !== null && finalNum < PASS_THRESHOLD;
    return { view, m1, m2, finalNum, grade, isFail };
  });

  const passCount = rows.filter((r) => r.finalNum !== null && !r.isFail).length;
  const failCount = rows.filter((r) => r.finalNum !== null && r.isFail).length;

  return (
    <div className="printable-marksheet hidden">
      {/* Institution Header */}
      <div
        style={{
          textAlign: "center",
          borderBottom: "2px solid #222",
          paddingBottom: "10px",
          marginBottom: "12px",
        }}
      >
        <div
          style={{
            fontSize: "18pt",
            fontWeight: "700",
            letterSpacing: "0.5px",
          }}
        >
          VEMU INSTITUTE OF TECHNOLOGY (AUTONOMOUS)
        </div>
        <div style={{ fontSize: "10pt", marginTop: "2px", color: "#444" }}>
          P. Kothakota, Chittoor District, Andhra Pradesh
        </div>
        <div
          style={{
            fontSize: "13pt",
            fontWeight: "600",
            marginTop: "8px",
            textTransform: "uppercase",
            letterSpacing: "1px",
          }}
        >
          MID EXAMINATION MARKS STATEMENT
        </div>
      </div>

      {/* Student Info */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "4px 32px",
          marginBottom: "14px",
          fontSize: "10.5pt",
        }}
      >
        <div>
          <span style={{ fontWeight: "600" }}>Student Name:</span> {studentName}
        </div>
        <div>
          <span style={{ fontWeight: "600" }}>Academic Year:</span>{" "}
          {academicYear}
        </div>
      </div>

      {/* Marks Table */}
      <table
        style={{ width: "100%", borderCollapse: "collapse", fontSize: "10pt" }}
      >
        <thead>
          <tr style={{ background: "#e5e7eb" }}>
            <th
              style={{
                border: "1px solid #555",
                padding: "7px 10px",
                textAlign: "left",
              }}
            >
              S.No
            </th>
            <th
              style={{
                border: "1px solid #555",
                padding: "7px 10px",
                textAlign: "left",
              }}
            >
              Subject Name
            </th>
            <th
              style={{
                border: "1px solid #555",
                padding: "7px 10px",
                textAlign: "center",
              }}
            >
              Mid-1 Total (/30)
            </th>
            <th
              style={{
                border: "1px solid #555",
                padding: "7px 10px",
                textAlign: "center",
              }}
            >
              Mid-2 Total (/30)
            </th>
            <th
              style={{
                border: "1px solid #555",
                padding: "7px 10px",
                textAlign: "center",
              }}
            >
              Final Marks (/25)
            </th>
            <th
              style={{
                border: "1px solid #555",
                padding: "7px 10px",
                textAlign: "center",
              }}
            >
              Grade
            </th>
            <th
              style={{
                border: "1px solid #555",
                padding: "7px 10px",
                textAlign: "center",
              }}
            >
              Result
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => (
            <tr
              key={String(r.view.subjectId)}
              className={r.isFail ? "print-fail-row" : ""}
              style={r.isFail ? { background: "#fee2e2" } : {}}
            >
              <td
                style={{
                  border: "1px solid #555",
                  padding: "6px 10px",
                  textAlign: "center",
                }}
              >
                {idx + 1}
              </td>
              <td style={{ border: "1px solid #555", padding: "6px 10px" }}>
                {r.view.subjectName}
              </td>
              <td
                style={{
                  border: "1px solid #555",
                  padding: "6px 10px",
                  textAlign: "center",
                }}
              >
                {r.m1 !== null ? r.m1 : "—"}
              </td>
              <td
                style={{
                  border: "1px solid #555",
                  padding: "6px 10px",
                  textAlign: "center",
                }}
              >
                {r.m2 !== null ? r.m2 : "—"}
              </td>
              <td
                style={{
                  border: "1px solid #555",
                  padding: "6px 10px",
                  textAlign: "center",
                  fontWeight: "700",
                  color: r.isFail ? "#991b1b" : "inherit",
                }}
              >
                {r.finalNum !== null ? r.finalNum : "—"}
              </td>
              <td
                style={{
                  border: "1px solid #555",
                  padding: "6px 10px",
                  textAlign: "center",
                }}
              >
                {r.grade}
              </td>
              <td
                style={{
                  border: "1px solid #555",
                  padding: "6px 10px",
                  textAlign: "center",
                  fontWeight: "600",
                  color: r.isFail ? "#991b1b" : "#166534",
                }}
              >
                {r.finalNum !== null ? (r.isFail ? "Fail" : "Pass") : "—"}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ background: "#e5e7eb", fontWeight: "700" }}>
            <td
              colSpan={4}
              style={{
                border: "1px solid #555",
                padding: "6px 10px",
                textAlign: "right",
              }}
            >
              Summary
            </td>
            <td
              style={{
                border: "1px solid #555",
                padding: "6px 10px",
                textAlign: "center",
              }}
            >
              {passCount + failCount > 0
                ? `${passCount + failCount} subjects`
                : "—"}
            </td>
            <td
              style={{
                border: "1px solid #555",
                padding: "6px 10px",
                textAlign: "center",
              }}
            />
            <td
              style={{
                border: "1px solid #555",
                padding: "6px 10px",
                textAlign: "center",
              }}
            >
              {passCount}P / {failCount}F
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Pass threshold note */}
      <div style={{ marginTop: "8px", fontSize: "9pt", color: "#555" }}>
        * Pass threshold: <strong>{PASS_THRESHOLD}/25</strong> for Final Marks.
        Final Mark = 80% of best Mid + 20% of other Mid.
      </div>

      {/* Signature line */}
      <div
        style={{
          marginTop: "36px",
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: "16px",
          fontSize: "10pt",
        }}
      >
        <div
          style={{
            borderTop: "1px solid #333",
            paddingTop: "6px",
            textAlign: "center",
          }}
        >
          Student Signature
        </div>
        <div
          style={{
            borderTop: "1px solid #333",
            paddingTop: "6px",
            textAlign: "center",
          }}
        >
          Class Teacher
        </div>
        <div
          style={{
            borderTop: "1px solid #333",
            paddingTop: "6px",
            textAlign: "center",
          }}
        >
          HOD / Principal
        </div>
      </div>
    </div>
  );
}

// --- Page ------------------------------------------------------------------

export default function MyMarksPage() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { actor, isFetching: actorFetching } = useBackendActor();

  // Redirect non-students away
  useEffect(() => {
    if (!authLoading && user && user.role !== UserRole.Student) {
      navigate({ to: "/dashboard" });
    }
    if (!authLoading && !user) {
      navigate({ to: "/" });
    }
  }, [user, authLoading, navigate]);

  // Resolve student ID from backend (match by principal)
  const {
    data: studentData,
    isLoading: studentLoading,
    isError: studentError,
  } = useQuery<{ studentId: bigint | null }>({
    queryKey: ["my_student_id", user?.principal?.toString()],
    queryFn: async () => {
      if (!actor) return { studentId: null };
      const all = await actor.getStudents(null, null, null);
      const mine = all.find(
        (s) => s.userId.toString() === user?.principal?.toString(),
      );
      return { studentId: mine?.id ?? null };
    },
    enabled: !!actor && !actorFetching && !!user,
  });

  // Fetch marks for resolved student ID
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

  if (authLoading || !user) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Layout title="My Marks">
      {/* Printable marksheet — hidden on screen, shown on print */}
      {!isLoading &&
        !hasError &&
        !noStudentRecord &&
        marks &&
        marks.length > 0 && (
          <PrintableMarksheet studentName={user.name} marks={marks} />
        )}

      <div data-ocid="my_marks.page" className="max-w-3xl mx-auto no-print">
        {/* Page header */}
        <div className="mb-6">
          <div className="flex items-center justify-between gap-3 mb-1 flex-wrap">
            <div className="flex items-center gap-3">
              <GraduationCap className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold font-display text-foreground">
                My Marks
              </h1>
            </div>
            {!isLoading &&
              !hasError &&
              !noStudentRecord &&
              marks &&
              marks.length > 0 && (
                <button
                  type="button"
                  onClick={handlePrint}
                  data-ocid="my_marks.print_button"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-primary/40 bg-primary/5 text-primary hover:bg-primary/10 text-sm font-medium transition-colors no-print"
                >
                  <Printer className="h-4 w-4" />
                  Print Marksheet
                </button>
              )}
          </div>
          <div className="flex flex-wrap items-center gap-2 ml-9">
            <span className="text-sm font-medium text-foreground">
              {user.name}
            </span>
            <span className="text-muted-foreground text-sm">·</span>
            <span className="text-sm text-muted-foreground">
              Student Portal · Read-only
            </span>
          </div>
        </div>

        {/* Loading skeleton */}
        {isLoading && (
          <div data-ocid="my_marks.loading_state">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
            </div>
            <div className="flex flex-col gap-4">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          </div>
        )}

        {/* Error state */}
        {!isLoading && hasError && (
          <div
            data-ocid="my_marks.error_state"
            className="flex items-center gap-3 p-4 rounded-xl border border-destructive/30 bg-destructive/5 text-destructive text-sm"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            Failed to load marks. Please refresh the page or contact your HOD.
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
            <>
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
            </>
          )}

        {/* Empty state */}
        {!isLoading &&
          !hasError &&
          !noStudentRecord &&
          marks &&
          marks.length === 0 && <EmptyMarksState />}

        {/* Read-only note */}
        {!isLoading && !noStudentRecord && (
          <p
            data-ocid="my_marks.readonly_note"
            className="mt-8 flex items-center gap-2 text-xs text-muted-foreground border-t border-border pt-4"
          >
            <Info className="h-3.5 w-3.5 shrink-0" />
            Marks are read-only. Contact your subject teacher or HOD for any
            discrepancies.
          </p>
        )}
      </div>
    </Layout>
  );
}
