import type { MarksEntry, SubmissionSummary } from "@/backend";
import Layout from "@/components/Layout";
import { MidTypeBadge } from "@/components/RoleBadge";
import { toast } from "@/components/ToastProvider";
import { PageSpinner } from "@/components/ui/Spinner";
import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import type { Department, Student, Subject } from "@/lib/types";
import { MidType, SubmissionStatus, UserRole } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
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
  Save,
  Search,
  Send,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

type EditableField =
  | "q1a"
  | "q1b"
  | "q2a"
  | "q2b"
  | "q3a"
  | "q3b"
  | "des30"
  | "des15"
  | "sha10"
  | "asg5";

interface RowState {
  studentId: bigint;
  q1a: string;
  q1b: string;
  q2a: string;
  q2b: string;
  q3a: string;
  q3b: string;
  des30: string;
  des15: string;
  sha10: string;
  asg5: string;
  submissionStatus: SubmissionStatus | null;
  savedStatus: "idle" | "saving" | "saved" | "error";
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const MAX: Record<EditableField, number> = {
  q1a: 10,
  q1b: 5,
  q2a: 10,
  q2b: 5,
  q3a: 10,
  q3b: 5,
  des30: 30,
  des15: 15,
  sha10: 10,
  asg5: 5,
};

const EDITABLE_FIELDS: EditableField[] = [
  "q1a",
  "q1b",
  "q2a",
  "q2b",
  "q3a",
  "q3b",
  "des30",
  "des15",
  "sha10",
  "asg5",
];

function parseNum(v: string): number {
  const n = Number.parseFloat(v);
  return Number.isNaN(n) ? 0 : n;
}

function calcRowTotal(
  row: Omit<RowState, "studentId" | "savedStatus" | "submissionStatus">,
): number {
  return (
    parseNum(row.q1a) +
    parseNum(row.q1b) +
    parseNum(row.q2a) +
    parseNum(row.q2b) +
    parseNum(row.q3a) +
    parseNum(row.q3b) +
    parseNum(row.des30) +
    parseNum(row.des15) +
    parseNum(row.sha10) +
    parseNum(row.asg5)
  );
}

function isFieldValid(field: EditableField, val: string): boolean {
  if (val === "") return true;
  const n = Number.parseFloat(val);
  return !Number.isNaN(n) && n >= 0 && n <= MAX[field];
}

function isRowComplete(row: RowState): boolean {
  return EDITABLE_FIELDS.every((f) => row[f] !== "" && isFieldValid(f, row[f]));
}

function makeEmptyRow(studentId: bigint): RowState {
  return {
    studentId,
    q1a: "",
    q1b: "",
    q2a: "",
    q2b: "",
    q3a: "",
    q3b: "",
    des30: "",
    des15: "",
    sha10: "",
    asg5: "",
    submissionStatus: null,
    savedStatus: "idle",
  };
}

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

const DEPARTMENTS_FALLBACK = [
  { code: "CS-IT", name: "Computer Science & Information Technology" },
  { code: "CSE-AI", name: "Computer Science & Engineering - AI" },
  { code: "EEE", name: "Electrical & Electronics Engineering" },
  { code: "CSE-A", name: "Computer Science & Engineering - A" },
  { code: "CSE-B", name: "Computer Science & Engineering - B" },
  { code: "CSE-C", name: "Computer Science & Engineering - C" },
  { code: "CSE-D", name: "Computer Science & Engineering - D" },
  { code: "ECE", name: "Electronics & Communication Engineering" },
  { code: "MECH", name: "Mechanical Engineering" },
];

// ─── Sub-components ──────────────────────────────────────────────────────────

function SelectField({
  label,
  value,
  onChange,
  children,
  disabled,
  "data-ocid": dataOcid,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  disabled?: boolean;
  "data-ocid"?: string;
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
          data-ocid={dataOcid}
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

function RowStatusBadge({ status }: { status: SubmissionStatus | null }) {
  if (!status || status === SubmissionStatus.Draft) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
        Draft
      </span>
    );
  }
  if (status === SubmissionStatus.Submitted) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary">
        Submitted
      </span>
    );
  }
  if (status === SubmissionStatus.Approved) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium bg-accent/10 text-accent">
        <Lock className="w-2.5 h-2.5" />
        Approved
      </span>
    );
  }
  if (status === SubmissionStatus.Rejected) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-destructive/10 text-destructive">
        Rejected
      </span>
    );
  }
  return null;
}

