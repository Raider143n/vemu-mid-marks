import { ConfirmDialog } from "@/components/ConfirmDialog";
import Layout from "@/components/Layout";
import { toast } from "@/components/ToastProvider";
import { PageSpinner } from "@/components/ui/Spinner";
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
import { Building2, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

// ── Types ────────────────────────────────────────────────────────────────────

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
  maxMarks: "30",
};

const defaultDeptForm: DeptFormState = { name: "", code: "" };

// ── SubjectFormDialog ────────────────────────────────────────────────────────

interface SubjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departments: Department[];
  initial?: SubjectFormState;
  title: string;
  isPending: boolean;
  onSave: (form: SubjectFormState) => void;
}

function SubjectFormDialog({
  open,
  onOpenChange,
  departments,
  initial = defaultSubjectForm,
  title,
  isPending,
  onSave,
}: SubjectFormDialogProps) {
  const [form, setForm] = useState<SubjectFormState>(initial);

  const set =
    (k: keyof SubjectFormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const valid =
    form.name.trim() !== "" &&
    form.code.trim() !== "" &&
    form.departmentId !== "" &&
    Number(form.maxMarks) >= 1 &&
    Number(form.maxMarks) <= 100;

  return (
    <RadixDialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-ocid="subject.dialog" className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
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
              onChange={set("code")}
              placeholder="e.g. MATH301"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="subj-dept">
              Department <span className="text-destructive">*</span>
            </Label>
            <select
              id="subj-dept"
              data-ocid="subject.department_select"
              value={form.departmentId}
              onChange={set("departmentId")}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Select department…</option>
              {departments.map((d) => (
                <option key={String(d.id)} value={String(d.id)}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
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
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-ocid="subject.cancel_button"
          >
            Cancel
          </Button>
          <Button
            onClick={() => onSave(form)}
            disabled={!valid || isPending}
            data-ocid="subject.save_button"
          >
            {isPending ? "Saving…" : "Save"}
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
  onSave: (form: DeptFormState) => void;
}

function DeptFormDialog({
  open,
  onOpenChange,
  isPending,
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
              onChange={set("code")}
              placeholder="e.g. CSE"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-ocid="dept.cancel_button"
          >
            Cancel
          </Button>
          <Button
            onClick={() => onSave(form)}
            disabled={!valid || isPending}
            data-ocid="dept.save_button"
          >
            {isPending ? "Saving…" : "Save"}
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

  // ── Mutations ──────────────────────────────────────────────────────────────
  const addSubjectMutation = useMutation({
    mutationFn: async (input: SubjectInput) => {
      if (!actor) throw new Error("Not connected");
      const result = await actor.addSubject(input);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      toast.success("Subject added successfully");
      setAddOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateSubjectMutation = useMutation({
    mutationFn: async ({
      id,
      input,
    }: { id: SubjectId; input: SubjectInput }) => {
      if (!actor) throw new Error("Not connected");
      const result = await actor.updateSubject(id, input);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      toast.success("Subject updated successfully");
      setEditTarget(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteSubjectMutation = useMutation({
    mutationFn: async (id: SubjectId) => {
      if (!actor) throw new Error("Not connected");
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
      if (!actor) throw new Error("Not connected");
      const result = await actor.addDepartment(input);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Department added successfully");
      setDeptOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Dialog state ───────────────────────────────────────────────────────────
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Subject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);
  const [deptOpen, setDeptOpen] = useState(false);

  // ── Auth guard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  const isLoading = authLoading || subjectsLoading || deptsLoading;

  if (isLoading || !user) return <PageSpinner />;

  // ── Helpers ────────────────────────────────────────────────────────────────
  const deptName = (id: DepartmentId) =>
    departments.find((d) => d.id === id)?.name ?? "—";

  const handleSaveSubject = (form: SubjectFormState) => {
    const input: SubjectInput = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      departmentId: BigInt(form.departmentId),
      maxMarks: BigInt(form.maxMarks),
    };
    addSubjectMutation.mutate(input);
  };

  const handleUpdateSubject = (form: SubjectFormState) => {
    if (!editTarget) return;
    const input: SubjectInput = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      departmentId: BigInt(form.departmentId),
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
              onClick={() => setAddOpen(true)}
              data-ocid="subjects.add_button"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add Subject
            </Button>
          )}
        </div>

        {/* ── Subjects Table ── */}
        <div className="rounded-lg border border-border bg-card overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-border bg-muted/30">
            <h2 className="text-sm font-semibold text-foreground">
              All Subjects
            </h2>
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
                {subjects.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isHOD ? 6 : 5}
                      className="px-4 py-12 text-center text-muted-foreground"
                      data-ocid="subjects.empty_state"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-3xl">📚</span>
                        <span className="font-medium">
                          No subjects added yet
                        </span>
                        {isHOD && (
                          <span className="text-xs">
                            Click &ldquo;Add Subject&rdquo; to get started
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  subjects.map((s, idx) => (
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
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => setEditTarget(s)}
                              data-ocid={`subjects.edit_button.${idx + 1}`}
                              aria-label="Edit subject"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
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
            </div>
            {isHOD && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDeptOpen(true)}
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
        onOpenChange={setAddOpen}
        departments={departments}
        title="Add Subject"
        isPending={addSubjectMutation.isPending}
        onSave={handleSaveSubject}
      />

      {/* ── Edit Subject Dialog ── */}
      <SubjectFormDialog
        key={editTarget ? `edit-${String(editTarget.id)}` : "edit-closed"}
        open={editTarget !== null}
        onOpenChange={(o) => {
          if (!o) setEditTarget(null);
        }}
        departments={departments}
        initial={editInitial}
        title="Edit Subject"
        isPending={updateSubjectMutation.isPending}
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
        onOpenChange={setDeptOpen}
        isPending={addDeptMutation.isPending}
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
