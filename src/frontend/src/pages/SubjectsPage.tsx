import { ConfirmDialog } from "@/components/ConfirmDialog";
import Layout from "@/components/Layout";
import { toast } from "@/components/ToastProvider";
import { PageSpinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Dialog as RadixDialog,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import type {
  Department,
  DepartmentId,
  Subject,
  SubjectId,
  SubjectInput,
} from "@/lib/types";
import { UserRole } from "@/lib/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  Building2,
  Filter,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";

// ── Static fallback departments ───────────────────────────────────────────────
const STATIC_DEPARTMENTS: { code: string; name: string }[] = [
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

// ── Types ─────────────────────────────────────────────────────────────────────
interface SubjectFormState {
  name: string;
  code: string;
  departmentId: string;
  maxMarks: string;
}

interface DeptFormState {
  name: string;
  code: string;
}

const defaultSubjectForm: SubjectFormState = {
  name: "",
  code: "",
  departmentId: "",
  maxMarks: "25",
};

const defaultDeptForm: DeptFormState = { name: "", code: "" };

// ── SubjectFormDialog ─────────────────────────────────────────────────────────
interface SubjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departments: Department[];
  deptsLoading?: boolean;
  initial?: SubjectFormState;
  title: string;
  isPending: boolean;
  saveError: string | null;
  actorReady: boolean;
  actorInitializing: boolean;
  onSave: (form: SubjectFormState) => void;
}

function SubjectFormDialog({
  open,
  onOpenChange,
  departments,
  deptsLoading = false,
  initial = defaultSubjectForm,
  title,
  isPending,
  saveError,
  actorReady,
  actorInitializing,
  onSave,
}: SubjectFormDialogProps) {
  const [form, setForm] = useState<SubjectFormState>(initial);

  useEffect(() => {
    if (open) setForm(initial);
  }, [open, initial]);

  const set =
    (k: keyof SubjectFormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  // Always show all 9 departments — use backend list if available, else static fallback
  const deptOptions =
    departments.length > 0
      ? departments.map((d) => ({
          value: String(d.id),
          label: `${d.name} (${d.code})`,
        }))
      : STATIC_DEPARTMENTS.map((d) => ({
          value: d.code,
          label: `${d.name} (${d.code})`,
        }));

  const valid =
    form.name.trim() !== "" &&
    form.code.trim() !== "" &&
    form.departmentId !== "" &&
    Number(form.maxMarks) >= 1 &&
    Number(form.maxMarks) <= 100;

  const canSave = valid && actorReady && !actorInitializing && !isPending;

  return (
    <RadixDialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-ocid="subject.dialog" className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        {/* Connection status banner */}
        {actorInitializing && (
          <div
            data-ocid="subject.loading_state"
            className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
          >
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            Connecting to backend, please wait…
          </div>
        )}
        {!actorInitializing && !actorReady && (
          <div
            data-ocid="subject.error_state"
            className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            Not connected to backend. Please log in and try again.
          </div>
        )}

        {/* Inline save error */}
        {saveError && (
          <div
            data-ocid="subject.error_state"
            className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{saveError}</span>
          </div>
        )}

        <div className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="subj-name">
              Subject Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="subj-name"
              data-ocid="subject.name_input"
              value={form.name}
              onChange={set("name")}
              placeholder="e.g. Engineering Mathematics"
              disabled={isPending}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="subj-code">
              Subject Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="subj-code"
              data-ocid="subject.code_input"
              value={form.code}
              onChange={(e) =>
                setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))
              }
              placeholder="e.g. MATH301"
              disabled={isPending}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="subj-dept">
              Department <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <select
                id="subj-dept"
                data-ocid="subject.department_select"
                value={form.departmentId}
                onChange={set("departmentId")}
                disabled={deptsLoading || isPending}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed appearance-none pr-8"
              >
                <option value="">
                  {deptsLoading ? "Loading departments…" : "Select department…"}
                </option>
                {deptOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {deptsLoading && (
                <Loader2 className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
              )}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="subj-max">
              Max Marks <span className="text-destructive">*</span>
            </Label>
            <Input
              id="subj-max"
              data-ocid="subject.max_marks_input"
              type="number"
              min={1}
              max={100}
              value={form.maxMarks}
              onChange={set("maxMarks")}
              disabled={isPending}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            data-ocid="subject.cancel_button"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => onSave(form)}
            disabled={!canSave}
            data-ocid="subject.save_button"
          >
            {actorInitializing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Connecting…
              </>
            ) : isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Saving…
              </>
            ) : (
              "Save"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </RadixDialog>
  );
}

