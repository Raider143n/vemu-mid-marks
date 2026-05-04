import type { AnalyticsSummary, ClassReport, Subject } from "@/backend";
import Layout from "@/components/Layout";
import { PageSpinner } from "@/components/ui/Spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import { UserRole } from "@/lib/types";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardEdit,
  Clock,
  GraduationCap,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// ── Summary Card ──────────────────────────────────────────────────────────────

interface SummaryCardProps {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  colorClass: string;
  bgClass: string;
  loading?: boolean;
  ocid: string;
}

function SummaryCard({
  icon,
  label,
  value,
  colorClass,
  bgClass,
  loading,
  ocid,
}: SummaryCardProps) {
  return (
    <div
      data-ocid={ocid}
      className="bg-card border border-border rounded-md p-5 flex items-center gap-4 shadow-sm"
    >
      <div className={`${bgClass} ${colorClass} p-3 rounded-md flex-shrink-0`}>
        {icon}
      </div>
      <div className="min-w-0">
        {loading ? (
          <>
            <Skeleton className="h-7 w-16 mb-1" />
            <Skeleton className="h-4 w-28" />
          </>
        ) : (
          <>
            <p className="text-2xl font-bold font-display leading-tight">
              {value}
            </p>
            <p className="text-sm text-muted-foreground truncate">{label}</p>
          </>
        )}
      </div>
    </div>
  );
}

// ── Filter Row ────────────────────────────────────────────────────────────────

interface FilterRowProps {
  subjects: Subject[];
  subjectId: string;
  section: string;
  onSubjectChange: (v: string) => void;
  onSectionChange: (v: string) => void;
}

function FilterRow({
  subjects,
  subjectId,
  section,
  onSubjectChange,
  onSectionChange,
  semester,
  onSemesterChange,
}: FilterRowProps & {
  semester: string;
  onSemesterChange: (v: string) => void;
}) {
  const sections = ["A", "B", "C", "D"];
  const semesters = ["1", "2", "3", "4", "5", "6", "7", "8"];

  return (
    <div
      data-ocid="dashboard.filters"
      className="flex flex-wrap gap-3 items-center"
    >
      <select
        data-ocid="dashboard.subject_select"
        value={subjectId}
        onChange={(e) => onSubjectChange(e.target.value)}
        className="input-institutional text-sm min-w-[180px]"
      >
        <option value="">All Subjects</option>
        {subjects.map((s) => (
          <option key={String(s.id)} value={String(s.id)}>
            {s.name}
          </option>
        ))}
      </select>

      <select
        data-ocid="dashboard.section_select"
        value={section}
        onChange={(e) => onSectionChange(e.target.value)}
        className="input-institutional text-sm min-w-[140px]"
      >
        <option value="">All Sections</option>
        {sections.map((sec) => (
          <option key={sec} value={sec}>
            Section {sec}
          </option>
        ))}
      </select>

      <select
        data-ocid="dashboard.semester_select"
        value={semester}
        onChange={(e) => onSemesterChange(e.target.value)}
        className="input-institutional text-sm min-w-[140px]"
      >
        <option value="">All Semesters</option>
        {semesters.map((sem) => (
          <option key={sem} value={sem}>
            Semester {sem}
          </option>
        ))}
      </select>
    </div>
  );
}

// ── Performance Table ─────────────────────────────────────────────────────────

interface PerformanceRow {
  subject: string;
  section: string;
  mid1Avg: number;
  mid2Avg: number;
  overallAvg: number;
  passRate: number;
}

interface PerformanceTableProps {
  rows: PerformanceRow[];
  loading: boolean;
}

