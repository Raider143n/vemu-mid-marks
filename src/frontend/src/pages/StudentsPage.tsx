import { ConfirmDialog } from "@/components/ConfirmDialog";
import Layout from "@/components/Layout";
import { Badge } from "@/components/RoleBadge";
import { toast } from "@/components/ToastProvider";
import { PageSpinner, Spinner } from "@/components/ui/Spinner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import type {
  Department,
  DepartmentId,
  Student,
  StudentId,
  StudentInput,
} from "@/lib/types";
import { UserRole } from "@/lib/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const PAGE_SIZE = 10;
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

// Static fallback departments — always shown even if backend hasn't loaded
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

// ── Types ─────────────────────────────────────────────────────────────────

interface StudentFormState {
  rollNumber: string;
  name: string;
  departmentId: string;
  semester: string;
  section: string;
}

const emptyForm: StudentFormState = {
  rollNumber: "",
  name: "",
  departmentId: "",
  semester: "",
  section: "",
};

function studentToForm(s: Student): StudentFormState {
  return {
    rollNumber: s.rollNumber,
    name: s.name,
    departmentId: String(s.departmentId),
    semester: String(s.semester),
    section: s.section,
  };
}

function validateForm(f: StudentFormState): string | null {
  if (!f.rollNumber.trim()) return "Roll number is required.";
  if (!f.name.trim()) return "Full name is required.";
  if (!f.departmentId) return "Department is required.";
  const sem = Number(f.semester);
  if (!f.semester || Number.isNaN(sem) || sem < 1 || sem > 8)
    return "Semester must be between 1 and 8.";
  return null;
}

/**
 * Merge backend departments with static fallback.
 * If backend hasn't returned data, static list is used.
 * Backend items take precedence (matched by code) so real IDs are preserved.
 */
function mergeDepartments(
  backendDepts: Department[],
): Array<{ id: string; code: string; label: string }> {
  if (backendDepts.length > 0) {
    return backendDepts.map((d) => ({
      id: String(d.id),
      code: d.code,
      label: `${d.name} (${d.code})`,
    }));
  }
  // Static fallback — use code as id placeholder
  return STATIC_DEPARTMENTS.map((d) => ({
    id: d.code,
    code: d.code,
    label: `${d.name} (${d.code})`,
  }));
}

// ── Student Form Dialog ───────────────────────────────────────────────────

interface StudentFormDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  deptOptions: Array<{ id: string; code: string; label: string }>;
  initialValues?: Student;
  onSave: (form: StudentFormState) => void;
  isSaving: boolean;
  mode: "add" | "edit";
}