// ── DeptFormDialog ────────────────────────────────────────────────────────────
interface DeptFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  saveError: string | null;
  onSave: (form: DeptFormState) => void;
}

function DeptFormDialog({
  open,
  onOpenChange,
  isPending,
  saveError,
  onSave,
}: DeptFormDialogProps) {
  const [form, setForm] = useState<DeptFormState>(defaultDeptForm);

  useEffect(() => {
    if (open) setForm(defaultDeptForm);
  }, [open]);

  const set =
    (k: keyof DeptFormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const valid = form.name.trim() !== "" && form.code.trim() !== "";

  return (
    <RadixDialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-ocid="dept.dialog" className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add Department</DialogTitle>
        </DialogHeader>
        {saveError && (
          <div
            data-ocid="dept.error_state"
            className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{saveError}</span>
          </div>
        )}
        <div className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="dept-name">
              Department Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="dept-name"
              data-ocid="dept.name_input"
              value={form.name}
              onChange={set("name")}
              placeholder="e.g. Computer Science"
              disabled={isPending}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dept-code">
              Department Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="dept-code"
              data-ocid="dept.code_input"
              value={form.code}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  code: e.target.value.toUpperCase(),
                }))
              }
              placeholder="e.g. CSE"
              disabled={isPending}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            data-ocid="dept.cancel_button"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => onSave(form)}
            disabled={!valid || isPending}
            data-ocid="dept.save_button"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Saving…
              </>
            ) : (
              "Save"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </RadixDialog>
  );
}