function PerformanceTable({ rows, loading }: PerformanceTableProps) {
  return (
    <div className="bg-card border border-border rounded-md overflow-hidden shadow-sm">
      <div className="px-5 py-4 border-b border-border flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-primary" />
        <h2 className="font-semibold font-display text-sm">
          Top Subjects by Average Marks
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/40 text-muted-foreground text-xs uppercase tracking-wide">
              <th className="px-4 py-3 text-left font-medium">Subject</th>
              <th className="px-4 py-3 text-left font-medium">Class</th>
              <th className="px-4 py-3 text-right font-medium">Mid-1 Avg</th>
              <th className="px-4 py-3 text-right font-medium">Mid-2 Avg</th>
              <th className="px-4 py-3 text-right font-medium">Overall Avg</th>
              <th className="px-4 py-3 text-right font-medium">Pass Rate</th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? ["sk-r1", "sk-r2", "sk-r3", "sk-r4"].map((rid) => (
                  <tr key={rid} className="border-t border-border">
                    {["sk-c1", "sk-c2", "sk-c3", "sk-c4", "sk-c5", "sk-c6"].map(
                      (cid) => (
                        <td key={cid} className="px-4 py-3">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ),
                    )}
                  </tr>
                ))
              : rows.length === 0
                ? null
                : rows.map((row, i) => (
                    <tr
                      key={`${row.subject}-${row.section}`}
                      data-ocid={`dashboard.perf_table.item.${i + 1}`}
                      className="border-t border-border table-row-alt hover:bg-muted/30 transition-smooth"
                    >
                      <td className="px-4 py-3 font-medium text-foreground">
                        {row.subject}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {row.section}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {row.mid1Avg.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {row.mid2Avg.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold">
                        {row.overallAvg.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                            row.passRate >= 80
                              ? "bg-accent/10 text-accent"
                              : row.passRate >= 50
                                ? "bg-chart-5/10 text-chart-5"
                                : "bg-destructive/10 text-destructive"
                          }`}
                        >
                          {row.passRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 && (
          <div
            data-ocid="dashboard.perf_table.empty_state"
            className="flex flex-col items-center justify-center py-12 gap-2 text-center"
          >
            <AlertCircle className="w-8 h-8 text-muted-foreground/50" />
            <p className="text-sm font-medium text-muted-foreground">
              No marks data available yet
            </p>
            <p className="text-xs text-muted-foreground/70">
              Performance data will appear once teachers enter and submit marks.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Marks Distribution BarChart ───────────────────────────────────────────────

interface MarksBarChartProps {
  report: ClassReport | null;
  loading: boolean;
}

const PLACEHOLDER_BARS = [
  { range: "0–5", count: 2 },
  { range: "6–10", count: 5 },
  { range: "11–15", count: 9 },
  { range: "16–20", count: 12 },
  { range: "21–25", count: 8 },
];

function buildDistribution(report: ClassReport | null) {
  if (!report || report.entries.length === 0) return PLACEHOLDER_BARS;

  const buckets: Record<string, number> = {
    "0–5": 0,
    "6–10": 0,
    "11–15": 0,
    "16–20": 0,
    "21–25": 0,
  };

  for (const entry of report.entries) {
    const mid1 = entry.mid1Entry ? Number(entry.mid1Entry.totalMarks) : null;
    const mid2 = entry.mid2Entry ? Number(entry.mid2Entry.totalMarks) : null;
    const best =
      mid1 !== null && mid2 !== null
        ? Math.max(mid1, mid2)
        : (mid1 ?? mid2 ?? 0);

    if (best <= 5) buckets["0–5"]++;
    else if (best <= 10) buckets["6–10"]++;
    else if (best <= 15) buckets["11–15"]++;
    else if (best <= 20) buckets["16–20"]++;
    else buckets["21–25"]++;
  }

  return Object.entries(buckets).map(([range, count]) => ({ range, count }));
}

function MarksBarChart({ report, loading }: MarksBarChartProps) {
  const data = useMemo(() => buildDistribution(report), [report]);
  const isPlaceholder = !report || report.entries.length === 0;

  return (
    <div className="bg-card border border-border rounded-md shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-primary" />
          <h2 className="font-semibold font-display text-sm">
            Marks Distribution
          </h2>
        </div>
        {isPlaceholder && (
          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
            Sample data
          </span>
        )}
      </div>
      <div className="p-4" data-ocid="dashboard.marks_chart">
        {loading ? (
          <Skeleton className="h-56 w-full rounded" />
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={data}
              margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="oklch(var(--border))"
                vertical={false}
              />
              <XAxis
                dataKey="range"
                tick={{ fontSize: 11, fill: "oklch(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "oklch(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  background: "oklch(var(--card))",
                  border: "1px solid oklch(var(--border))",
                  borderRadius: "var(--radius)",
                  fontSize: 12,
                }}
                cursor={{ fill: "oklch(var(--muted)/0.3)" }}
                formatter={(value: number) => [value, "Students"]}
              />
              <Bar
                dataKey="count"
                fill="oklch(var(--chart-1))"
                radius={[3, 3, 0, 0]}
                name="Students"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

// ── Pass/Fail PieChart ────────────────────────────────────────────────────────

interface PassFailPieChartProps {
  analytics: AnalyticsSummary | null;
  loading: boolean;
}

const RADIAN = Math.PI / 180;

function renderCustomLabel({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
}: {
  cx: number;
  cy: number;
  midAngle: number;
  innerRadius: number;
  outerRadius: number;
  percent: number;
}) {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={12}
      fontWeight={600}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

function PassFailPieChart({ analytics, loading }: PassFailPieChartProps) {
  const passRate = analytics ? Number(analytics.overallPassRate) : 72;
  const failRate = 100 - passRate;
  const isPlaceholder = !analytics;

  const pieData = [
    { name: "Pass", value: passRate },
    { name: "Fail", value: failRate },
  ];

  const PIE_COLORS = ["oklch(var(--chart-2))", "oklch(var(--destructive))"];

  return (
    <div className="bg-card border border-border rounded-md shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-primary" />
          <h2 className="font-semibold font-display text-sm">
            Pass / Fail Ratio
          </h2>
        </div>
        {isPlaceholder && (
          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
            Sample data
          </span>
        )}
      </div>
      <div
        className="p-4 flex flex-col items-center"
        data-ocid="dashboard.passfail_chart"
      >
        {loading ? (
          <Skeleton className="h-56 w-full rounded" />
        ) : (
          <>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  labelLine={false}
                  label={renderCustomLabel}
                >
                  {pieData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={
                        PIE_COLORS[pieData.indexOf(entry) % PIE_COLORS.length]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "oklch(var(--card))",
                    border: "1px solid oklch(var(--border))",
                    borderRadius: "var(--radius)",
                    fontSize: 12,
                  }}
                  formatter={(value: number) => [`${value}%`]}
                />
                <Legend
                  iconType="circle"
                  iconSize={10}
                  wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex items-center gap-6 mt-1">
              <div className="text-center">
                <p className="text-xl font-bold font-display text-chart-2">
                  {passRate}%
                </p>
                <p className="text-xs text-muted-foreground">Pass Rate</p>
              </div>
              <div className="w-px h-8 bg-border" />
              <div className="text-center">
                <p className="text-xl font-bold font-display text-destructive">
                  {failRate}%
                </p>
                <p className="text-xs text-muted-foreground">Fail Rate</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Derive performance rows from a ClassReport ────────────────────────────────

function buildPerformanceRows(report: ClassReport | null): PerformanceRow[] {
  if (!report || report.entries.length === 0) return [];

  let mid1Sum = 0;
  let mid1Count = 0;
  let mid2Sum = 0;
  let mid2Count = 0;

  for (const e of report.entries) {
    if (e.mid1Entry) {
      mid1Sum += Number(e.mid1Entry.totalMarks);
      mid1Count++;
    }
    if (e.mid2Entry) {
      mid2Sum += Number(e.mid2Entry.totalMarks);
      mid2Count++;
    }
  }

  const mid1Avg = mid1Count ? mid1Sum / mid1Count : 0;
  const mid2Avg = mid2Count ? mid2Sum / mid2Count : 0;
  const overallAvg = Number(report.averageMark);
  const total = Number(report.passCount) + Number(report.failCount);
  const passRate =
    total > 0 ? Math.round((Number(report.passCount) / total) * 100) : 0;

  return [
    {
      subject: report.subject.name,
      section: report.section,
      mid1Avg,
      mid2Avg,
      overallAvg,
      passRate,
    },
  ];
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { actor, isFetching: actorLoading } = useBackendActor();

  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
    if (
      !authLoading &&
      user &&
      user.role !== UserRole.HOD &&
      user.role !== UserRole.ClassTeacher
    )
      navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  // Analytics query
  const { data: analytics, isLoading: analyticsLoading } =
    useQuery<AnalyticsSummary>({
      queryKey: ["analytics"],
      queryFn: async () => {
        if (!actor) throw new Error("Actor not ready");
        return actor.getAnalytics();
      },
      enabled: !!actor && !actorLoading,
    });

  // Subjects query for filter dropdown
  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["subjects"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getSubjects(null);
    },
    enabled: !!actor && !actorLoading,
  });

  // Class report query based on filters
  const subjectForReport = subjects[0];
  const sectionForReport = selectedSection || "A";
  const subjectIdForReport = selectedSubjectId
    ? subjects.find((s) => String(s.id) === selectedSubjectId)
    : subjectForReport;

  const { data: classReport = null, isLoading: reportLoading } =
    useQuery<ClassReport | null>({
      queryKey: [
        "classReport",
        subjectIdForReport ? String(subjectIdForReport.id) : null,
        sectionForReport,
      ],
      queryFn: async () => {
        if (!actor || !subjectIdForReport) return null;
        return actor.getClassReport(subjectIdForReport.id, sectionForReport);
      },
      enabled: !!actor && !actorLoading && !!subjectIdForReport,
    });

  const performanceRows = useMemo(
    () => buildPerformanceRows(classReport),
    [classReport],
  );

  const chartsLoading = analyticsLoading || reportLoading;

  if (authLoading || !user) return <PageSpinner />;

  if (user.role !== UserRole.HOD && user.role !== UserRole.ClassTeacher) {
    return (
      <Layout title="Dashboard">
        <div
          data-ocid="dashboard.permission_error"
          className="flex flex-col items-center justify-center min-h-[40vh] gap-3"
        >
          <AlertCircle className="w-10 h-10 text-destructive" />
          <p className="text-lg font-semibold font-display">
            Insufficient Permissions
          </p>
          <p className="text-sm text-muted-foreground">
            This dashboard is only accessible to HOD and Class Teacher roles.
          </p>
        </div>
      </Layout>
    );
  }

  const summaryCards = [
    {
      icon: <Users className="w-5 h-5" />,
      label: "Total Students",
      value: analytics ? Number(analytics.totalStudents) : "—",
      colorClass: "text-primary",
      bgClass: "bg-primary/10",
      ocid: "dashboard.card_students",
    },
    {
      icon: <BookOpen className="w-5 h-5" />,
      label: "Total Subjects",
      value: analytics ? Number(analytics.totalSubjects) : "—",
      colorClass: "text-chart-1",
      bgClass: "bg-chart-1/10",
      ocid: "dashboard.card_subjects",
    },
    {
      icon: <Building2 className="w-5 h-5" />,
      label: "Total Departments",
      value: analytics ? Number(analytics.totalDepartments) : "—",
      colorClass: "text-accent",
      bgClass: "bg-accent/10",
      ocid: "dashboard.card_departments",
    },
    {
      icon: <Clock className="w-5 h-5" />,
      label: "Pending Approvals",
      value: analytics ? Number(analytics.pendingApprovals) : "—",
      colorClass: "text-chart-5",
      bgClass: "bg-chart-5/10",
      ocid: "dashboard.card_pending",
    },
    {
      icon: <CheckCircle2 className="w-5 h-5" />,
      label: "Overall Pass Rate",
      value: analytics ? `${Number(analytics.overallPassRate)}%` : "—",
      colorClass: "text-chart-2",
      bgClass: "bg-chart-2/10",
      ocid: "dashboard.card_passrate",
    },
  ];

  return (
    <Layout title="Dashboard">
      <div data-ocid="dashboard.page" className="space-y-6">
        {/* Page header */}
        <div>
          <h1 className="text-xl font-bold font-display text-foreground">
            {user.role === UserRole.HOD
              ? "HOD Dashboard"
              : "Class Teacher Dashboard"}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Overview of academic performance and marks management.
          </p>
        </div>

        {/* Summary Cards */}
        <section
          data-ocid="dashboard.summary_section"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4"
        >
          {summaryCards.map((card) => (
            <SummaryCard key={card.ocid} {...card} loading={analyticsLoading} />
          ))}
        </section>

        {/* Quick Actions — HOD only */}
        {user.role === UserRole.HOD && (
          <section data-ocid="dashboard.quick_actions_section">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Link to="/students" data-ocid="dashboard.quick_add_student.link">
                <div className="bg-card border border-border rounded-md p-4 flex items-center gap-3 shadow-sm hover:border-primary/40 hover:shadow-md transition-smooth cursor-pointer group">
                  <div className="bg-primary/10 text-primary p-2.5 rounded-md flex-shrink-0 group-hover:bg-primary/20 transition-smooth">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold font-display text-foreground text-sm">
                      Add Student
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate hidden sm:block">
                      Enroll a new student
                    </p>
                  </div>
                </div>
              </Link>
              <Link to="/faculty" data-ocid="dashboard.quick_add_faculty.link">
                <div className="bg-card border border-border rounded-md p-4 flex items-center gap-3 shadow-sm hover:border-chart-1/40 hover:shadow-md transition-smooth cursor-pointer group">
                  <div className="bg-chart-1/10 text-chart-1 p-2.5 rounded-md flex-shrink-0 group-hover:bg-chart-1/20 transition-smooth">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold font-display text-foreground text-sm">
                      Add Faculty
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate hidden sm:block">
                      Register faculty member
                    </p>
                  </div>
                </div>
              </Link>
              <Link to="/subjects" data-ocid="dashboard.quick_add_subject.link">
                <div className="bg-card border border-border rounded-md p-4 flex items-center gap-3 shadow-sm hover:border-accent/40 hover:shadow-md transition-smooth cursor-pointer group">
                  <div className="bg-accent/10 text-accent p-2.5 rounded-md flex-shrink-0 group-hover:bg-accent/20 transition-smooth">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold font-display text-foreground text-sm">
                      Add Subject
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate hidden sm:block">
                      Add a new subject
                    </p>
                  </div>
                </div>
              </Link>
              <Link to="/marks" data-ocid="dashboard.quick_marks_entry.link">
                <div className="bg-card border border-border rounded-md p-4 flex items-center gap-3 shadow-sm hover:border-chart-5/40 hover:shadow-md transition-smooth cursor-pointer group">
                  <div className="bg-chart-5/10 text-chart-5 p-2.5 rounded-md flex-shrink-0 group-hover:bg-chart-5/20 transition-smooth">
                    <ClipboardEdit className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold font-display text-foreground text-sm">
                      Marks Entry
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate hidden sm:block">
                      Enter student marks
                    </p>
                  </div>
                </div>
              </Link>
            </div>
          </section>
        )}

        {/* Filters */}
        <section data-ocid="dashboard.filters_section">
          <FilterRow
            subjects={subjects}
            subjectId={selectedSubjectId}
            section={selectedSection}
            onSubjectChange={setSelectedSubjectId}
            onSectionChange={setSelectedSection}
            semester={selectedSemester}
            onSemesterChange={setSelectedSemester}
          />
        </section>

        {/* Charts Row */}
        <section
          data-ocid="dashboard.charts_section"
          className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        >
          <MarksBarChart report={classReport} loading={chartsLoading} />
          <PassFailPieChart
            analytics={analytics ?? null}
            loading={analyticsLoading}
          />
        </section>

        {/* Performance Table */}
        <section data-ocid="dashboard.table_section">
          <PerformanceTable rows={performanceRows} loading={reportLoading} />
        </section>
      </div>
    </Layout>
  );
}
