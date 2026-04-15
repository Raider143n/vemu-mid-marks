import type { SubmissionSummary } from "@/backend.d";
import Layout from "@/components/Layout";
import { MidTypeBadge, StatusBadge } from "@/components/RoleBadge";
import { toast } from "@/components/ToastProvider";
import { PageSpinner } from "@/components/ui/Spinner";
import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import type { Department, MarksEntry, Student, Subject } from "@/lib/types";
import { MidType, SubmissionStatus, UserRole } from "@/lib/types";
import { cn, formatDate, formatMidType, formatStatus } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Eye,
  Info,
  Loader2,
  Lock,
  Search,
  Send,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// ─── Types ──────────────────────────────────────────────────────────────────

interface RowState {
  studentId: bigint;
  examMarks: string;
  assignmentMarks: string;
  savedStatus: "idle" | "saving" | "saved" | "error";
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function calcTotal(exam: string, assign: string): number {
  const e = Number.parseFloat(exam) || 0;
  const a = Number.parseFloat(assign) || 0;
  return e + a;
}

const EXAM_MAX = 25;
const ASSIGN_MAX = 5;

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

function isValidExam(v: string): boolean {
  const n = Number.parseFloat(v);
  return !Number.isNaN(n) && n >= 0 && n <= EXAM_MAX;
}
function isValidAssign(v: string): boolean {
  const n = Number.parseFloat(v);
  return !Number.isNaN(n) && n >= 0 && n <= ASSIGN_MAX;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function SelectField({
  label,
  value,
  onChange,
  children,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  const fieldId = `select-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className="flex flex-col gap-1 min-w-[180px]">
      <label
        htmlFor={fieldId}
        className="text-xs font-medium text-muted-foreground uppercase tracking-wide"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={fieldId}
          className={cn(
            "w-full appearance-none border border-input rounded bg-background text-foreground",
            "px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40",
            "disabled:opacity-50 disabled:cursor-not-allowed",
          )}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
      </div>
    </div>
  );
}

function RollSearchField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 min-w-[180px]">
      <label
        htmlFor="roll-search"
        className="text-xs font-medium text-muted-foreground uppercase tracking-wide"
      >
        Search Roll No.
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <input
          id="roll-search"
          type="text"
          placeholder="e.g. 22A91A0501"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          data-ocid="marks.roll_search_input"
          className={cn(
            "w-full border border-input rounded bg-background text-foreground",
            "pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40",
            "disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-muted-foreground/50",
          )}
        />
      </div>
    </div>
  );
}

function StatusBanner({
  status,
  rejectionReason,
}: {
  status: SubmissionStatus;
  rejectionReason?: string;
}) {
  if (status === SubmissionStatus.Draft) {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 rounded border border-border bg-muted/40 text-sm text-muted-foreground">
        <ClipboardList className="w-4 h-4 shrink-0" />
        <span>Status: Draft — enter marks and submit for approval.</span>
      </div>
    );
  }
  if (status === SubmissionStatus.Submitted) {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 rounded border border-primary/30 bg-primary/5 text-sm text-primary">
        <Info className="w-4 h-4 shrink-0" />
        <span>Submitted — Awaiting Approval by HOD / Class Teacher.</span>
      </div>
    );
  }
  if (status === SubmissionStatus.Approved) {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 rounded border border-accent/30 bg-accent/5 text-sm text-accent">
        <Lock className="w-4 h-4 shrink-0" />
        <span className="font-medium">Marks Approved and Locked</span>
      </div>
    );
  }
  if (status === SubmissionStatus.Rejected) {
    return (
      <div className="flex items-start gap-2 px-4 py-2.5 rounded border border-destructive/30 bg-destructive/5 text-sm text-destructive">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <span className="font-medium">Rejected — </span>
          <span>{rejectionReason || "No reason provided."}</span>
          <span className="ml-2 text-muted-foreground">
            You may edit and resubmit.
          </span>
        </div>
      </div>
    );
  }
  return null;
}

function SaveIndicator({ status }: { status: RowState["savedStatus"] }) {
  if (status === "saving")
    return <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />;
  if (status === "saved")
    return <CheckCircle2 className="w-3.5 h-3.5 text-accent" />;
  if (status === "error")
    return <XCircle className="w-3.5 h-3.5 text-destructive" />;
  return <span className="w-3.5 h-3.5 inline-block" />;
}

// ─── Marks Table ─────────────────────────────────────────────────────────────

function MarksTable({
  students,
  rows,
  onCellChange,
  onCellBlur,
  readonly,
}: {
  students: Student[];
  rows: RowState[];
  onCellChange: (
    studentId: bigint,
    field: "examMarks" | "assignmentMarks",
    value: string,
  ) => void;
  onCellBlur: (
    studentId: bigint,
    field: "examMarks" | "assignmentMarks",
  ) => void;
  readonly: boolean;
}) {
  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  const setRef = useCallback((key: string, el: HTMLInputElement | null) => {
    if (el) inputRefs.current.set(key, el);
    else inputRefs.current.delete(key);
  }, []);

  const handleKeyDown = useCallback(
    (
      e: React.KeyboardEvent<HTMLInputElement>,
      rowIdx: number,
      field: "examMarks" | "assignmentMarks",
    ) => {
      const fields: Array<"examMarks" | "assignmentMarks"> = [
        "examMarks",
        "assignmentMarks",
      ];
      const fieldIdx = fields.indexOf(field);

      let nextRow = rowIdx;
      let nextField = fieldIdx;

      if (e.key === "Tab") {
        e.preventDefault();
        if (e.shiftKey) {
          if (fieldIdx === 0) {
            nextRow = rowIdx - 1;
            nextField = 1;
          } else {
            nextField = 0;
          }
        } else {
          if (fieldIdx === 1) {
            nextRow = rowIdx + 1;
            nextField = 0;
          } else {
            nextField = 1;
          }
        }
      } else if (e.key === "ArrowDown") {
        nextRow = rowIdx + 1;
      } else if (e.key === "ArrowUp") {
        nextRow = rowIdx - 1;
      } else {
        return;
      }

      e.preventDefault();
      const key = `${nextRow}-${fields[nextField]}`;
      inputRefs.current.get(key)?.focus();
    },
    [],
  );

  const rowMap = useMemo(() => {
    const m = new Map<bigint, RowState>();
    for (const r of rows) m.set(r.studentId, r);
    return m;
  }, [rows]);

  const avgExam = rows.length
    ? rows.reduce((s, r) => s + (Number.parseFloat(r.examMarks) || 0), 0) /
      rows.length
    : 0;
  const avgAssign = rows.length
    ? rows.reduce(
        (s, r) => s + (Number.parseFloat(r.assignmentMarks) || 0),
        0,
      ) / rows.length
    : 0;
  const avgTotal = avgExam + avgAssign;

  return (
    <div
      className="overflow-x-auto rounded border border-border"
      data-ocid="marks.table"
    >
      <table className="w-full text-sm min-w-[650px]">
        <thead>
          <tr className="bg-muted/50 text-left border-b border-border">
            <th className="sticky left-0 z-10 bg-muted/50 px-3 py-2.5 font-semibold text-muted-foreground w-10">
              #
            </th>
            <th className="sticky left-10 z-10 bg-muted/50 px-3 py-2.5 font-semibold text-muted-foreground w-28">
              Roll No.
            </th>
            <th className="sticky left-[9.5rem] z-10 bg-muted/50 px-3 py-2.5 font-semibold text-muted-foreground min-w-[160px]">
              Name
            </th>
            <th className="px-3 py-2.5 font-semibold text-muted-foreground text-center w-32">
              Exam Marks
              <br />
              <span className="text-xs font-normal">(max {EXAM_MAX})</span>
            </th>
            <th className="px-3 py-2.5 font-semibold text-muted-foreground text-center w-32">
              Assignment
              <br />
              <span className="text-xs font-normal">(max {ASSIGN_MAX})</span>
            </th>
            <th className="px-3 py-2.5 font-semibold text-muted-foreground text-center w-20">
              Total
            </th>
            <th className="px-3 py-2.5 font-semibold text-muted-foreground text-center w-10">
              ✓
            </th>
          </tr>
        </thead>
        <tbody>
          {students.map((student, idx) => {
            const row = rowMap.get(student.id);
            const examVal = row?.examMarks ?? "";
            const assignVal = row?.assignmentMarks ?? "";
            const total = calcTotal(examVal, assignVal);
            const examInvalid = examVal !== "" && !isValidExam(examVal);
            const assignInvalid = assignVal !== "" && !isValidAssign(assignVal);
            const examEmpty = examVal === "";
            const assignEmpty = assignVal === "";
            const savedStatus = row?.savedStatus ?? "idle";

            return (
              <tr
                key={String(student.id)}
                className={cn(
                  "border-b border-border last:border-0 hover:bg-muted/10",
                  idx % 2 === 1 && "bg-muted/20",
                )}
                data-ocid={`marks.item.${idx + 1}`}
              >
                <td className="sticky left-0 z-10 bg-inherit px-3 py-2 text-muted-foreground font-mono text-xs">
                  {idx + 1}
                </td>
                <td className="sticky left-10 z-10 bg-inherit px-3 py-2 font-mono text-xs text-foreground">
                  {student.rollNumber}
                </td>
                <td className="sticky left-[9.5rem] z-10 bg-inherit px-3 py-2 font-medium text-foreground min-w-0">
                  <span className="truncate block max-w-[180px]">
                    {student.name}
                  </span>
                </td>
                <td className="px-2 py-1.5 text-center">
                  {readonly ? (
                    <span className="tabular-nums">{examVal || "—"}</span>
                  ) : (
                    <div className="relative group">
                      <input
                        ref={(el) => setRef(`${idx}-examMarks`, el)}
                        type="number"
                        min={0}
                        max={EXAM_MAX}
                        step={0.5}
                        value={examVal}
                        onChange={(e) =>
                          onCellChange(student.id, "examMarks", e.target.value)
                        }
                        onBlur={() => onCellBlur(student.id, "examMarks")}
                        onKeyDown={(e) => handleKeyDown(e, idx, "examMarks")}
                        data-ocid={`marks.exam_input.${idx + 1}`}
                        className={cn(
                          "w-20 text-center tabular-nums border rounded px-2 py-1 text-sm",
                          "focus:outline-none focus:ring-2 focus:ring-primary/40 bg-background",
                          examInvalid &&
                            "border-destructive ring-1 ring-destructive",
                          !examInvalid &&
                            examEmpty &&
                            "border-chart-5 bg-chart-5/10",
                          !examInvalid && !examEmpty && "border-input",
                        )}
                      />
                      {examInvalid && (
                        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 z-20 pointer-events-none bg-destructive text-destructive-foreground text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-focus-within:opacity-100 shadow">
                          Max {EXAM_MAX} marks
                        </span>
                      )}
                    </div>
                  )}
                </td>
                <td className="px-2 py-1.5 text-center">
                  {readonly ? (
                    <span className="tabular-nums">{assignVal || "—"}</span>
                  ) : (
                    <div className="relative group">
                      <input
                        ref={(el) => setRef(`${idx}-assignmentMarks`, el)}
                        type="number"
                        min={0}
                        max={ASSIGN_MAX}
                        step={0.5}
                        value={assignVal}
                        onChange={(e) =>
                          onCellChange(
                            student.id,
                            "assignmentMarks",
                            e.target.value,
                          )
                        }
                        onBlur={() => onCellBlur(student.id, "assignmentMarks")}
                        onKeyDown={(e) =>
                          handleKeyDown(e, idx, "assignmentMarks")
                        }
                        data-ocid={`marks.assign_input.${idx + 1}`}
                        className={cn(
                          "w-20 text-center tabular-nums border rounded px-2 py-1 text-sm",
                          "focus:outline-none focus:ring-2 focus:ring-primary/40 bg-background",
                          assignInvalid &&
                            "border-destructive ring-1 ring-destructive",
                          !assignInvalid &&
                            assignEmpty &&
                            "border-chart-5 bg-chart-5/10",
                          !assignInvalid && !assignEmpty && "border-input",
                        )}
                      />
                      {assignInvalid && (
                        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 z-20 pointer-events-none bg-destructive text-destructive-foreground text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-focus-within:opacity-100 shadow">
                          Max {ASSIGN_MAX} marks
                        </span>
                      )}
                    </div>
                  )}
                </td>
                <td className="px-3 py-2 text-center font-semibold tabular-nums">
                  {examEmpty && assignEmpty ? "—" : total.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-center">
                  <SaveIndicator status={savedStatus} />
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-border bg-muted/30 text-muted-foreground text-xs font-medium">
            <td
              className="sticky left-0 z-10 bg-muted/30 px-3 py-2"
              colSpan={3}
            >
              Average ({students.length} students)
            </td>
            <td className="px-3 py-2 text-center tabular-nums">
              {avgExam.toFixed(1)}
            </td>
            <td className="px-3 py-2 text-center tabular-nums">
              {avgAssign.toFixed(1)}
            </td>
            <td className="px-3 py-2 text-center tabular-nums font-semibold">
              {avgTotal.toFixed(1)}
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

// ─── My Submissions ───────────────────────────────────────────────────────────

function MySubmissionsPanel({
  submissions,
  isLoading,
  onView,
}: {
  submissions: SubmissionSummary[];
  isLoading: boolean;
  onView: (s: SubmissionSummary) => void;
}) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-8 justify-center text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span className="text-sm">Loading submissions…</span>
      </div>
    );
  }

  if (submissions.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center py-12 text-center"
        data-ocid="submissions.empty_state"
      >
        <ClipboardList className="w-10 h-10 text-muted-foreground/40 mb-3" />
        <p className="font-medium text-muted-foreground">No submissions yet</p>
        <p className="text-sm text-muted-foreground/70 mt-1">
          Select a subject and enter marks to create a submission.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto" data-ocid="submissions.list">
      <table className="w-full text-sm min-w-[600px]">
        <thead>
          <tr className="bg-muted/50 border-b border-border text-left">
            <th className="px-4 py-2.5 font-semibold text-muted-foreground">
              Subject
            </th>
            <th className="px-4 py-2.5 font-semibold text-muted-foreground">
              Section
            </th>
            <th className="px-4 py-2.5 font-semibold text-muted-foreground">
              Mid
            </th>
            <th className="px-4 py-2.5 font-semibold text-muted-foreground">
              Students
            </th>
            <th className="px-4 py-2.5 font-semibold text-muted-foreground">
              Submitted
            </th>
            <th className="px-4 py-2.5 font-semibold text-muted-foreground text-center">
              Action
            </th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((s, idx) => (
            <tr
              key={`${String(s.subjectId)}-${s.midType}-${s.section}`}
              className={cn(
                "border-b border-border last:border-0 hover:bg-muted/10",
                idx % 2 === 1 && "bg-muted/20",
              )}
              data-ocid={`submissions.item.${idx + 1}`}
            >
              <td className="px-4 py-2.5 font-medium">{s.subjectName}</td>
              <td className="px-4 py-2.5 text-muted-foreground">{s.section}</td>
              <td className="px-4 py-2.5">
                <MidTypeBadge midType={s.midType} />
              </td>
              <td className="px-4 py-2.5 tabular-nums text-center">
                {String(s.totalStudents)}
              </td>
              <td className="px-4 py-2.5 text-muted-foreground text-xs">
                {formatDate(s.submittedAt)}
              </td>
              <td className="px-4 py-2.5 text-center">
                <button
                  type="button"
                  onClick={() => onView(s)}
                  className="inline-flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium transition-colors"
                  data-ocid={`submissions.view_button.${idx + 1}`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  View
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function MarksPage() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { actor, isFetching: actorLoading } = useBackendActor();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"entry" | "submissions">("entry");

  // Selectors
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  const [selectedSemester, setSelectedSemester] = useState<string>("");
  const [selectedMid, setSelectedMid] = useState<string>("");

  // Roll number search (client-side filter)
  const [searchRollNo, setSearchRollNo] = useState<string>("");

  // Local row states
  const [rowStates, setRowStates] = useState<RowState[]>([]);

  // Auth guard
  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  // ── Queries ──────────────────────────────────────────────────────────────

  const { data: subjects = [], isLoading: subjectsLoading } = useQuery<
    Subject[]
  >({
    queryKey: ["subjects"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getSubjects(null) as Promise<Subject[]>;
    },
    enabled: !!actor && !actorLoading,
  });

  const { data: departments = [], isLoading: departmentsLoading } = useQuery<
    Department[]
  >({
    queryKey: ["departments"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getDepartments() as Promise<Department[]>;
    },
    enabled: !!actor && !actorLoading,
  });

  const selectedSubject = subjects.find(
    (s) => String(s.id) === selectedSubjectId,
  );

  // Students loaded when branch + semester are selected (subject not required)
  const studentsQueryEnabled =
    !!actor && !actorLoading && !!selectedBranch && !!selectedSemester;

  const { data: students = [], isLoading: studentsLoading } = useQuery<
    Student[]
  >({
    queryKey: ["students", selectedBranch, selectedSemester],
    queryFn: async () => {
      if (!actor || !selectedBranch || !selectedSemester) return [];
      // Find the department id that matches the selected branch code
      const dept = departments.find((d) => d.code === selectedBranch);
      const deptId = dept ? dept.id : null;
      return actor.getStudents(
        deptId,
        selectedSemester ? BigInt(selectedSemester) : null,
        null,
      ) as Promise<Student[]>;
    },
    enabled: studentsQueryEnabled && departments.length > 0,
  });

  // Client-side roll number filter applied on top of loaded students
  const filteredStudents = useMemo(() => {
    if (!searchRollNo.trim()) return students;
    const q = searchRollNo.trim().toLowerCase();
    return students.filter((s) => s.rollNumber.toLowerCase().includes(q));
  }, [students, searchRollNo]);

  // Compute midTypeValue only when selectedMid is set; null if not yet selected
  const midTypeValue: MidType | null = selectedMid
    ? selectedMid === MidType.Mid1
      ? MidType.Mid1
      : MidType.Mid2
    : null;

  const { data: marksEntries = [], isLoading: marksLoading } = useQuery<
    MarksEntry[]
  >({
    queryKey: [
      "marksEntries",
      selectedSubjectId,
      selectedMid,
      selectedBranch,
      selectedSemester,
    ],
    queryFn: async () => {
      if (
        !actor ||
        !selectedSubjectId ||
        !midTypeValue ||
        !selectedBranch ||
        !selectedSemester
      )
        return [];
      return actor.getMarksEntries(
        BigInt(selectedSubjectId),
        midTypeValue,
        "",
      ) as Promise<MarksEntry[]>;
    },
    enabled:
      !!actor &&
      !actorLoading &&
      !!selectedSubjectId &&
      !!midTypeValue &&
      !!selectedBranch &&
      !!selectedSemester,
  });

  // ── Populate rows from fetched entries ───────────────────────────────────

  useEffect(() => {
    if (!students.length) {
      setRowStates([]);
      return;
    }
    setRowStates(
      students.map((s) => {
        const entry = marksEntries.find((e) => e.studentId === s.id);
        return {
          studentId: s.id,
          examMarks: entry ? String(Number(entry.questionMarks)) : "",
          assignmentMarks: entry ? String(Number(entry.assignmentMarks)) : "",
          savedStatus: "idle",
        };
      }),
    );
  }, [students, marksEntries]);

  // ── Determine overall submission status ──────────────────────────────────

  const overallStatus = useMemo((): SubmissionStatus | null => {
    if (!marksEntries.length) return null;
    return marksEntries[0].submissionStatus;
  }, [marksEntries]);

  const rejectionReason = useMemo(() => {
    const entry = marksEntries.find((e) => e.rejectionReason);
    return entry?.rejectionReason;
  }, [marksEntries]);

  const isReadonly =
    overallStatus === SubmissionStatus.Approved ||
    overallStatus === SubmissionStatus.Submitted;

  // ── Mutations ────────────────────────────────────────────────────────────

  const saveMutation = useMutation({
    mutationFn: async ({
      studentId,
      examMarks,
      assignmentMarks,
    }: {
      studentId: bigint;
      examMarks: string;
      assignmentMarks: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      if (
        !selectedSubjectId ||
        !midTypeValue ||
        !selectedBranch ||
        !selectedSemester
      )
        throw new Error("Missing selection");
      const result = await actor.saveMarksEntry({
        studentId,
        subjectId: BigInt(selectedSubjectId),
        midType: midTypeValue,
        questionMarks: BigInt(Math.round(Number.parseFloat(examMarks) || 0)),
        assignmentMarks: BigInt(
          Math.round(Number.parseFloat(assignmentMarks) || 0),
        ),
      });
      if (result.__kind__ === "err") throw new Error(result.err);
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not ready");
      if (!midTypeValue) throw new Error("Mid type not selected");
      const result = await actor.submitMarksForApproval(
        BigInt(selectedSubjectId),
        midTypeValue,
        "",
      );
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      toast.success("Marks submitted for approval!");
      queryClient.invalidateQueries({
        queryKey: [
          "marksEntries",
          selectedSubjectId,
          selectedMid,
          selectedBranch,
          selectedSemester,
        ],
      });
    },
    onError: (err: Error) => {
      toast.error(`Submission failed: ${err.message}`);
    },
  });

  // ── My Submissions query ─────────────────────────────────────────────────

  const { data: pendingApprovals = [], isLoading: submissionsLoading } =
    useQuery<SubmissionSummary[]>({
      queryKey: ["pendingApprovals"],
      queryFn: async () => {
        if (!actor) return [];
        return actor.getPendingApprovals() as Promise<SubmissionSummary[]>;
      },
      enabled: !!actor && !actorLoading && activeTab === "submissions",
    });

  // ── Cell handlers ────────────────────────────────────────────────────────

  const handleCellChange = useCallback(
    (
      studentId: bigint,
      field: "examMarks" | "assignmentMarks",
      value: string,
    ) => {
      setRowStates((prev) =>
        prev.map((r) =>
          r.studentId === studentId
            ? { ...r, [field]: value, savedStatus: "idle" }
            : r,
        ),
      );
    },
    [],
  );

  const handleCellBlur = useCallback(
    async (studentId: bigint, _field: "examMarks" | "assignmentMarks") => {
      const row = rowStates.find((r) => r.studentId === studentId);
      if (!row) return;
      if (!isValidExam(row.examMarks) || !isValidAssign(row.assignmentMarks))
        return;
      if (row.examMarks === "" || row.assignmentMarks === "") return;

      setRowStates((prev) =>
        prev.map((r) =>
          r.studentId === studentId ? { ...r, savedStatus: "saving" } : r,
        ),
      );

      try {
        await saveMutation.mutateAsync({
          studentId,
          examMarks: row.examMarks,
          assignmentMarks: row.assignmentMarks,
        });
        setRowStates((prev) =>
          prev.map((r) =>
            r.studentId === studentId ? { ...r, savedStatus: "saved" } : r,
          ),
        );
        setTimeout(() => {
          setRowStates((prev) =>
            prev.map((r) =>
              r.studentId === studentId ? { ...r, savedStatus: "idle" } : r,
            ),
          );
        }, 2000);
      } catch {
        setRowStates((prev) =>
          prev.map((r) =>
            r.studentId === studentId ? { ...r, savedStatus: "error" } : r,
          ),
        );
      }
    },
    [rowStates, saveMutation],
  );

  // ── Derived state ─────────────────────────────────────────────────────────

  const allValid = useMemo(() => {
    if (!rowStates.length) return false;
    return rowStates.every(
      (r) =>
        r.examMarks !== "" &&
        r.assignmentMarks !== "" &&
        isValidExam(r.examMarks) &&
        isValidAssign(r.assignmentMarks),
    );
  }, [rowStates]);

  const tableReady =
    !!selectedSubjectId &&
    !!selectedBranch &&
    !!selectedSemester &&
    !!selectedMid;
  const tableLoading = studentsLoading || marksLoading;

  // ── View submission handler ───────────────────────────────────────────────

  const handleViewSubmission = useCallback((s: SubmissionSummary) => {
    setSelectedSubjectId(String(s.subjectId));
    setSelectedMid(s.midType);
    setActiveTab("entry");
  }, []);

  if (authLoading || !user) return <PageSpinner />;

  const isTeacher =
    user.role === UserRole.SubjectTeacher ||
    user.role === UserRole.HOD ||
    user.role === UserRole.ClassTeacher;

  return (
    <Layout title="Marks Entry">
      <div className="max-w-6xl mx-auto space-y-5" data-ocid="marks.page">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-display font-semibold text-foreground">
              Marks Entry
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Enter and manage Mid-1 / Mid-2 internal marks
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border" data-ocid="marks.tab_bar">
          {[
            { key: "entry" as const, label: "Marks Entry" },
            { key: "submissions" as const, label: "My Submissions" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              data-ocid={`marks.tab.${tab.key}`}
              className={cn(
                "px-5 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px",
                activeTab === tab.key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Entry Tab ── */}
        {activeTab === "entry" && (
          <div className="space-y-4">
            {/* Selectors */}
            <div className="bg-card border border-border rounded-lg p-4 flex flex-wrap gap-4 items-end">
              {/* Subject */}
              {subjectsLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading subjects…
                </div>
              ) : (
                <SelectField
                  label="Select Subject"
                  value={selectedSubjectId}
                  onChange={(v) => {
                    setSelectedSubjectId(v);
                    setRowStates([]);
                  }}
                  data-ocid="marks.subject_select"
                >
                  <option value="">— choose subject —</option>
                  {subjects.map((s) => (
                    <option key={String(s.id)} value={String(s.id)}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </SelectField>
              )}

              {/* Branch */}
              {departmentsLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading branches…
                </div>
              ) : (
                <SelectField
                  label="Select Branch"
                  value={selectedBranch}
                  onChange={(v) => {
                    setSelectedBranch(v);
                    setRowStates([]);
                    setSearchRollNo("");
                  }}
                  disabled={departmentsLoading}
                  data-ocid="marks.branch_select"
                >
                  <option value="">— choose branch —</option>
                  {departments.length > 0 ? (
                    departments.map((d) => (
                      <option key={String(d.id)} value={d.code}>
                        {d.code} — {d.name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="CS-IT">
                        CS-IT — Computer Science &amp; Information Technology
                      </option>
                      <option value="CSE-AI">
                        CSE-AI — Computer Science &amp; Engineering - AI
                      </option>
                      <option value="EEE">
                        EEE — Electrical &amp; Electronics Engineering
                      </option>
                      <option value="CSE-A">
                        CSE-A — Computer Science &amp; Engineering - A
                      </option>
                      <option value="CSE-B">
                        CSE-B — Computer Science &amp; Engineering - B
                      </option>
                      <option value="CSE-C">
                        CSE-C — Computer Science &amp; Engineering - C
                      </option>
                      <option value="CSE-D">
                        CSE-D — Computer Science &amp; Engineering - D
                      </option>
                      <option value="ECE">
                        ECE — Electronics &amp; Communication Engineering
                      </option>
                      <option value="MECH">
                        MECH — Mechanical Engineering
                      </option>
                    </>
                  )}
                </SelectField>
              )}

              {/* Semester */}
              <SelectField
                label="Select Semester"
                value={selectedSemester}
                onChange={(v) => {
                  setSelectedSemester(v);
                  setRowStates([]);
                  setSearchRollNo("");
                }}
                disabled={!selectedBranch}
                data-ocid="marks.semester_select"
              >
                <option value="">— choose semester —</option>
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </SelectField>

              {/* Mid */}
              <SelectField
                label="Select Mid"
                value={selectedMid}
                onChange={(v) => {
                  setSelectedMid(v);
                  setRowStates([]);
                }}
                disabled={!selectedBranch || !selectedSemester}
                data-ocid="marks.mid_select"
              >
                <option value="">— choose mid —</option>
                <option value={MidType.Mid1}>Mid-1</option>
                <option value={MidType.Mid2}>Mid-2</option>
              </SelectField>

              {/* Roll Number Search */}
              <RollSearchField
                value={searchRollNo}
                onChange={setSearchRollNo}
                disabled={students.length === 0}
              />

              {tableReady && selectedSubject && (
                <div className="ml-auto text-right text-xs text-muted-foreground">
                  <div className="font-medium text-foreground">
                    {selectedSubject.name}
                  </div>
                  <div>Max Marks: {String(selectedSubject.maxMarks)}</div>
                </div>
              )}
            </div>

            {/* Placeholder when not all selected */}
            {!tableReady && (
              <div
                className="flex flex-col items-center justify-center py-16 bg-card border border-border rounded-lg text-center"
                data-ocid="marks.empty_state"
              >
                <ClipboardList className="w-10 h-10 text-muted-foreground/30 mb-3" />
                <p className="font-medium text-muted-foreground">
                  Select subject, branch, semester, and mid to view marks
                </p>
                <p className="text-sm text-muted-foreground/70 mt-1">
                  Once branch and semester are selected, roll number search is
                  available.
                </p>
              </div>
            )}

            {/* Table area */}
            {tableReady && (
              <div className="bg-card border border-border rounded-lg overflow-hidden">
                {/* Status banner */}
                {overallStatus && (
                  <div className="px-4 pt-4">
                    <StatusBanner
                      status={overallStatus}
                      rejectionReason={rejectionReason}
                    />
                  </div>
                )}

                <div className="p-4 space-y-3">
                  {/* Table title row */}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground flex-wrap">
                      {selectedSubject?.name}
                      <span className="text-muted-foreground">·</span>
                      <span className="text-muted-foreground">
                        {selectedBranch}
                      </span>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-muted-foreground">
                        Sem {selectedSemester}
                      </span>
                      <span className="text-muted-foreground">·</span>
                      {selectedMid && (
                        <MidTypeBadge midType={selectedMid as MidType} />
                      )}
                    </div>
                    {filteredStudents.length > 0 && (
                      <span className="text-xs text-muted-foreground">
                        {filteredStudents.length}
                        {searchRollNo ? ` of ${students.length}` : ""} student
                        {filteredStudents.length !== 1 ? "s" : ""}
                        {searchRollNo && (
                          <button
                            type="button"
                            onClick={() => setSearchRollNo("")}
                            className="ml-2 text-primary hover:underline text-xs"
                          >
                            Clear filter
                          </button>
                        )}
                      </span>
                    )}
                  </div>

                  {/* Loading */}
                  {tableLoading && (
                    <div
                      className="flex items-center gap-2 py-8 justify-center text-muted-foreground"
                      data-ocid="marks.loading_state"
                    >
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span className="text-sm">Loading…</span>
                    </div>
                  )}

                  {/* No students */}
                  {!tableLoading && students.length === 0 && (
                    <div
                      className="flex flex-col items-center justify-center py-10 text-center"
                      data-ocid="marks.error_state"
                    >
                      <AlertCircle className="w-8 h-8 text-muted-foreground/40 mb-2" />
                      <p className="text-muted-foreground text-sm">
                        No students found for this branch and semester.
                      </p>
                    </div>
                  )}

                  {/* No results from search filter */}
                  {!tableLoading &&
                    students.length > 0 &&
                    filteredStudents.length === 0 && (
                      <div
                        className="flex flex-col items-center justify-center py-10 text-center"
                        data-ocid="marks.search_empty_state"
                      >
                        <Search className="w-8 h-8 text-muted-foreground/40 mb-2" />
                        <p className="text-muted-foreground text-sm">
                          No students match roll number "{searchRollNo}".
                        </p>
                        <button
                          type="button"
                          onClick={() => setSearchRollNo("")}
                          className="mt-2 text-xs text-primary hover:underline"
                        >
                          Clear search
                        </button>
                      </div>
                    )}

                  {/* Marks Table */}
                  {!tableLoading && filteredStudents.length > 0 && (
                    <MarksTable
                      students={filteredStudents}
                      rows={rowStates}
                      onCellChange={handleCellChange}
                      onCellBlur={handleCellBlur}
                      readonly={isReadonly || !isTeacher}
                    />
                  )}

                  {/* Footer actions */}
                  {!tableLoading &&
                    filteredStudents.length > 0 &&
                    isTeacher &&
                    !isReadonly && (
                      <div className="flex items-center justify-between pt-2 flex-wrap gap-3">
                        <p className="text-xs text-muted-foreground">
                          {allValid
                            ? "✓ All marks entered — ready to submit."
                            : "Enter valid marks for all students to enable submission."}
                        </p>
                        <button
                          type="button"
                          disabled={!allValid || submitMutation.isPending}
                          onClick={() => submitMutation.mutate()}
                          data-ocid="marks.submit_button"
                          className={cn(
                            "inline-flex items-center gap-2 px-5 py-2.5 rounded text-sm font-medium transition-smooth",
                            "bg-primary text-primary-foreground hover:bg-primary/90",
                            "disabled:opacity-50 disabled:cursor-not-allowed",
                          )}
                        >
                          {submitMutation.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                          Submit for Approval
                        </button>
                      </div>
                    )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Submissions Tab ── */}
        {activeTab === "submissions" && (
          <div
            className="bg-card border border-border rounded-lg overflow-hidden"
            data-ocid="submissions.panel"
          >
            <div className="px-4 py-3 border-b border-border bg-muted/30">
              <h2 className="text-sm font-semibold text-foreground">
                My Submissions
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                All mark submissions you have created
              </p>
            </div>
            <MySubmissionsPanel
              submissions={pendingApprovals}
              isLoading={submissionsLoading}
              onView={handleViewSubmission}
            />
          </div>
        )}
      </div>
    </Layout>
  );
}