// ── SubjectsPage ──────────────────────────────────────────────────────────────
export default function SubjectsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { actor, isFetching: actorFetching } = useBackendActor();
  const queryClient = useQueryClient();

  const isHOD = user?.role === UserRole.HOD;

  // ── Department filter state ────────────────────────────────────────────────
  const [filterDept, setFilterDept] = useState<string>("all");

  // ── Queries ────────────────────────────────────────────────────────────────
  const { data: subjects = [], isLoading: subjectsLoading } = useQuery<
    Subject[]
  >({
    queryKey: ["subjects"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getSubjects(null);
    },
    enabled: !!actor && !actorFetching,
  });

  const { data: departments = [], isLoading: deptsLoading } = useQuery<
    Department[]
  >({
    queryKey: ["departments"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getDepartments();
    },
    enabled: !!actor && !actorFetching,
  });

  // ── Dialog state ───────────────────────────────────────────────────────────
  const [addOpen, setAddOpen] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<Subject | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);
  const [deptOpen, setDeptOpen] = useState(false);
  const [deptError, setDeptError] = useState<string | null>(null);

  // ── Mutations ──────────────────────────────────────────────────────────────
  const addSubjectMutation = useMutation({
    mutationFn: async (input: SubjectInput) => {
      if (!actor)
        throw new Error(
          "Not connected to backend. Please log in and try again.",
        );
      const result = await actor.addSubject(input);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      toast.success("Subject added successfully");
      setAddOpen(false);
      setAddError(null);
    },
    onError: (e: Error) => {
      setAddError(e.message);
    },
  });

  const updateSubjectMutation = useMutation({
    mutationFn: async ({
      id,
      input,
    }: { id: SubjectId; input: SubjectInput }) => {
      if (!actor)
        throw new Error(
          "Not connected to backend. Please log in and try again.",
        );
      const result = await actor.updateSubject(id, input);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      toast.success("Subject updated successfully");
      setEditTarget(null);
      setEditError(null);
    },
    onError: (e: Error) => {
      setEditError(e.message);
    },
  });

  const deleteSubjectMutation = useMutation({
    mutationFn: async (id: SubjectId) => {
      if (!actor)
        throw new Error(
          "Not connected to backend. Please log in and try again.",
        );
      const result = await actor.deleteSubject(id);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      toast.success("Subject deleted");
      setDeleteTarget(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addDeptMutation = useMutation({
    mutationFn: async (input: { name: string; code: string }) => {
      if (!actor)
        throw new Error(
          "Not connected to backend. Please log in and try again.",
        );
      const result = await actor.addDepartment(input);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Department added successfully");
      setDeptOpen(false);
      setDeptError(null);
    },
    onError: (e: Error) => {
      setDeptError(e.message);
    },
  });

  // ── Auth guard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  const isLoading = authLoading || subjectsLoading;
  if (isLoading || !user) return <PageSpinner />;

  // ── Dept name resolver ─────────────────────────────────────────────────────
  const deptName = (id: DepartmentId) => {
    const backendDept = departments.find((d) => d.id === id);
    if (backendDept) return `${backendDept.name} (${backendDept.code})`;
    // Fallback: try matching by code if id doesn't match
    return departments.find((d) => String(d.id) === String(id))?.name ?? "—";
  };

  const deptCode = (id: DepartmentId) =>
    departments.find((d) => d.id === id)?.code ?? String(id);

  /**
   * Resolve departmentId from form value.
   * Numeric string → BigInt (from backend departments list).
   * Code string → look up matching backend dept ID, or BigInt(0) as sentinel.
   */
  const resolveDeptId = (formDeptId: string): bigint => {
    if (/^\d+$/.test(formDeptId)) return BigInt(formDeptId);
    const matched = departments.find((d) => d.code === formDeptId);
    if (matched) return matched.id;
    return BigInt(0);
  };

  // ── Filtered subjects ──────────────────────────────────────────────────────
  const filteredSubjects =
    filterDept === "all"
      ? subjects
      : subjects.filter((s) => {
          const code = deptCode(s.departmentId);
          return code === filterDept || String(s.departmentId) === filterDept;
        });

  // ── Filter department options (union of backend + static) ──────────────────
  const filterOptions: { value: string; label: string }[] = [
    { value: "all", label: "All Departments" },
    ...(departments.length > 0
      ? departments.map((d) => ({
          value: d.code,
          label: `${d.name} (${d.code})`,
        }))
      : STATIC_DEPARTMENTS.map((d) => ({
          value: d.code,
          label: `${d.name} (${d.code})`,
        }))),
  ];

  const handleSaveSubject = (form: SubjectFormState) => {
    setAddError(null);
    const input: SubjectInput = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      departmentId: resolveDeptId(form.departmentId),
      maxMarks: BigInt(form.maxMarks),
    };
    addSubjectMutation.mutate(input);
  };

  const handleUpdateSubject = (form: SubjectFormState) => {
    if (!editTarget) return;
    setEditError(null);
    const input: SubjectInput = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      departmentId: resolveDeptId(form.departmentId),
      maxMarks: BigInt(form.maxMarks),
    };
    updateSubjectMutation.mutate({ id: editTarget.id, input });
  };

  const editInitial = editTarget
    ? {
        name: editTarget.name,
        code: editTarget.code,
        departmentId: String(editTarget.departmentId),
        maxMarks: String(editTarget.maxMarks),
      }
    : defaultSubjectForm;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Layout title="Subjects">
      <div data-ocid="subjects.page" className="space-y-8">
        {/* ── Page Header ── */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-semibold text-foreground tracking-tight">
              Subjects
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage academic subjects across all departments
            </p>
          </div>
          {isHOD && (
            <Button
              type="button"
              onClick={() => {
                setAddError(null);
                setAddOpen(true);
              }}
              data-ocid="subjects.add_button"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add Subject
            </Button>
          )}
        </div>

        {/* ── Subjects Table ── */}
        <div className="rounded-lg border border-border bg-card overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-border bg-muted/30 flex flex-col sm:flex-row sm:items-center gap-3">
            <h2 className="text-sm font-semibold text-foreground flex-1">
              All Subjects
              {filteredSubjects.length > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">
                  {filteredSubjects.length}
                </Badge>
              )}
            </h2>
            {/* Department filter */}
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <select
                data-ocid="subjects.department_filter"
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className="rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring appearance-none min-w-[180px]"
              >
                {filterOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-ocid="subjects.table">
              <thead>
                <tr className="border-b border-border bg-muted/20">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    #
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Code
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Subject Name
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Department
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                    Max Marks
                  </th>
                  {isHOD && (
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isHOD ? 6 : 5}
                      className="px-4 py-12 text-center text-muted-foreground"
                      data-ocid="subjects.empty_state"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-3xl">📚</span>
                        <span className="font-medium">
                          {filterDept !== "all"
                            ? "No subjects for this department"
                            : "No subjects added yet"}
                        </span>
                        {isHOD && filterDept === "all" && (
                          <span className="text-xs">
                            Click &ldquo;Add Subject&rdquo; to get started
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredSubjects.map((s, idx) => (
                    <tr
                      key={String(s.id)}
                      data-ocid={`subjects.item.${idx + 1}`}
                      className={`border-b border-border last:border-0 transition-colors hover:bg-muted/20 ${
                        idx % 2 === 0 ? "bg-background" : "bg-muted/10"
                      }`}
                    >
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-medium text-primary">
                        {s.code}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {s.name}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {deptName(s.departmentId)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-foreground">
                        {String(s.maxMarks)}
                      </td>
                      {isHOD && (
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => {
                                setEditError(null);
                                setEditTarget(s);
                              }}
                              data-ocid={`subjects.edit_button.${idx + 1}`}
                              aria-label="Edit subject"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => setDeleteTarget(s)}
                              data-ocid={`subjects.delete_button.${idx + 1}`}
                              aria-label="Delete subject"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Departments Section ── */}
        <div className="rounded-lg border border-border bg-card overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-border bg-muted/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-foreground">
                Departments
              </h2>
              {departments.length > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {departments.length}
                </Badge>
              )}
            </div>
            {isHOD && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setDeptError(null);
                  setDeptOpen(true);
                }}
                data-ocid="departments.add_button"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Department
              </Button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-ocid="departments.table">
              <thead>
                <tr className="border-b border-border bg-muted/20">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    #
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Code
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Department Name
                  </th>
                </tr>
              </thead>
              <tbody>
                {departments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-10 text-center text-muted-foreground"
                      data-ocid="departments.empty_state"
                    >
                      <div className="flex flex-col items-center gap-1.5">
                        <span className="text-2xl">🏛️</span>
                        <span className="font-medium">No departments yet</span>
                        {isHOD && (
                          <span className="text-xs">
                            Click &ldquo;Add Department&rdquo; above
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  departments.map((d, idx) => (
                    <tr
                      key={String(d.id)}
                      data-ocid={`departments.item.${idx + 1}`}
                      className={`border-b border-border last:border-0 hover:bg-muted/20 transition-colors ${
                        idx % 2 === 0 ? "bg-background" : "bg-muted/10"
                      }`}
                    >
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                        {d.code}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {d.name}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Add Subject Dialog ── */}
      <SubjectFormDialog
        key={addOpen ? "add-open" : "add-closed"}
        open={addOpen}
        onOpenChange={(o) => {
          if (!o) setAddError(null);
          setAddOpen(o);
        }}
        departments={departments}
        deptsLoading={deptsLoading}
        title="Add Subject"
        isPending={addSubjectMutation.isPending}
        saveError={addError}
        actorReady={!!actor}
        actorInitializing={actorFetching}
        onSave={handleSaveSubject}
      />

      {/* ── Edit Subject Dialog ── */}
      <SubjectFormDialog
        key={editTarget ? `edit-${String(editTarget.id)}` : "edit-closed"}
        open={editTarget !== null}
        onOpenChange={(o) => {
          if (!o) {
            setEditTarget(null);
            setEditError(null);
          }
        }}
        departments={departments}
        deptsLoading={deptsLoading}
        initial={editInitial}
        title="Edit Subject"
        isPending={updateSubjectMutation.isPending}
        saveError={editError}
        actorReady={!!actor}
        actorInitializing={actorFetching}
        onSave={handleUpdateSubject}
      />

      {/* ── Delete Confirm Dialog ── */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title="Delete Subject"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deleteTarget) deleteSubjectMutation.mutate(deleteTarget.id);
        }}
      />

      {/* ── Add Department Dialog ── */}
      <DeptFormDialog
        open={deptOpen}
        onOpenChange={(o) => {
          if (!o) setDeptError(null);
          setDeptOpen(o);
        }}
        isPending={addDeptMutation.isPending}
        saveError={deptError}
        onSave={(form) =>
          addDeptMutation.mutate({
            name: form.name.trim(),
            code: form.code.trim().toUpperCase(),
          })
        }
      />
    </Layout>
  );
}
