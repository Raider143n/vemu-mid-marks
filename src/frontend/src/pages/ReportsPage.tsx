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
import type { ClassReport, ClassReportEntry, Subject } from "@/lib/types";
import { MidType } from "@/lib/types";
import { classifyGrade, computeFinalMark, formatMidType } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Download, FileSpreadsheet, FileText, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type ReportType = "class-wise" | "subject-wise";
type MidFilter = "mid1" | "mid2" | "final";

const INSTITUTION = "VEMU Institute of Technology (Autonomous), P. Kothakota";

function getEntryMark(
  entry: ClassReportEntry,
  mid: MidFilter,
): { exam: number; assignment: number; total: number } | null {
  if (mid === "mid1") {
    if (!entry.mid1Entry) return null;
    return {
      exam: Number(entry.mid1Entry.questionMarks),
      assignment: Number(entry.mid1Entry.assignmentMarks),
      total: Number(entry.mid1Entry.total),
    };
  }
  if (mid === "mid2") {
    if (!entry.mid2Entry) return null;
    return {
      exam: Number(entry.mid2Entry.questionMarks),
      assignment: Number(entry.mid2Entry.assignmentMarks),
      total: Number(entry.mid2Entry.total),
    };
  }
  return null;
}

function getFinalMark(entry: ClassReportEntry): number | null {
  if (entry.finalMarks) return Number(entry.finalMarks.finalMark);
  const m1 = entry.mid1Entry ? Number(entry.mid1Entry.total) : 0;
  const m2 = entry.mid2Entry ? Number(entry.mid2Entry.total) : 0;
  if (!entry.mid1Entry && !entry.mid2Entry) return null;
  return computeFinalMark(m1, m2);
}

