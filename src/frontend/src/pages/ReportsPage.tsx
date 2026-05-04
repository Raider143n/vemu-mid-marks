import type {
  ClassReport,
  ClassReportEntry,
  Department,
  Subject,
} from "@/backend";
import Layout from "@/components/Layout";
import { toast } from "@/components/ToastProvider";
import { PageSpinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import { computeFinalMark } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import autoTable from "jspdf-autotable";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";

// ── jsPDF dynamic import wrapper ────────────────────────────────────────────
async function makePdf() {
  const { jsPDF } = await import("jspdf");
  return new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
}

// ── Constants ────────────────────────────────────────────────────────────────
const INSTITUTION = "VEMU Institute of Technology (Autonomous), P. Kothakota";
const PAGE_SIZE = 15;

const DEPARTMENTS = [
  "CS-IT",
  "CSE-AI",
  "EEE",
  "CSE-A",
  "CSE-B",
  "CSE-C",
  "CSE-D",
  "ECE",
  "MECH",
];

// ── Grade classification (out of 25) ────────────────────────────────────────
function classifyGrade(mark: number): string {
  const pct = (mark / 25) * 100;
  if (pct >= 90) return "A+";
  if (pct >= 75) return "A";
  if (pct >= 60) return "B";
  if (pct >= 40) return "C";
  return "F";
}

function getFinalMark(entry: ClassReportEntry): number | null {
  if (entry.finalMarks) return Number(entry.finalMarks.finalMark);
  const m1 = entry.mid1Entry ? Number(entry.mid1Entry.totalMarks) : null;
  const m2 = entry.mid2Entry ? Number(entry.mid2Entry.totalMarks) : null;
  if (m1 === null && m2 === null) return null;
  return computeFinalMark(m1 ?? 0, m2 ?? 0);
}

// ── Sub-components ───────────────────────────────────────────────────────────
function GradeBadge({ grade }: { grade: string }) {
  const color =
    grade === "A+"
      ? "bg-accent/20 text-accent-foreground"
      : grade === "A"
        ? "bg-primary/15 text-primary"
        : grade === "B"
          ? "bg-chart-5/15 text-chart-5"
          : grade === "C"
            ? "bg-chart-2/15 text-chart-2"
            : "bg-destructive/15 text-destructive";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${color}`}
    >
      {grade}
    </span>
  );
}

function PassFailBadge({ pass }: { pass: boolean }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
        pass
          ? "bg-accent/15 text-accent-foreground"
          : "bg-destructive/15 text-destructive"
      }`}
    >
      {pass ? "Pass" : "Fail"}
    </span>
  );
}