function SaveIndicator({ status }: { status: RowState["savedStatus"] }) {
  if (status === "saving")
    return <Loader2 className="w-3 h-3 animate-spin text-primary" />;
  if (status === "saved")
    return <CheckCircle2 className="w-3 h-3 text-accent" />;
  if (status === "error")
    return <XCircle className="w-3 h-3 text-destructive" />;
  return null;
}

// ─── Marks Table ─────────────────────────────────────────────────────────────

function MarksTable({
  students,
  rows,
  midLabel,
  onCellChange,
  onCellBlur,
  onSaveRow,
  readonly,
}: {
  students: Student[];
  rows: RowState[];
  midLabel: string;
  onCellChange: (
    studentId: bigint,
    field: EditableField,
    value: string,
  ) => void;
  onCellBlur: (studentId: bigint, field: EditableField) => void;
  onSaveRow: (studentId: bigint) => void;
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
      fieldIdx: number,
    ) => {
      let nextRow = rowIdx;
      let nextField = fieldIdx;

      if (e.key === "Tab") {
        e.preventDefault();
        if (e.shiftKey) {
          if (fieldIdx === 0) {
            nextRow = rowIdx - 1;
            nextField = EDITABLE_FIELDS.length - 1;
          } else {
            nextField = fieldIdx - 1;
          }
        } else {
          if (fieldIdx === EDITABLE_FIELDS.length - 1) {
            nextRow = rowIdx + 1;
            nextField = 0;
          } else {
            nextField = fieldIdx + 1;
          }
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        nextRow = rowIdx + 1;
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        nextRow = rowIdx - 1;
      } else {
        return;
      }

      const key = `${nextRow}-${EDITABLE_FIELDS[nextField]}`;
      inputRefs.current.get(key)?.focus();
    },
    [],
  );

  const rowMap = useMemo(() => {
    const m = new Map<bigint, RowState>();
    for (const r of rows) m.set(r.studentId, r);
    return m;
  }, [rows]);

  // Averages per column
  const avgs = useMemo(() => {
    if (!rows.length) return {} as Record<EditableField | "total", number>;
    const result = {} as Record<EditableField | "total", number>;
    for (const f of EDITABLE_FIELDS) {
      result[f] = rows.reduce((s, r) => s + parseNum(r[f]), 0) / rows.length;
    }
    result.total = rows.reduce((s, r) => s + calcRowTotal(r), 0) / rows.length;
    return result;
  }, [rows]);

  // Shared cell input renderer
  function CellInput({
    rowIdx,
    studentId,
    field,
    fieldIdx,
    value,
  }: {
    rowIdx: number;
    studentId: bigint;
    field: EditableField;
    fieldIdx: number;
    value: string;
  }) {
    const invalid = value !== "" && !isFieldValid(field, value);
    const empty = value === "";
    return readonly ? (
      <span className="tabular-nums">{value || "—"}</span>
    ) : (
      <div className="relative group flex justify-center">
        <input
          ref={(el) => setRef(`${rowIdx}-${field}`, el)}
          type="number"
          min={0}
          max={MAX[field]}
          step={0.5}
          value={value}
          onChange={(e) => onCellChange(studentId, field, e.target.value)}
          onBlur={() => onCellBlur(studentId, field)}
          onKeyDown={(e) => handleKeyDown(e, rowIdx, fieldIdx)}
          data-ocid={`marks.${field}_input.${rowIdx + 1}`}
          className={cn(
            "w-12 text-center tabular-nums border rounded px-1 py-1 text-xs",
            "focus:outline-none focus:ring-2 focus:ring-primary/40 bg-background",
            invalid && "border-destructive ring-1 ring-destructive",
            !invalid && empty && "border-chart-5/60 bg-chart-5/5",
            !invalid && !empty && "border-input",
          )}
        />
        {invalid && (
          <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 z-20 pointer-events-none bg-destructive text-destructive-foreground text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-focus-within:opacity-100 shadow">
            Max {MAX[field]}
          </span>
        )}
      </div>
    );
  }

  // Header styles
  const thBase =
    "px-2 py-2 text-center text-xs font-semibold border border-border/60 whitespace-nowrap";
  const thLevel1 = cn(thBase, "bg-primary text-primary-foreground");
  const thLevel2 = cn(thBase, "bg-primary/80 text-primary-foreground");
  const thLevel3 = cn(thBase, "bg-primary/60 text-primary-foreground");
  const thLeaf = cn(thBase, "bg-primary/40 text-primary-foreground");
  const thFixed = cn(thBase, "bg-muted/60 text-foreground sticky z-20");

  return (
    <div
      className="overflow-x-auto rounded border border-border"
      data-ocid="marks.table"
    >
      <table
        className="w-full text-xs border-collapse"
        style={{ minWidth: "1100px" }}
      >
        <thead>
          {/* Row 1: Mid label banner spanning all data cols */}
          <tr>
            <th
              rowSpan={4}
              className={cn(thFixed, "left-0 w-10")}
              style={{ zIndex: 30 }}
            >
              S.No
            </th>
            <th
              rowSpan={4}
              className={cn(thFixed, "left-10 w-28")}
              style={{ zIndex: 30 }}
            >
              Roll No.
            </th>
            <th
              rowSpan={4}
              className={cn(thFixed, "left-[9.5rem] min-w-[140px]")}
              style={{ zIndex: 30 }}
            >
              Student Name
            </th>
            <th colSpan={13} className={thLevel1}>
              {midLabel}
            </th>
            <th rowSpan={4} className={thFixed}>
              Status
            </th>
            {!readonly && (
              <th rowSpan={4} className={thFixed}>
                Save
              </th>
            )}
          </tr>

          {/* Row 2: QUESTION WISE + scalar columns */}
          <tr>
            <th colSpan={6} className={thLevel2}>
              QUESTION WISE
            </th>
            <th rowSpan={3} className={thLevel2}>
              DES
              <br />
              30M
            </th>
            <th rowSpan={3} className={thLevel2}>
              DES
              <br />
              15M
            </th>
            <th rowSpan={3} className={thLevel2}>
              SHA
              <br />
              10M
            </th>
            <th rowSpan={3} className={thLevel2}>
              ASG
              <br />
              5M
            </th>
            <th rowSpan={3} className={cn(thLevel2, "bg-primary/90")}>
              Total
            </th>
            <th rowSpan={3} className={cn(thLevel2, "bg-primary/90")}>
              Final
              <br />
              Marks
            </th>
            <th rowSpan={3} className={thLevel2}>
              &nbsp;
            </th>
          </tr>

          {/* Row 3: Q1, Q2, Q3 */}
          <tr>
            <th colSpan={2} className={thLevel3}>
              Q1
            </th>
            <th colSpan={2} className={thLevel3}>
              Q2
            </th>
            <th colSpan={2} className={thLevel3}>
              Q3
            </th>
          </tr>

          {/* Row 4: A/B leaf headers */}
          <tr>
            <th className={thLeaf}>
              A<br />
              <span className="font-normal opacity-80">(10)</span>
            </th>
            <th className={thLeaf}>
              B<br />
              <span className="font-normal opacity-80">(5)</span>
            </th>
            <th className={thLeaf}>
              A<br />
              <span className="font-normal opacity-80">(10)</span>
            </th>
            <th className={thLeaf}>
              B<br />
              <span className="font-normal opacity-80">(5)</span>
            </th>
            <th className={thLeaf}>
              A<br />
              <span className="font-normal opacity-80">(10)</span>
            </th>
            <th className={thLeaf}>
              B<br />
              <span className="font-normal opacity-80">(5)</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {students.map((student, idx) => {
            const row = rowMap.get(student.id) ?? makeEmptyRow(student.id);
            const hasAnyValue = EDITABLE_FIELDS.some((f) => row[f] !== "");
            const total = calcRowTotal(row);
            const finalMarks = total;
            const isBelowThreshold = hasAnyValue && total > 0 && total < 16;
            const isRowLocked =
              row.submissionStatus === SubmissionStatus.Approved ||
              row.submissionStatus === SubmissionStatus.Submitted;
            const rowReadonly = readonly || isRowLocked;
            const canSave =
              !rowReadonly &&
              hasAnyValue &&
              EDITABLE_FIELDS.every(
                (f) => row[f] === "" || isFieldValid(f, row[f]),
              ) &&
              row.savedStatus !== "saving";

            return (
              <tr
                key={String(student.id)}
                className={cn(
                  "border-b border-border last:border-0 hover:bg-muted/10",
                  isBelowThreshold
                    ? "below-threshold-row"
                    : idx % 2 === 1
                      ? "bg-muted/20"
                      : "",
                  isRowLocked && "opacity-75",
                )}
                data-ocid={`marks.item.${idx + 1}`}
              >
                {/* Sticky cols */}
                <td className="sticky left-0 z-10 bg-inherit px-2 py-2 text-muted-foreground font-mono text-xs text-center border-r border-border/40">
                  {idx + 1}
                </td>
                <td className="sticky left-10 z-10 bg-inherit px-2 py-2 font-mono text-xs text-foreground border-r border-border/40">
                  {student.rollNumber}
                </td>
                <td className="sticky left-[9.5rem] z-10 bg-inherit px-2 py-2 font-medium text-foreground min-w-0 border-r border-border/40">
                  <span className="truncate block max-w-[140px]">
                    {student.name}
                  </span>
                </td>

                {/* Q1 A/B */}
                <td className="px-1 py-1.5 text-center">
                  <CellInput
                    rowIdx={idx}
                    studentId={student.id}
                    field="q1a"
                    fieldIdx={0}
                    value={row.q1a}
                  />
                </td>
                <td className="px-1 py-1.5 text-center">
                  <CellInput
                    rowIdx={idx}
                    studentId={student.id}
                    field="q1b"
                    fieldIdx={1}
                    value={row.q1b}
                  />
                </td>

                {/* Q2 A/B */}
                <td className="px-1 py-1.5 text-center">
                  <CellInput
                    rowIdx={idx}
                    studentId={student.id}
                    field="q2a"
                    fieldIdx={2}
                    value={row.q2a}
                  />
                </td>
                <td className="px-1 py-1.5 text-center">
                  <CellInput
                    rowIdx={idx}
                    studentId={student.id}
                    field="q2b"
                    fieldIdx={3}
                    value={row.q2b}
                  />
                </td>

                {/* Q3 A/B */}
                <td className="px-1 py-1.5 text-center">
                  <CellInput
                    rowIdx={idx}
                    studentId={student.id}
                    field="q3a"
                    fieldIdx={4}
                    value={row.q3a}
                  />
                </td>
                <td className="px-1 py-1.5 text-center">
                  <CellInput
                    rowIdx={idx}
                    studentId={student.id}
                    field="q3b"
                    fieldIdx={5}
                    value={row.q3b}
                  />
                </td>

                {/* DES 30M */}
                <td className="px-1 py-1.5 text-center border-l border-border/40">
                  <CellInput
                    rowIdx={idx}
                    studentId={student.id}
                    field="des30"
                    fieldIdx={6}
                    value={row.des30}
                  />
                </td>
                {/* DES 15M */}
                <td className="px-1 py-1.5 text-center">
                  <CellInput
                    rowIdx={idx}
                    studentId={student.id}
                    field="des15"
                    fieldIdx={7}
                    value={row.des15}
                  />
                </td>
                {/* SHA 10M */}
                <td className="px-1 py-1.5 text-center">
                  <CellInput
                    rowIdx={idx}
                    studentId={student.id}
                    field="sha10"
                    fieldIdx={8}
                    value={row.sha10}
                  />
                </td>
                {/* ASG 5M */}
                <td className="px-1 py-1.5 text-center">
                  <CellInput
                    rowIdx={idx}
                    studentId={student.id}
                    field="asg5"
                    fieldIdx={9}
                    value={row.asg5}
                  />
                </td>

                {/* Total */}
                <td className="px-2 py-2 text-center font-semibold tabular-nums border-l border-border/40 bg-muted/10">
                  {hasAnyValue ? total.toFixed(1) : "—"}
                </td>

                {/* Final Marks (auto) */}
                <td className="px-2 py-2 text-center font-bold tabular-nums border-l border-border/40">
                  <div className="flex items-center justify-center gap-1">
                    <span
                      className={cn(
                        hasAnyValue && isBelowThreshold
                          ? "text-red-600"
                          : undefined,
                      )}
                    >
                      {hasAnyValue ? finalMarks.toFixed(1) : "—"}
                    </span>
                    <SaveIndicator status={row.savedStatus} />
                  </div>
                </td>

                {/* Spacer for rowspan alignment */}
                <td className="px-1 py-1.5 text-center border-l border-border/40" />

                {/* Status badge */}
                <td className="px-2 py-2 text-center">
                  <RowStatusBadge status={row.submissionStatus} />
                </td>

                {/* Save action */}
                {!readonly && (
                  <td className="px-2 py-2 text-center">
                    {isRowLocked ? (
                      <Lock className="w-3.5 h-3.5 text-muted-foreground mx-auto" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSaveRow(student.id)}
                        disabled={!canSave}
                        data-ocid={`marks.save_button.${idx + 1}`}
                        title="Save this row"
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-smooth",
                          "bg-primary/10 text-primary hover:bg-primary/20 border border-primary/30",
                          "disabled:opacity-40 disabled:cursor-not-allowed",
                        )}
                      >
                        <Save className="w-3 h-3" />
                        Save
                      </button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>

        <tfoot>
          <tr className="border-t-2 border-border bg-muted/30 text-muted-foreground text-xs font-medium">
            <td
              className="sticky left-0 z-10 bg-muted/30 px-2 py-2 text-center"
              colSpan={3}
            >
              Avg ({students.length})
            </td>
            {EDITABLE_FIELDS.map((f) => (
              <td key={f} className="px-1 py-2 text-center tabular-nums">
                {rows.length ? avgs[f]?.toFixed(1) : "—"}
              </td>
            ))}
            <td className="px-2 py-2 text-center tabular-nums font-semibold border-l border-border/40">
              {rows.length ? avgs.total?.toFixed(1) : "—"}
            </td>
            <td className="px-2 py-2 text-center tabular-nums font-semibold border-l border-border/40">
              {rows.length ? avgs.total?.toFixed(1) : "—"}
            </td>
            <td />
            <td />
            {!readonly && <td />}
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

  // Selectors — order: Branch → Semester → Subject → Mid
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  const [selectedSemester, setSelectedSemester] = useState<string>("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [selectedMid, setSelectedMid] = useState<string>("");

  // Roll number search (client-side filter) — activates once branch+semester selected
  const [searchRollNo, setSearchRollNo] = useState<string>("");

  // Local row states
  const [rowStates, setRowStates] = useState<RowState[]>([]);

  // Auth guard
  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  // ── Queries ──────────────────────────────────────────────────────────────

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

  // Load all subjects, filter client-side by selected branch
  const { data: allSubjects = [], isLoading: subjectsLoading } = useQuery<
    Subject[]
  >({
    queryKey: ["subjects"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getSubjects(null) as Promise<Subject[]>;
    },
    enabled: !!actor && !actorLoading,
  });

  // Departments list: prefer backend data, fallback to static list
  const deptList = useMemo(() => {
    if (departments.length > 0) return departments;
    return DEPARTMENTS_FALLBACK.map((d, i) => ({
      id: BigInt(i + 1),
      code: d.code,
      name: d.name,
    }));
  }, [departments]);

  // Selected department object
  const selectedDept = useMemo(
    () => deptList.find((d) => d.code === selectedBranch) ?? null,
    [deptList, selectedBranch],
  );

  // Subjects filtered by selected branch
  const filteredSubjects = useMemo(() => {
    if (!selectedBranch || !selectedDept) return allSubjects;
    return allSubjects.filter((s) => s.departmentId === selectedDept.id);
  }, [allSubjects, selectedBranch, selectedDept]);

  const selectedSubject = filteredSubjects.find(
    (s) => String(s.id) === selectedSubjectId,
  );

  const branchSemesterReady = !!selectedBranch && !!selectedSemester;

  const { data: students = [], isLoading: studentsLoading } = useQuery<
    Student[]
  >({
    queryKey: ["students", selectedBranch, selectedSemester],
    queryFn: async () => {
      if (!actor || !selectedBranch || !selectedSemester) return [];
      return actor.getStudents(
        selectedDept?.id ?? null,
        BigInt(selectedSemester),
        null,
      ) as Promise<Student[]>;
    },
    enabled: !!actor && !actorLoading && branchSemesterReady,
  });

  const filteredStudents = useMemo(() => {
    if (!searchRollNo.trim()) return students;
    const q = searchRollNo.trim().toLowerCase();
    return students.filter((s) => s.rollNumber.toLowerCase().includes(q));
  }, [students, searchRollNo]);

  const midTypeValue: MidType | null = selectedMid
    ? selectedMid === MidType.Mid1
      ? MidType.Mid1
      : MidType.Mid2
    : null;

  const midLabel =
    midTypeValue === MidType.Mid1
      ? "I-MID"
      : midTypeValue === MidType.Mid2
        ? "II-MID"
        : "MID";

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
        selectedDept?.id ?? null,
        BigInt(selectedSemester),
        null,
      );
    },
    enabled:
      !!actor &&
      !actorLoading &&
      !!selectedSubjectId &&
      !!midTypeValue &&
      branchSemesterReady,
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
        if (!entry) return makeEmptyRow(s.id);
        const qm = entry.questionMarks;
        const dm = entry.descriptiveMarks;
        return {
          ...makeEmptyRow(s.id),
          q1a: String(qm.q1a),
          q1b: String(qm.q1b),
          q2a: String(qm.q2a),
          q2b: String(qm.q2b),
          q3a: String(qm.q3a),
          q3b: String(qm.q3b),
          des30: String(dm.des30),
          des15: String(dm.des15),
          sha10: String(dm.sha10),
          asg5: String(dm.asg5),
          submissionStatus: entry.submissionStatus,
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
      row,
    }: { studentId: bigint; row: RowState }) => {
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
        questionMarks: {
          q1a: BigInt(Math.round(parseNum(row.q1a))),
          q1b: BigInt(Math.round(parseNum(row.q1b))),
          q2a: BigInt(Math.round(parseNum(row.q2a))),
          q2b: BigInt(Math.round(parseNum(row.q2b))),
          q3a: BigInt(Math.round(parseNum(row.q3a))),
          q3b: BigInt(Math.round(parseNum(row.q3b))),
        },
        descriptiveMarks: {
          des30: BigInt(Math.round(parseNum(row.des30))),
          des15: BigInt(Math.round(parseNum(row.des15))),
          sha10: BigInt(Math.round(parseNum(row.sha10))),
          asg5: BigInt(Math.round(parseNum(row.asg5))),
        },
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
    (studentId: bigint, field: EditableField, value: string) => {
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
    async (studentId: bigint, _field: EditableField) => {
      // Auto-save on blur if at least some fields are valid
      const row = rowStates.find((r) => r.studentId === studentId);
      if (!row) return;
      const anyFilled = EDITABLE_FIELDS.some((f) => row[f] !== "");
      if (!anyFilled) return;
      const invalidField = EDITABLE_FIELDS.find(
        (f) => row[f] !== "" && !isFieldValid(f, row[f]),
      );
      if (invalidField) return;

      setRowStates((prev) =>
        prev.map((r) =>
          r.studentId === studentId ? { ...r, savedStatus: "saving" } : r,
        ),
      );

      try {
        await saveMutation.mutateAsync({ studentId, row });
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

  const handleSaveRow = useCallback(
    async (studentId: bigint) => {
      const row = rowStates.find((r) => r.studentId === studentId);
      if (!row) return;

      setRowStates((prev) =>
        prev.map((r) =>
          r.studentId === studentId ? { ...r, savedStatus: "saving" } : r,
        ),
      );

      try {
        await saveMutation.mutateAsync({ studentId, row });
        setRowStates((prev) =>
          prev.map((r) =>
            r.studentId === studentId
              ? {
                  ...r,
                  savedStatus: "saved",
                  submissionStatus: SubmissionStatus.Draft,
                }
              : r,
          ),
        );
        toast.success("Row saved.");
        setTimeout(() => {
          setRowStates((prev) =>
            prev.map((r) =>
              r.studentId === studentId ? { ...r, savedStatus: "idle" } : r,
            ),
          );
        }, 2000);
      } catch (err) {
        setRowStates((prev) =>
          prev.map((r) =>
            r.studentId === studentId ? { ...r, savedStatus: "error" } : r,
          ),
        );
        toast.error(
          `Save failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        );
      }
    },
    [rowStates, saveMutation],
  );

  // ── Derived state ─────────────────────────────────────────────────────────

  const allValid = useMemo(() => {
    if (!rowStates.length) return false;
    return rowStates.every((r) => isRowComplete(r));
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

  // Reset subject when branch changes
  const handleBranchChange = useCallback((v: string) => {
    setSelectedBranch(v);
    setSelectedSubjectId("");
    setRowStates([]);
    setSearchRollNo("");
  }, []);

  // Reset subject+rows when semester changes
  const handleSemesterChange = useCallback((v: string) => {
    setSelectedSemester(v);
    setRowStates([]);
    setSearchRollNo("");
  }, []);

  if (authLoading || !user) return <PageSpinner />;

  const isTeacher =
    user.role === UserRole.SubjectTeacher ||
    user.role === UserRole.HOD ||
    user.role === UserRole.ClassTeacher;

  return (
    <Layout title="Marks Entry">
      <div className="max-w-[1400px] mx-auto space-y-5" data-ocid="marks.page">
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
          {["entry" as const, "submissions" as const].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              data-ocid={`marks.tab.${key}`}
              className={cn(
                "px-5 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px capitalize",
                activeTab === key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {key === "entry" ? "Marks Entry" : "My Submissions"}
            </button>
          ))}
        </div>

        {/* ── Entry Tab ── */}
        {activeTab === "entry" && (
          <div className="space-y-4">
            {/* Selectors — order: Branch → Semester → Subject → Mid → Roll Search */}
            <div className="bg-card border border-border rounded-lg p-4 flex flex-wrap gap-4 items-end">
              {/* Branch */}
              <SelectField
                label="Select Branch"
                value={selectedBranch}
                onChange={handleBranchChange}
                disabled={departmentsLoading}
                data-ocid="marks.branch_select"
              >
                <option value="">— choose branch —</option>
                {deptList.map((d) => (
                  <option key={String(d.id)} value={d.code}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </SelectField>

              {/* Semester — enabled once branch selected */}
              <SelectField
                label="Select Semester"
                value={selectedSemester}
                onChange={handleSemesterChange}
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

              {/* Subject — enabled once branch+semester selected */}
              <SelectField
                label="Select Subject"
                value={selectedSubjectId}
                onChange={(v) => {
                  setSelectedSubjectId(v);
                  setRowStates([]);
                }}
                disabled={!branchSemesterReady || subjectsLoading}
                data-ocid="marks.subject_select"
              >
                <option value="">— choose subject —</option>
                {filteredSubjects.map((s) => (
                  <option key={String(s.id)} value={String(s.id)}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </SelectField>

              {/* Mid — activates as soon as branch+semester selected */}
              <SelectField
                label="Select Mid"
                value={selectedMid}
                onChange={(v) => {
                  setSelectedMid(v);
                  setRowStates([]);
                }}
                disabled={!branchSemesterReady}
                data-ocid="marks.mid_select"
              >
                <option value="">— choose mid —</option>
                <option value={MidType.Mid1}>Mid-1</option>
                <option value={MidType.Mid2}>Mid-2</option>
              </SelectField>

              {/* Roll Number Search — activates as soon as branch+semester selected */}
              <RollSearchField
                value={searchRollNo}
                onChange={setSearchRollNo}
                disabled={!branchSemesterReady}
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
                  Select branch, semester, subject and mid to view marks
                </p>
                <p className="text-sm text-muted-foreground/70 mt-1">
                  Once branch and semester are selected, roll number search and
                  Mid selector activate.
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
                    <>
                      <MarksTable
                        students={filteredStudents}
                        rows={rowStates}
                        midLabel={midLabel}
                        onCellChange={handleCellChange}
                        onCellBlur={handleCellBlur}
                        onSaveRow={handleSaveRow}
                        readonly={isReadonly || !isTeacher}
                      />
                      {/* Legend */}
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        <span
                          className="inline-block w-3.5 h-3.5 rounded-sm bg-red-100 border-l-4 border-red-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Below pass threshold (&lt; 16/25)</span>
                      </div>
                    </>
                  )}

                  {/* Footer actions */}
                  {!tableLoading &&
                    filteredStudents.length > 0 &&
                    isTeacher &&
                    !isReadonly && (
                      <div className="flex items-center justify-between pt-2 flex-wrap gap-3 border-t border-border">
                        <p className="text-xs text-muted-foreground">
                          {allValid
                            ? "✓ All marks entered — ready to submit for approval."
                            : "Enter and save valid marks for all students to enable submission."}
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