function GradeBadge({ grade }: { grade: string }) {
  const color =
    grade === "A+"
      ? "bg-accent text-accent-foreground"
      : grade === "A"
        ? "bg-primary/10 text-primary"
        : grade === "B"
          ? "bg-chart-1/10 text-chart-1"
          : grade === "F"
            ? "bg-destructive/10 text-destructive"
            : "bg-secondary text-secondary-foreground";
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

export default function ReportsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { actor, isFetching: actorLoading } = useBackendActor();
  const printRef = useRef<HTMLDivElement>(null);

  const [reportType, setReportType] = useState<ReportType>("class-wise");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [section, setSection] = useState("");
  const [midFilter, setMidFilter] = useState<MidFilter>("mid1");
  const [report, setReport] = useState<ClassReport | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  if (authLoading || !user) return <PageSpinner />;

  async function handleGenerate() {
    if (!actor || !selectedSubjectId || !section.trim()) return;
    setGenerating(true);
    setGenerateError(null);
    setReport(null);
    try {
      const result = await actor.getClassReport(
        BigInt(selectedSubjectId),
        section.trim(),
      );
      setReport(result);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to generate report";
      setGenerateError(msg);
    } finally {
      setGenerating(false);
    }
  }

  function buildClassWiseRows() {
    if (!report) return [];
    return report.entries.map((entry) => {
      const marks = getEntryMark(entry, midFilter);
      const total = marks?.total ?? null;
      const grade = total !== null ? classifyGrade(total) : "—";
      return {
        rollNumber: entry.student.rollNumber,
        name: entry.student.name,
        exam: marks?.exam ?? "—",
        assignment: marks?.assignment ?? "—",
        total: total ?? "—",
        grade,
      };
    });
  }

  function buildSubjectWiseRows() {
    if (!report) return [];
    return report.entries.map((entry) => {
      const m1 = entry.mid1Entry ? Number(entry.mid1Entry.total) : null;
      const m2 = entry.mid2Entry ? Number(entry.mid2Entry.total) : null;
      const finalMark = getFinalMark(entry);
      const pass = finalMark !== null ? finalMark >= 15 : false;
      return {
        rollNumber: entry.student.rollNumber,
        name: entry.student.name,
        mid1Total: m1 ?? "—",
        mid2Total: m2 ?? "—",
        finalMark: finalMark ?? "—",
        pass,
      };
    });
  }

  const classWiseRows = buildClassWiseRows();
  const subjectWiseRows = buildSubjectWiseRows();

  function avgNum(vals: (number | string)[]): string {
    const nums = vals.filter((v) => typeof v === "number") as number[];
    if (!nums.length) return "—";
    return (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1);
  }

  // ── CSV Export ──────────────────────────────────────────────────────────────
  function exportToCSV() {
    if (!report) return;
    const subjectName = report.subject.name;
    const dateStr = new Date().toLocaleDateString("en-IN");
    const rows: string[][] = [];

    rows.push([INSTITUTION]);
    rows.push([
      reportType === "class-wise"
        ? "Class-wise Summary Report"
        : "Subject-wise Summary Report",
    ]);
    rows.push([
      `Subject: ${subjectName}`,
      `Section: ${report.section}`,
      `Generated: ${dateStr}`,
    ]);
    rows.push([]);

    if (reportType === "class-wise") {
      rows.push([
        "Roll Number",
        "Student Name",
        `Exam Marks (${formatMidType(midFilter === "mid1" ? MidType.Mid1 : MidType.Mid2)})`,
        "Assignment Marks",
        "Total",
        "Grade",
      ]);
      for (const r of classWiseRows) {
        rows.push([
          r.rollNumber,
          r.name,
          String(r.exam),
          String(r.assignment),
          String(r.total),
          r.grade,
        ]);
      }
      rows.push([]);
      rows.push([
        "",
        "Average",
        avgNum(classWiseRows.map((r) => r.exam)),
        avgNum(classWiseRows.map((r) => r.assignment)),
        avgNum(classWiseRows.map((r) => r.total)),
        "",
      ]);
    } else {
      rows.push([
        "Roll Number",
        "Student Name",
        "Mid-1 Total",
        "Mid-2 Total",
        "Final Mark",
        "Status",
      ]);
      for (const r of subjectWiseRows) {
        rows.push([
          r.rollNumber,
          r.name,
          String(r.mid1Total),
          String(r.mid2Total),
          String(r.finalMark),
          r.pass ? "Pass" : "Fail",
        ]);
      }
      rows.push([]);
      rows.push([
        "",
        "Average",
        avgNum(subjectWiseRows.map((r) => r.mid1Total)),
        avgNum(subjectWiseRows.map((r) => r.mid2Total)),
        avgNum(subjectWiseRows.map((r) => r.finalMark)),
        `${report.passCount}P / ${report.failCount}F`,
      ]);
    }

    const csv = rows
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportType === "class-wise" ? "class" : "subject"}-report-${report.section}-${dateStr.replace(/\//g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Excel report downloaded", {
      description: "CSV file saved successfully.",
    });
  }

  // ── Print / PDF Export ──────────────────────────────────────────────────────
  function exportToPDF() {
    if (!report) return;
    window.print();
    toast("PDF report generated", {
      description: "Use your browser's print dialog to save as PDF.",
    });
  }

  const selectedSubject = subjects.find(
    (s) => String(s.id) === selectedSubjectId,
  );
  const canGenerate = selectedSubjectId && section.trim() && !generating;

  return (
    <Layout title="Reports">
      {/* Print styles injected inline so no extra CSS file needed */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-report, #print-report * { visibility: visible; }
          #print-report { position: absolute; inset: 0; padding: 24px; }
          @page { size: A4 landscape; margin: 1cm; }
        }
      `}</style>

      <div data-ocid="reports.page" className="space-y-6 max-w-6xl mx-auto">
        {/* ── Generator Panel ─────────────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-md p-5">
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-4">
            Report Generator
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            {/* Report Type */}
            <div className="space-y-1.5">
              <Label
                htmlFor="report-type"
                className="text-xs font-medium text-muted-foreground"
              >
                Report Type
              </Label>
              <Select
                value={reportType}
                onValueChange={(v) => setReportType(v as ReportType)}
              >
                <SelectTrigger
                  id="report-type"
                  data-ocid="reports.report_type.select"
                  className="h-9 text-sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="class-wise">Class-wise Summary</SelectItem>
                  <SelectItem value="subject-wise">
                    Subject-wise Summary
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Subject */}
            <div className="space-y-1.5">
              <Label
                htmlFor="subject"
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
                    id="subject"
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

            {/* Section */}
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

            {/* Mid Selector */}
            <div className="space-y-1.5">
              <Label
                htmlFor="mid"
                className="text-xs font-medium text-muted-foreground"
              >
                Mid Exam
              </Label>
              <Select
                value={midFilter}
                onValueChange={(v) => setMidFilter(v as MidFilter)}
              >
                <SelectTrigger
                  id="mid"
                  data-ocid="reports.mid.select"
                  className="h-9 text-sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mid1">Mid-1</SelectItem>
                  <SelectItem value="mid2">Mid-2</SelectItem>
                  <SelectItem value="final">Final (Computed)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              data-ocid="reports.generate.primary_button"
              disabled={!canGenerate}
              onClick={handleGenerate}
              className="h-9 px-5 text-sm"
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

            {report && (
              <>
                <Button
                  variant="outline"
                  data-ocid="reports.export_csv.button"
                  onClick={exportToCSV}
                  className="h-9 px-4 text-sm gap-1.5"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Export Excel (CSV)
                </Button>
                <Button
                  variant="outline"
                  data-ocid="reports.export_pdf.button"
                  onClick={exportToPDF}
                  className="h-9 px-4 text-sm gap-1.5"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Export PDF
                </Button>
              </>
            )}
          </div>
        </div>

        {/* ── Error ───────────────────────────────────────────────────────── */}
        {generateError && (
          <div
            data-ocid="reports.error_state"
            className="rounded border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            {generateError}
          </div>
        )}

        {/* ── Loading skeleton ─────────────────────────────────────────────── */}
        {generating && (
          <div data-ocid="reports.loading_state" className="space-y-2">
            {(["s1", "s2", "s3", "s4", "s5", "s6"] as const).map((k) => (
              <Skeleton key={k} className="h-9 w-full rounded" />
            ))}
          </div>
        )}

        {/* ── Empty state ──────────────────────────────────────────────────── */}
        {!generating && !report && !generateError && (
          <div
            data-ocid="reports.empty_state"
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <Download className="h-10 w-10 text-muted-foreground/40 mb-4" />
            <p className="text-sm font-medium text-muted-foreground">
              Select a report type and generate to see results
            </p>
            <p className="text-xs text-muted-foreground/60 mt-1">
              Choose a subject, section, and mid exam, then click Generate
              Report
            </p>
          </div>
        )}

        {/* ── Preview Table ────────────────────────────────────────────────── */}
        {!generating && report && (
          <div
            id="print-report"
            ref={printRef}
            data-ocid="reports.preview.panel"
            className="bg-card border border-border rounded-md overflow-hidden"
          >
            {/* Table Header */}
            <div className="border-b border-border px-5 py-3 flex items-center justify-between bg-muted/30">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground print:block">
                  {INSTITUTION}
                </p>
                <h3 className="text-sm font-semibold text-foreground mt-0.5">
                  {reportType === "class-wise"
                    ? "Class-wise Summary"
                    : "Subject-wise Summary"}
                  {" — "}
                  {selectedSubject
                    ? `${selectedSubject.code} · ${selectedSubject.name}`
                    : ""}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Section:{" "}
                  <span className="font-medium text-foreground">
                    {report.section}
                  </span>
                  {reportType === "class-wise" && midFilter !== "final" && (
                    <>
                      {" · "}
                      Mid:{" "}
                      <span className="font-medium text-foreground">
                        {midFilter === "mid1" ? "Mid-1" : "Mid-2"}
                      </span>
                    </>
                  )}
                  {" · "}
                  <span className="text-muted-foreground">
                    {new Date().toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </p>
              </div>
              <div className="flex gap-3 text-xs text-right print:hidden">
                <div>
                  <p className="text-muted-foreground">Students</p>
                  <p className="font-semibold text-foreground">
                    {report.entries.length}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Pass</p>
                  <p className="font-semibold text-accent-foreground">
                    {String(report.passCount)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Fail</p>
                  <p className="font-semibold text-destructive">
                    {String(report.failCount)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Avg</p>
                  <p className="font-semibold text-foreground">
                    {String(report.averageMark)}
                  </p>
                </div>
              </div>
            </div>

            {/* Class-wise table */}
            {reportType === "class-wise" && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide w-10">
                        #
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Roll No
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Student Name
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Exam Marks
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Assignment
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Total
                      </th>
                      <th className="px-4 py-2.5 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Grade
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {classWiseRows.map((row, i) => (
                      <tr
                        key={row.rollNumber}
                        data-ocid={`reports.class_row.item.${i + 1}`}
                        className="border-b border-border/50 table-row-alt hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">
                          {i + 1}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                          {row.rollNumber}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-foreground">
                          {row.name}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {row.exam}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {row.assignment}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold">
                          {row.total}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <GradeBadge grade={row.grade} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-border bg-muted/40">
                      <td
                        colSpan={3}
                        className="px-4 py-2.5 text-xs font-semibold text-muted-foreground"
                      >
                        Average
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-sm font-semibold text-foreground">
                        {avgNum(classWiseRows.map((r) => r.exam))}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-sm font-semibold text-foreground">
                        {avgNum(classWiseRows.map((r) => r.assignment))}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-sm font-semibold text-foreground">
                        {avgNum(classWiseRows.map((r) => r.total))}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {/* Subject-wise table */}
            {reportType === "subject-wise" && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide w-10">
                        #
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Roll No
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Student Name
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Mid-1 Total
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Mid-2 Total
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Final Mark
                      </th>
                      <th className="px-4 py-2.5 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjectWiseRows.map((row, i) => (
                      <tr
                        key={row.rollNumber}
                        data-ocid={`reports.subject_row.item.${i + 1}`}
                        className="border-b border-border/50 table-row-alt hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">
                          {i + 1}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                          {row.rollNumber}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-foreground">
                          {row.name}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {row.mid1Total}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {row.mid2Total}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold">
                          {row.finalMark}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <PassFailBadge pass={row.pass} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-border bg-muted/40">
                      <td
                        colSpan={3}
                        className="px-4 py-2.5 text-xs font-semibold text-muted-foreground"
                      >
                        Average / Summary
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-sm font-semibold text-foreground">
                        {avgNum(subjectWiseRows.map((r) => r.mid1Total))}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-sm font-semibold text-foreground">
                        {avgNum(subjectWiseRows.map((r) => r.mid2Total))}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-sm font-semibold text-foreground">
                        {avgNum(subjectWiseRows.map((r) => r.finalMark))}
                      </td>
                      <td className="px-4 py-2.5 text-center text-xs font-medium text-muted-foreground">
                        {String(report.passCount)}P / {String(report.failCount)}
                        F
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {report.entries.length === 0 && (
              <div className="py-12 text-center text-sm text-muted-foreground">
                No entries found for this subject and section.
              </div>
            )}
          </div>
        )}

        {/* Stats badges when report available */}
        {!generating && report && (
          <div
            data-ocid="reports.stats.panel"
            className="flex flex-wrap gap-3 text-xs"
          >
            <Badge variant="secondary" className="gap-1.5 px-3 py-1.5">
              Total Students:{" "}
              <span className="font-semibold">{report.entries.length}</span>
            </Badge>
            <Badge variant="secondary" className="gap-1.5 px-3 py-1.5">
              Pass:{" "}
              <span className="font-semibold text-accent-foreground">
                {String(report.passCount)}
              </span>
            </Badge>
            <Badge variant="secondary" className="gap-1.5 px-3 py-1.5">
              Fail:{" "}
              <span className="font-semibold text-destructive">
                {String(report.failCount)}
              </span>
            </Badge>
            <Badge variant="secondary" className="gap-1.5 px-3 py-1.5">
              Average:{" "}
              <span className="font-semibold">
                {String(report.averageMark)}
              </span>
            </Badge>
            <Badge variant="secondary" className="gap-1.5 px-3 py-1.5">
              Pass Rate:{" "}
              <span className="font-semibold">
                {report.entries.length > 0
                  ? `${Math.round((Number(report.passCount) / report.entries.length) * 100)}%`
                  : "—"}
              </span>
            </Badge>
          </div>
        )}
      </div>
    </Layout>
  );
}