function StudentFormDialog({
  open,
  onOpenChange,
  deptOptions,
  initialValues,
  onSave,
  isSaving,
  mode,
}: StudentFormDialogProps) {
  const [form, setForm] = useState<StudentFormState>(emptyForm);
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(initialValues ? studentToForm(initialValues) : emptyForm);
      setFieldError(null);
    }
  }, [open, initialValues]);

  function set(key: keyof StudentFormState, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSave() {
    const err = validateForm(form);
    if (err) {
      setFieldError(err);
      return;
    }
    setFieldError(null);
    onSave(form);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-ocid="student_form.dialog">
        <DialogHeader>
          <DialogTitle>
            {mode === "add" ? "Add Student" : "Edit Student"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {/* Roll Number */}
          <div className="space-y-1.5">
            <Label htmlFor="sf-roll">
              Roll Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="sf-roll"
              value={form.rollNumber}
              onChange={(e) => set("rollNumber", e.target.value)}
              placeholder="e.g. 21VE1A0512"
              data-ocid="student_form.roll_number.input"
            />
          </div>

          {/* Full Name */}
          <div className="space-y-1.5">
            <Label htmlFor="sf-name">
              Full Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="sf-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Ravi Kumar"
              data-ocid="student_form.name.input"
            />
          </div>

          {/* Department */}
          <div className="space-y-1.5">
            <Label>
              Department <span className="text-destructive">*</span>
            </Label>
            <Select
              value={form.departmentId}
              onValueChange={(v) => set("departmentId", v)}
            >
              <SelectTrigger data-ocid="student_form.department.select">
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {deptOptions.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Semester + Section */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>
                Semester <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.semester}
                onValueChange={(v) => set("semester", v)}
              >
                <SelectTrigger data-ocid="student_form.semester.select">
                  <SelectValue placeholder="Sem" />
                </SelectTrigger>
                <SelectContent>
                  {SEMESTERS.map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      Semester {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sf-section">Section</Label>
              <Input
                id="sf-section"
                value={form.section}
                onChange={(e) => set("section", e.target.value.toUpperCase())}
                placeholder="e.g. A (optional)"
                maxLength={4}
                data-ocid="student_form.section.input"
              />
            </div>
          </div>

          {/* Field error */}
          {fieldError && (
            <p
              className="text-sm text-destructive"
              data-ocid="student_form.field_error"
            >
              {fieldError}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-ocid="student_form.cancel_button"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            data-ocid="student_form.submit_button"
          >
            {isSaving && <Spinner size="sm" className="mr-2" />}
            {mode === "add" ? "Add Student" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────

export default function StudentsPage() {
  const { user, isLoading: authLoading, role } = useAuth();
  const { actor, isFetching: actorLoading } = useBackendActor();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const isHOD = role === UserRole.HOD;
  const isClassTeacher = role === UserRole.ClassTeacher;
  const canEdit = isHOD || isClassTeacher;
  const canDelete = isHOD;

  // Redirect unauthenticated
  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  // ── Filters ────────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [filterDeptId, setFilterDeptId] = useState<string>("all");
  const [filterSemester, setFilterSemester] = useState<string>("all");
  const [page, setPage] = useState(1);

  // ── Dialog states ──────────────────────────────────────────────────
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  // ── Queries ────────────────────────────────────────────────────────
  const { data: backendDepts = [], isLoading: deptLoading } = useQuery<
    Department[]
  >({
    queryKey: ["departments"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getDepartments();
    },
    enabled: !!actor && !actorLoading,
  });

  // Always-available merged list (static fallback when backend empty)
  const deptOptions = useMemo(
    () => mergeDepartments(backendDepts),
    [backendDepts],
  );

  const deptId: DepartmentId | null =
    filterDeptId !== "all" ? BigInt(filterDeptId) : null;
  const sem: bigint | null =
    filterSemester !== "all" ? BigInt(filterSemester) : null;

  const { data: students = [], isLoading: studentsLoading } = useQuery<
    Student[]
  >({
    queryKey: ["students", filterDeptId, filterSemester],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getStudents(deptId, sem, null);
    },
    enabled: !!actor && !actorLoading,
  });

  // Client-side text search
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q),
    );
  }, [students, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  // Reset page when filters/search change
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally reset page on filter change
  useEffect(() => {
    setPage(1);
  }, [search, filterDeptId, filterSemester]);

  function deptLabel(id: DepartmentId): string {
    // Try from backend departments first
    const bd = backendDepts.find((dep) => dep.id === id);
    if (bd) return bd.code;
    // Fallback: id might equal a BigInt matching list position
    return String(id);
  }

  function clearFilters() {
    setSearch("");
    setFilterDeptId("all");
    setFilterSemester("all");
  }

  const hasActiveFilters =
    !!search || filterDeptId !== "all" || filterSemester !== "all";

  // ── Mutations ──────────────────────────────────────────────────────
  const addMutation = useMutation({
    mutationFn: async (form: StudentFormState) => {
      if (!actor) throw new Error("Not connected");
      const profile = await actor.getMyProfile();
      if (!profile) throw new Error("Profile not found");
      // If departmentId is a code string (static fallback), try to match backend dept
      let deptIdBigInt: bigint;
      const matchedDept = backendDepts.find(
        (d) =>
          String(d.id) === form.departmentId || d.code === form.departmentId,
      );
      if (matchedDept) {
        deptIdBigInt = matchedDept.id;
      } else {
        // Try parsing as number; if NaN backend will reject with a clear error
        const parsed = Number.parseInt(form.departmentId, 10);
        deptIdBigInt = BigInt(Number.isNaN(parsed) ? 0 : parsed);
      }
      const input: StudentInput = {
        userId: profile.principal,
        rollNumber: form.rollNumber.trim(),
        name: form.name.trim(),
        departmentId: deptIdBigInt,
        semester: BigInt(form.semester),
        section: form.section.trim().toUpperCase(),
      };
      const result = await actor.addStudent(input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast.success("Student added successfully.");
      setAddOpen(false);
    },
    onError: (err: Error) => {
      toast.error(err.message ?? "Failed to add student.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      form,
    }: {
      id: StudentId;
      form: StudentFormState;
    }) => {
      if (!actor) throw new Error("Not connected");
      const profile = await actor.getMyProfile();
      if (!profile) throw new Error("Profile not found");
      const matchedDept = backendDepts.find(
        (d) =>
          String(d.id) === form.departmentId || d.code === form.departmentId,
      );
      const deptIdBigInt = matchedDept
        ? matchedDept.id
        : BigInt(Number.parseInt(form.departmentId, 10) || 0);
      const input: StudentInput = {
        userId: profile.principal,
        rollNumber: form.rollNumber.trim(),
        name: form.name.trim(),
        departmentId: deptIdBigInt,
        semester: BigInt(form.semester),
        section: form.section.trim().toUpperCase(),
      };
      const result = await actor.updateStudent(id, input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast.success("Student updated successfully.");
      setEditTarget(null);
    },
    onError: (err: Error) => {
      toast.error(err.message ?? "Failed to update student.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: StudentId) => {
      if (!actor) throw new Error("Not connected");
      const result = await actor.deleteStudent(id);
      if (result.__kind__ === "err") throw new Error(result.err);
      return id;
    },
    onMutate: (id) => {
      setDeletingIds((prev) => new Set(prev).add(String(id)));
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast.success("Student removed.");
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(String(id));
        return next;
      });
    },
    onError: (err: Error, id) => {
      toast.error(err.message ?? "Failed to delete student.");
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(String(id));
        return next;
      });
    },
  });

  const isLoading =
    authLoading || actorLoading || deptLoading || studentsLoading;

  if (authLoading || !user) return <PageSpinner />;

  const colCount = canEdit ? 7 : 6;

  return (
    <Layout title="Students">
      {/* ── Page header ───────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-semibold text-foreground tracking-tight">
            Students
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage enrolled students across departments and semesters.
          </p>
        </div>
        {isHOD && (
          <Button
            type="button"
            onClick={() => setAddOpen(true)}
            data-ocid="students.add_button"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Student
          </Button>
        )}
      </div>

      {/* ── Filter bar ────────────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-md p-3 mb-4 flex flex-wrap gap-2 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or roll number…"
            className="pl-8 h-8 text-sm"
            data-ocid="students.search_input"
          />
        </div>

        {/* Department filter */}
        <div className="min-w-[200px]">
          <Select value={filterDeptId} onValueChange={setFilterDeptId}>
            <SelectTrigger
              className="h-8 text-sm"
              data-ocid="students.dept_filter.select"
            >
              <SelectValue placeholder="All Departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {deptOptions.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Semester filter */}
        <div className="min-w-[120px]">
          <Select value={filterSemester} onValueChange={setFilterSemester}>
            <SelectTrigger
              className="h-8 text-sm"
              data-ocid="students.semester_filter.select"
            >
              <SelectValue placeholder="All Semesters" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Semesters</SelectItem>
              {SEMESTERS.map((s) => (
                <SelectItem key={s} value={String(s)}>
                  Sem {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Clear filters */}
        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-muted-foreground hover:text-foreground gap-1"
            onClick={clearFilters}
            data-ocid="students.clear_filters.button"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      {/* ── Table ─────────────────────────────────────────────────── */}
      {isLoading ? (
        <PageSpinner />
      ) : (
        <div className="bg-card border border-border rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table
              className="w-full text-sm border-collapse"
              data-ocid="students.table"
            >
              <thead>
                <tr className="bg-muted/40 border-b border-border text-muted-foreground text-xs uppercase tracking-wide">
                  <th className="text-left px-4 py-2.5 font-semibold w-10">
                    #
                  </th>
                  <th className="text-left px-4 py-2.5 font-semibold">
                    Roll No.
                  </th>
                  <th className="text-left px-4 py-2.5 font-semibold">Name</th>
                  <th className="text-left px-4 py-2.5 font-semibold">
                    Department
                  </th>
                  <th className="text-center px-4 py-2.5 font-semibold">Sem</th>
                  <th className="text-center px-4 py-2.5 font-semibold">Sec</th>
                  {canEdit && (
                    <th className="text-right px-4 py-2.5 font-semibold">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td
                      colSpan={colCount}
                      className="text-center py-14 text-muted-foreground"
                      data-ocid="students.empty_state"
                    >
                      <div className="flex flex-col items-center gap-3">
                        <Search className="h-8 w-8 text-muted-foreground/30" />
                        <div>
                          <p className="font-medium text-foreground">
                            No students found
                          </p>
                          <p className="text-xs mt-0.5">
                            {hasActiveFilters
                              ? "Try adjusting your filters."
                              : "No students have been added yet."}
                          </p>
                        </div>
                        {isHOD && !hasActiveFilters && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setAddOpen(true)}
                            data-ocid="students.empty_add.button"
                          >
                            <Plus className="h-3.5 w-3.5 mr-1" />
                            Add First Student
                          </Button>
                        )}
                        {hasActiveFilters && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={clearFilters}
                            data-ocid="students.empty_clear_filters.button"
                          >
                            Clear filters
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginated.map((student, idx) => {
                    const globalIdx = (safePage - 1) * PAGE_SIZE + idx + 1;
                    const isDeleting = deletingIds.has(String(student.id));
                    return (
                      <tr
                        key={String(student.id)}
                        className="table-row-alt border-b border-border/60 last:border-b-0 hover:bg-muted/30 transition-colors"
                        data-ocid={`students.item.${globalIdx}`}
                      >
                        <td className="px-4 py-2.5 text-muted-foreground text-xs tabular-nums">
                          {globalIdx}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="font-mono text-xs font-semibold text-primary bg-primary/8 px-1.5 py-0.5 rounded">
                            {student.rollNumber}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-medium text-foreground truncate max-w-[200px]">
                          {student.name}
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[180px]">
                          {deptLabel(student.departmentId)}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <Badge variant="muted">
                            {String(student.semester)}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <span className="inline-flex items-center justify-center h-5 w-5 rounded bg-secondary text-secondary-foreground text-xs font-semibold">
                            {student.section || "–"}
                          </span>
                        </td>
                        {canEdit && (
                          <td className="px-4 py-2.5">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-primary"
                                onClick={() => setEditTarget(student)}
                                aria-label="Edit student"
                                data-ocid={`students.edit_button.${globalIdx}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              {canDelete && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                  onClick={() => setDeleteTarget(student)}
                                  disabled={isDeleting}
                                  aria-label="Delete student"
                                  data-ocid={`students.delete_button.${globalIdx}`}
                                >
                                  {isDeleting ? (
                                    <Spinner size="sm" />
                                  ) : (
                                    <Trash2 className="h-3.5 w-3.5" />
                                  )}
                                </Button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* ── Pagination ────────────────────────────────────────── */}
          {totalPages > 1 && (
            <div className="border-t border-border px-4 py-2.5 flex items-center justify-between bg-muted/20">
              <p className="text-xs text-muted-foreground">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length} students
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="h-7 text-xs"
                  data-ocid="students.pagination_prev"
                >
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-7 text-xs"
                  data-ocid="students.pagination_next"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Add Student Dialog ─────────────────────────────────────── */}
      <StudentFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        deptOptions={deptOptions}
        mode="add"
        onSave={(form) => addMutation.mutate(form)}
        isSaving={addMutation.isPending}
      />

      {/* ── Edit Student Dialog ────────────────────────────────────── */}
      <StudentFormDialog
        open={editTarget !== null}
        onOpenChange={(v) => {
          if (!v) setEditTarget(null);
        }}
        deptOptions={deptOptions}
        initialValues={editTarget ?? undefined}
        mode="edit"
        onSave={(form) => {
          if (editTarget) updateMutation.mutate({ id: editTarget.id, form });
        }}
        isSaving={updateMutation.isPending}
      />

      {/* ── Delete Confirm ─────────────────────────────────────────── */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(v) => {
          if (!v) setDeleteTarget(null);
        }}
        title="Remove Student"
        description={`Are you sure you want to remove ${
          deleteTarget?.name ?? "this student"
        }? This action cannot be undone.`}
        confirmLabel="Remove Student"
        destructive
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </Layout>
  );
}