function SortTh({
  label,
  field,
  sortKey,
  onSort,
  align = "left",
}: {
  label: string;
  field: string;
  sortKey: string;
  onSort: (f: string) => void;
  align?: "left" | "right" | "center";
}) {
  const active = sortKey === field;
  return (
    <th
      className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wide select-none cursor-pointer hover:text-foreground transition-colors ${
        active ? "text-foreground" : "text-muted-foreground"
      } text-${align}`}
      onClick={() => onSort(field)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSort(field)}
      aria-label={`Sort by ${label}`}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <ArrowUpDown
          className={`h-3 w-3 ${active ? "text-primary" : "opacity-30"}`}
        />
      </span>
    </th>
  );
}

function Pagination({
  page,
  total,
  pageSize,
  onPage,
}: {
  page: number;
  total: number;
  pageSize: number;
  onPage: (p: number) => void;
}) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-2.5 border-t border-border bg-muted/20 text-xs text-muted-foreground">
      <span>
        Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}{" "}
        of {total}
      </span>
      <div className="flex gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-ocid="reports.pagination_prev"
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
          className="h-7 w-7 p-0"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        {Array.from({ length: pages }, (_, i) => i + 1)
          .filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1)
          .reduce<(number | "...")[]>((acc, p, i, arr) => {
            if (i > 0 && (arr[i - 1] as number) < p - 1) acc.push("...");
            acc.push(p);
            return acc;
          }, [])
          .map((p, i) =>
            p === "..." ? (
              <span key={`dot-dot-${String(i)}`} className="px-1">
                …
              </span>
            ) : (
              <Button
                key={p}
                type="button"
                variant={p === page ? "default" : "ghost"}
                size="sm"
                onClick={() => onPage(p as number)}
                className="h-7 w-7 p-0 text-xs"
              >
                {p}
              </Button>
            ),
          )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-ocid="reports.pagination_next"
          disabled={page === pages}
          onClick={() => onPage(page + 1)}
          className="h-7 w-7 p-0"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

// ── Row types ─────────────────────────────────────────────────────────────────
interface ClassRow {
  rollNumber: string;
  name: string;
  mid1Total: number | null;
  mid2Total: number | null;
  finalMark: number | null;
  grade: string;
  pass: boolean;
}

interface SubjectRow {
  subjectName: string;
  code: string;
  department: string;
  subjectId: bigint;
  departmentId: bigint;
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ReportsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { actor, isFetching: actorLoading } = useBackendActor();

  const [activeTab, setActiveTab] = useState<"class" | "subject">("class");

  // Class Report state
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [section, setSection] = useState("");
  const [report, setReport] = useState<ClassReport | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [classSortKey, setClassSortKey] = useState("rollNumber");
  const [classSortDir, setClassSortDir] = useState<"asc" | "desc">("asc");
  const [classPage, setClassPage] = useState(1);

  // Subject Report state
  const [selectedDept, setSelectedDept] = useState("");
  const [subjectSortKey, setSubjectSortKey] = useState("subjectName");
  const [subjectSortDir, setSubjectSortDir] = useState<"asc" | "desc">("asc");
  const [subjectPage, setSubjectPage] = useState(1);

  const { data: subjects = [], isLoading: subjectsLoading } = useQuery<
    Subject[]
  >({
    queryKey: ["subjects"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getSubjects(null);
    },
    enabled: !!actor && !actorLoading,
  });

  const { data: departments = [], isLoading: deptsLoading } = useQuery<
    Department[]
  >({
    queryKey: ["departments"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getDepartments();
    },
    enabled: !!actor && !actorLoading,
  });

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  // ── Computed rows (must be before early return) ──────────────────────────────
  const allClassRows: ClassRow[] = useMemo(() => {
    if (!report) return [];
    return report.entries.map((entry) => {
      const m1 = entry.mid1Entry ? Number(entry.mid1Entry.totalMarks) : null;
      const m2 = entry.mid2Entry ? Number(entry.mid2Entry.totalMarks) : null;
      const finalMark = getFinalMark(entry);
      const grade = finalMark !== null ? classifyGrade(finalMark) : "—";
      const pass = finalMark !== null && finalMark >= 16;
      return {
        rollNumber: entry.student.rollNumber,
        name: entry.student.name,
        mid1Total: m1,
        mid2Total: m2,
        finalMark,
        grade,
        pass,
      };
    });
  }, [report]);

  const sortedClassRows: ClassRow[] = useMemo(
    () =>
      [...allClassRows].sort((a, b) => {
        const av = a[classSortKey as keyof ClassRow] ?? "";
        const bv = b[classSortKey as keyof ClassRow] ?? "";
        const cmp =
          typeof av === "number" && typeof bv === "number"
            ? av - bv
            : String(av).localeCompare(String(bv));
        return classSortDir === "asc" ? cmp : -cmp;
      }),
    [allClassRows, classSortKey, classSortDir],
  );

  const allSubjectRows: SubjectRow[] = useMemo(() => {
    let filtered = subjects;
    if (selectedDept && selectedDept !== "all") {
      const deptObj = departments.find(
        (d) => d.name === selectedDept || d.code === selectedDept,
      );
      if (deptObj)
        filtered = subjects.filter(
          (s) => String(s.departmentId) === String(deptObj.id),
        );
    }
    return filtered.map((s) => {
      const deptObj = departments.find(
        (d) => String(d.id) === String(s.departmentId),
      );
      return {
        subjectName: s.name,
        code: s.code,
        department: deptObj
          ? `${deptObj.code} – ${deptObj.name}`
          : String(s.departmentId),
        subjectId: s.id,
        departmentId: s.departmentId,
      };
    });
  }, [subjects, departments, selectedDept]);

  const sortedSubjectRows: SubjectRow[] = useMemo(
    () =>
      [...allSubjectRows].sort((a, b) => {
        const av = String(a[subjectSortKey as keyof SubjectRow] ?? "");
        const bv = String(b[subjectSortKey as keyof SubjectRow] ?? "");
        return subjectSortDir === "asc"
          ? av.localeCompare(bv)
          : bv.localeCompare(av);
      }),
    [allSubjectRows, subjectSortKey, subjectSortDir],
  );

  if (authLoading || !user) return <PageSpinner />;

  // ── Class Report ────────────────────────────────────────────────────────────
  async function handleGenerateClass() {
    if (!actor || !selectedSubjectId || !section.trim()) return;
    setGenerating(true);
    setGenerateError(null);
    setReport(null);
    setClassPage(1);
    try {
      const result = await actor.getClassReport(
        BigInt(selectedSubjectId),
        section.trim(),
      );
      setReport(result);
    } catch (e) {
      setGenerateError(
        e instanceof Error ? e.message : "Failed to generate report",
      );
    } finally {
      setGenerating(false);
    }
  }

  // ── Sorting helpers ─────────────────────────────────────────────────────────
  function toggleClassSort(field: string) {
    if (classSortKey === field)
      setClassSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setClassSortKey(field);
      setClassSortDir("asc");
    }
    setClassPage(1);
  }

  function toggleSubjectSort(field: string) {
    if (subjectSortKey === field)
      setSubjectSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSubjectSortKey(field);
      setSubjectSortDir("asc");
    }
    setSubjectPage(1);
  }

  // ── Paged rows ─────────────────────────────────────────────────────────────────
  const pagedClassRows = sortedClassRows.slice(
    (classPage - 1) * PAGE_SIZE,
    classPage * PAGE_SIZE,
  );
  const pagedSubjectRows = sortedSubjectRows.slice(
    (subjectPage - 1) * PAGE_SIZE,
    subjectPage * PAGE_SIZE,
  );

  function avgNum(vals: (number | null)[]): string {
    const nums = vals.filter((v): v is number => v !== null);
    if (!nums.length) return "—";
    return (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1);
  }

  const selectedSubject = subjects.find(
    (s) => String(s.id) === selectedSubjectId,
  );

  // ── Excel Export ─────────────────────────────────────────────────────────────
  function exportToExcel() {
    const wb = XLSX.utils.book_new();
    const dateStr = new Date().toLocaleDateString("en-IN");

    if (activeTab === "class" && report) {
      const subjectLabel = selectedSubject
        ? `${selectedSubject.code} – ${selectedSubject.name}`
        : "";
      const headerMeta = [
        [INSTITUTION],
        ["Class-wise Report"],
        [
          `Subject: ${subjectLabel}`,
          `Section: ${report.section}`,
          `Date: ${dateStr}`,
        ],
        [],
      ];
      const tableHead = [
        [
          "#",
          "Roll No",
          "Name",
          "Mid-1 Total",
          "Mid-2 Total",
          "Final Mark",
          "Grade",
          "Status",
        ],
      ];
      const tableBody = allClassRows.map((r, i) => [
        i + 1,
        r.rollNumber,
        r.name,
        r.mid1Total ?? "—",
        r.mid2Total ?? "—",
        r.finalMark ?? "—",
        r.grade,
        r.pass ? "Pass" : "Fail",
      ]);
      const summary = [
        [],
        [
          "Summary",
          "",
          "",
          avgNum(allClassRows.map((r) => r.mid1Total)),
          avgNum(allClassRows.map((r) => r.mid2Total)),
          avgNum(allClassRows.map((r) => r.finalMark)),
          "",
          `${String(report.passCount)}P / ${String(report.failCount)}F`,
        ],
      ];
      const ws = XLSX.utils.aoa_to_sheet([
        ...headerMeta,
        ...tableHead,
        ...tableBody,
        ...summary,
      ]);
      XLSX.utils.book_append_sheet(wb, ws, "Class Report");
    } else if (activeTab === "subject") {
      const headerMeta = [
        [INSTITUTION],
        ["Subject-wise Report"],
        [`Department: ${selectedDept || "All"}, Date: ${dateStr}`],
        [],
      ];
      const tableHead = [["#", "Subject Name", "Code", "Department"]];
      const tableBody = allSubjectRows.map((r, i) => [
        i + 1,
        r.subjectName,
        r.code,
        r.department,
      ]);
      const ws = XLSX.utils.aoa_to_sheet([
        ...headerMeta,
        ...tableHead,
        ...tableBody,
      ]);
      XLSX.utils.book_append_sheet(wb, ws, "Subject Report");
    } else {
      return;
    }

    XLSX.writeFile(wb, `vemu-report-${dateStr.replace(/\//g, "-")}.xlsx`);
    toast("Excel exported", { description: ".xlsx file downloaded." });
  }

  // ── PDF Export ───────────────────────────────────────────────────────────────
  async function exportToPDF() {
    const dateStr = new Date().toLocaleDateString("en-IN");
    const doc = await makePdf();
    doc.setFontSize(10);
    doc.text(INSTITUTION, 14, 12);

    if (activeTab === "class" && report) {
      const subjectLabel = selectedSubject
        ? `${selectedSubject.code} – ${selectedSubject.name}`
        : "";
      doc.setFontSize(12);
      doc.text(`Class-wise Report — ${subjectLabel}`, 14, 20);
      doc.setFontSize(9);
      doc.text(`Section: ${report.section}  |  Generated: ${dateStr}`, 14, 26);

      autoTable(doc, {
        startY: 30,
        head: [
          [
            "#",
            "Roll No",
            "Student Name",
            "Mid-1",
            "Mid-2",
            "Final",
            "Grade",
            "Status",
          ],
        ],
        body: allClassRows.map((r, i) => [
          i + 1,
          r.rollNumber,
          r.name,
          r.mid1Total ?? "—",
          r.mid2Total ?? "—",
          r.finalMark ?? "—",
          r.grade,
          r.pass ? "Pass" : "Fail",
        ]),
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [42, 90, 178] },
        alternateRowStyles: { fillColor: [245, 247, 255] },
      });
    } else if (activeTab === "subject") {
      doc.setFontSize(12);
      doc.text(
        `Subject-wise Report — ${selectedDept || "All Departments"}`,
        14,
        20,
      );
      doc.setFontSize(9);
      doc.text(`Generated: ${dateStr}`, 14, 26);

      autoTable(doc, {
        startY: 30,
        head: [["#", "Subject Name", "Code", "Department"]],
        body: allSubjectRows.map((r, i) => [
          i + 1,
          r.subjectName,
          r.code,
          r.department,
        ]),
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [42, 90, 178] },
        alternateRowStyles: { fillColor: [245, 247, 255] },
      });
    } else {
      return;
    }

    doc.save(`vemu-report-${dateStr.replace(/\//g, "-")}.pdf`);
    toast("PDF exported", { description: ".pdf file downloaded." });
  }

  const canGenerate = selectedSubjectId && section.trim() && !generating;
  const hasClassData = !generating && !!report;
  const hasSubjectData = allSubjectRows.length > 0;

  // ── Department options: combine backend + hardcoded fallback ─────────────────
  const deptOptions: string[] =
    departments.length > 0 ? departments.map((d) => d.name) : DEPARTMENTS;

  return (
    <Layout title="Reports">
      <div data-ocid="reports.page" className="space-y-5 max-w-6xl mx-auto">
        {/* ── Tab Bar ──────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-md w-fit">
          <button
            type="button"
            data-ocid="reports.class_report.tab"
            onClick={() => setActiveTab("class")}
            className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${
              activeTab === "class"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Class Report
          </button>
          <button
            type="button"
            data-ocid="reports.subject_report.tab"
            onClick={() => setActiveTab("subject")}
            className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${
              activeTab === "subject"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Subject Report
          </button>
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* CLASS REPORT TAB */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "class" && (
          <>
            {/* Filter panel */}
            <div className="bg-card border border-border rounded-md p-5">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">
                Class Report Filters
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="class-subject"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Subject
                  </Label>
                  {subjectsLoading ? (
                    <Skeleton className="h-9 w-full rounded" />
                  ) : (
                    <Select
                      value={selectedSubjectId}
                      onValueChange={setSelectedSubjectId}
                    >
                      <SelectTrigger
                        id="class-subject"
                        data-ocid="reports.subject.select"
                        className="h-9 text-sm"
                      >
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((s) => (
                          <SelectItem key={String(s.id)} value={String(s.id)}>
                            {s.code} – {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="section"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Section
                  </Label>
                  <input
                    id="section"
                    data-ocid="reports.section.input"
                    type="text"
                    placeholder="e.g. A"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    className="input-institutional w-full h-9"
                  />
                </div>

                <div className="flex items-end">
                  <Button
                    type="button"
                    data-ocid="reports.generate.primary_button"
                    disabled={!canGenerate}
                    onClick={handleGenerateClass}
                    className="h-9 px-5 text-sm w-full sm:w-auto"
                  >
                    {generating ? (
                      <>
                        <RefreshCw className="mr-2 h-3.5 w-3.5 animate-spin" />
                        Generating…
                      </>
                    ) : (
                      "Generate Report"
                    )}
                  </Button>
                </div>
              </div>

              {hasClassData && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-border/50">
                  <Button
                    type="button"
                    variant="outline"
                    data-ocid="reports.export_excel.button"
                    onClick={exportToExcel}
                    className="h-8 px-3 text-xs gap-1.5"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Export Excel
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    data-ocid="reports.export_pdf.button"
                    onClick={() => void exportToPDF()}
                    className="h-8 px-3 text-xs gap-1.5"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Export PDF
                  </Button>
                </div>
              )}
            </div>

            {/* Error */}
            {generateError && (
              <div
                data-ocid="reports.error_state"
                className="rounded border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              >
                {generateError}
              </div>
            )}

            {/* Loading skeleton */}
            {generating && (
              <div data-ocid="reports.loading_state" className="space-y-2">
                {["s1", "s2", "s3", "s4", "s5"].map((k) => (
                  <Skeleton key={k} className="h-9 w-full rounded" />
                ))}
              </div>
            )}

            {/* Empty state */}
            {!generating && !report && !generateError && (
              <div
                data-ocid="reports.class.empty_state"
                className="flex flex-col items-center justify-center py-20 text-center bg-card border border-border rounded-md"
              >
                <Download className="h-10 w-10 text-muted-foreground/30 mb-4" />
                <p className="text-sm font-medium text-muted-foreground">
                  Select a subject and section to generate a class report
                </p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  All Mid-1, Mid-2, and Final marks will appear here
                </p>
              </div>
            )}

            {/* Summary badges */}
            {hasClassData && (
              <div
                data-ocid="reports.stats.panel"
                className="flex flex-wrap gap-2"
              >
                <Badge
                  variant="secondary"
                  className="gap-1 px-3 py-1.5 text-xs"
                >
                  Students:{" "}
                  <span className="font-semibold">
                    {report!.entries.length}
                  </span>
                </Badge>
                <Badge
                  variant="secondary"
                  className="gap-1 px-3 py-1.5 text-xs"
                >
                  Pass:{" "}
                  <span className="font-semibold text-accent-foreground">
                    {String(report!.passCount)}
                  </span>
                </Badge>
                <Badge
                  variant="secondary"
                  className="gap-1 px-3 py-1.5 text-xs"
                >
                  Fail:{" "}
                  <span className="font-semibold text-destructive">
                    {String(report!.failCount)}
                  </span>
                </Badge>
                <Badge
                  variant="secondary"
                  className="gap-1 px-3 py-1.5 text-xs"
                >
                  Average:{" "}
                  <span className="font-semibold">
                    {String(report!.averageMark)}
                  </span>
                </Badge>
                <Badge
                  variant="secondary"
                  className="gap-1 px-3 py-1.5 text-xs"
                >
                  Pass Rate:{" "}
                  <span className="font-semibold">
                    {report!.entries.length > 0
                      ? `${Math.round((Number(report!.passCount) / report!.entries.length) * 100)}%`
                      : "—"}
                  </span>
                </Badge>
              </div>
            )}

            {/* Class table */}
            {hasClassData && (
              <div className="bg-card border border-border rounded-md overflow-hidden">
                {/* Table title */}
                <div className="border-b border-border px-5 py-3 bg-muted/30">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {INSTITUTION}
                  </p>
                  <h3 className="text-sm font-semibold text-foreground mt-0.5">
                    Class-wise Report —{" "}
                    {selectedSubject
                      ? `${selectedSubject.code} · ${selectedSubject.name}`
                      : ""}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Section:{" "}
                    <span className="font-medium text-foreground">
                      {report!.section}
                    </span>
                    {" · "}
                    {new Date().toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide w-10">
                          #
                        </th>
                        <SortTh
                          label="Roll No"
                          field="rollNumber"
                          sortKey={classSortKey}
                          onSort={toggleClassSort}
                        />
                        <SortTh
                          label="Student Name"
                          field="name"
                          sortKey={classSortKey}
                          onSort={toggleClassSort}
                        />
                        <SortTh
                          label="Mid-1 Total"
                          field="mid1Total"
                          sortKey={classSortKey}
                          onSort={toggleClassSort}
                          align="right"
                        />
                        <SortTh
                          label="Mid-2 Total"
                          field="mid2Total"
                          sortKey={classSortKey}
                          onSort={toggleClassSort}
                          align="right"
                        />
                        <SortTh
                          label="Final Marks"
                          field="finalMark"
                          sortKey={classSortKey}
                          onSort={toggleClassSort}
                          align="right"
                        />
                        <SortTh
                          label="Grade"
                          field="grade"
                          sortKey={classSortKey}
                          onSort={toggleClassSort}
                          align="center"
                        />
                        <th className="px-4 py-2.5 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedClassRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="px-4 py-10 text-center text-sm text-muted-foreground"
                          >
                            No entries found for this subject and section.
                          </td>
                        </tr>
                      ) : (
                        pagedClassRows.map((row, i) => {
                          const absIndex = (classPage - 1) * PAGE_SIZE + i + 1;
                          const isBelowThreshold =
                            row.finalMark !== null && row.finalMark < 16;
                          return (
                            <tr
                              key={row.rollNumber}
                              data-ocid={`reports.class_row.item.${absIndex}`}
                              className={`border-b border-border/50 hover:bg-muted/30 transition-colors ${
                                isBelowThreshold
                                  ? "bg-red-50 border-l-4 border-l-red-400"
                                  : "table-row-alt"
                              }`}
                            >
                              <td className="px-4 py-2.5 text-xs text-muted-foreground">
                                {absIndex}
                              </td>
                              <td
                                className={`px-4 py-2.5 font-mono text-xs ${
                                  isBelowThreshold
                                    ? "text-red-700"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {row.rollNumber}
                              </td>
                              <td
                                className={`px-4 py-2.5 font-medium min-w-[160px] ${
                                  isBelowThreshold
                                    ? "text-red-800"
                                    : "text-foreground"
                                }`}
                              >
                                {row.name}
                              </td>
                              <td className="px-4 py-2.5 text-right tabular-nums">
                                {row.mid1Total ?? "—"}
                              </td>
                              <td className="px-4 py-2.5 text-right tabular-nums">
                                {row.mid2Total ?? "—"}
                              </td>
                              <td
                                className={`px-4 py-2.5 text-right tabular-nums font-semibold ${
                                  isBelowThreshold ? "text-red-700" : ""
                                }`}
                              >
                                {row.finalMark ?? "—"}
                              </td>
                              <td className="px-4 py-2.5 text-center">
                                <GradeBadge grade={row.grade} />
                              </td>
                              <td className="px-4 py-2.5 text-center">
                                <PassFailBadge pass={row.pass} />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {pagedClassRows.length > 0 && (
                      <tfoot>
                        <tr className="border-t-2 border-border bg-muted/40">
                          <td
                            colSpan={3}
                            className="px-4 py-2.5 text-xs font-semibold text-muted-foreground"
                          >
                            Average
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-sm font-semibold">
                            {avgNum(allClassRows.map((r) => r.mid1Total))}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-sm font-semibold">
                            {avgNum(allClassRows.map((r) => r.mid2Total))}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-sm font-semibold">
                            {avgNum(allClassRows.map((r) => r.finalMark))}
                          </td>
                          <td />
                          <td className="px-4 py-2.5 text-center text-xs font-medium text-muted-foreground">
                            {String(report!.passCount)}P /{" "}
                            {String(report!.failCount)}F
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>

                <Pagination
                  page={classPage}
                  total={allClassRows.length}
                  pageSize={PAGE_SIZE}
                  onPage={setClassPage}
                />

                {/* Legend */}
                <div className="flex items-center gap-2 px-5 py-2.5 border-t border-border/50 bg-muted/10 text-xs text-muted-foreground">
                  <span
                    className="inline-block w-3.5 h-3.5 rounded-sm bg-red-100 border-l-4 border-l-red-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Below pass threshold (&lt; 16/25 Final Marks)</span>
                </div>
              </div>
            )}
          </>
        )}

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* SUBJECT REPORT TAB */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "subject" && (
          <>
            {/* Filter panel */}
            <div className="bg-card border border-border rounded-md p-5">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">
                Subject Report Filters
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="dept"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Department
                  </Label>
                  {deptsLoading ? (
                    <Skeleton className="h-9 w-full rounded" />
                  ) : (
                    <Select
                      value={selectedDept}
                      onValueChange={(v) => {
                        setSelectedDept(v);
                        setSubjectPage(1);
                      }}
                    >
                      <SelectTrigger
                        id="dept"
                        data-ocid="reports.department.select"
                        className="h-9 text-sm"
                      >
                        <SelectValue placeholder="All departments" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        {deptOptions.map((d) => (
                          <SelectItem key={d} value={d}>
                            {d}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="flex items-end gap-2 sm:col-span-2">
                  <Button
                    type="button"
                    variant="outline"
                    data-ocid="reports.subject_export_excel.button"
                    onClick={exportToExcel}
                    disabled={!hasSubjectData}
                    className="h-9 px-3 text-sm gap-1.5"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Export Excel
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    data-ocid="reports.subject_export_pdf.button"
                    onClick={() => void exportToPDF()}
                    disabled={!hasSubjectData}
                    className="h-9 px-3 text-sm gap-1.5"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Export PDF
                  </Button>
                </div>
              </div>
            </div>

            {/* Subject table */}
            {subjectsLoading ? (
              <div
                data-ocid="reports.subject.loading_state"
                className="space-y-2"
              >
                {["s1", "s2", "s3"].map((k) => (
                  <Skeleton key={k} className="h-9 w-full rounded" />
                ))}
              </div>
            ) : allSubjectRows.length === 0 ? (
              <div
                data-ocid="reports.subject.empty_state"
                className="flex flex-col items-center justify-center py-20 text-center bg-card border border-border rounded-md"
              >
                <Download className="h-10 w-10 text-muted-foreground/30 mb-4" />
                <p className="text-sm font-medium text-muted-foreground">
                  No subjects found
                </p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  Add subjects via the Subjects management page
                </p>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-md overflow-hidden">
                <div className="border-b border-border px-5 py-3 bg-muted/30 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {INSTITUTION}
                    </p>
                    <h3 className="text-sm font-semibold text-foreground mt-0.5">
                      Subject-wise Report
                      {selectedDept && selectedDept !== "all"
                        ? ` — ${selectedDept}`
                        : " — All Departments"}
                    </h3>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {allSubjectRows.length} subjects
                  </Badge>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide w-10">
                          #
                        </th>
                        <SortTh
                          label="Subject Name"
                          field="subjectName"
                          sortKey={subjectSortKey}
                          onSort={toggleSubjectSort}
                        />
                        <SortTh
                          label="Code"
                          field="code"
                          sortKey={subjectSortKey}
                          onSort={toggleSubjectSort}
                        />
                        <SortTh
                          label="Department"
                          field="department"
                          sortKey={subjectSortKey}
                          onSort={toggleSubjectSort}
                        />
                      </tr>
                    </thead>
                    <tbody>
                      {pagedSubjectRows.map((row, i) => {
                        const absIndex = (subjectPage - 1) * PAGE_SIZE + i + 1;
                        return (
                          <tr
                            key={String(row.subjectId)}
                            data-ocid={`reports.subject_row.item.${absIndex}`}
                            className="border-b border-border/50 table-row-alt hover:bg-muted/30 transition-colors"
                          >
                            <td className="px-4 py-2.5 text-xs text-muted-foreground">
                              {absIndex}
                            </td>
                            <td className="px-4 py-2.5 font-medium text-foreground">
                              {row.subjectName}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                              {row.code}
                            </td>
                            <td className="px-4 py-2.5 text-sm text-muted-foreground">
                              {row.department}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  page={subjectPage}
                  total={allSubjectRows.length}
                  pageSize={PAGE_SIZE}
                  onPage={setSubjectPage}
                />
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
