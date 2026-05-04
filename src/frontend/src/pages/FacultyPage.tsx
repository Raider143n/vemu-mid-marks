import { ConfirmDialog } from "@/components/ConfirmDialog";
import Layout from "@/components/Layout";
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
import type { Faculty, FacultyId, FacultyInput } from "@/lib/types";
import { UserRole } from "@/lib/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Pencil, Plus, Search, Trash2, UserCircle, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const PAGE_SIZE = 10;

const FACULTY_ROLES = ["ClassTeacher", "SubjectTeacher"] as const;

const DEPARTMENTS_LIST = [
  "CS-IT",
  "CSE-AI",
  "EEE",
  "CSE-A",
  "CSE-B",
  "CSE-C",
  "CSE-D",
  "ECE",
  "MECH",
] as const;

// ── Types ─────────────────────────────────────────────────────────────────

interface FacultyFormState {
  name: string;
  email: string;
  employeeId: string;
  department: string;
  role: string;
  phone: string;
}

const emptyForm: FacultyFormState = {
  name: "",
  email: "",
  employeeId: "",
  department: "",
  role: "",
  phone: "",
};

function facultyToForm(f: Faculty): FacultyFormState {
  return {
    name: f.name,
    email: f.email,
    employeeId: f.employeeId,
    department: f.department,
    role: f.role,
    phone: f.phone,
  };
}

function validateForm(f: FacultyFormState): string | null {
  if (!f.name.trim()) return "Full name is required.";
  if (!f.email.trim()) return "Email is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email))
    return "Enter a valid email address.";
  if (!f.employeeId.trim()) return "Employee ID is required.";
  if (!f.department.trim()) return "Department is required.";
  if (!f.role) return "Role is required.";
  return null;
}

function formatRole(role: string): string {
  if (role === "ClassTeacher") return "Class Teacher";
  if (role === "SubjectTeacher") return "Subject Teacher";
  return role;
}

// ── Faculty Form Dialog ────────────────────────────────────────────────────

interface FacultyFormDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initialValues?: Faculty;
  onSave: (form: FacultyFormState) => void;
  isSaving: boolean;
  mode: "add" | "edit";
}

function FacultyFormDialog({
  open,
  onOpenChange,
  initialValues,
  onSave,
  isSaving,
  mode,
}: FacultyFormDialogProps) {
  const [form, setForm] = useState<FacultyFormState>(emptyForm);
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(initialValues ? facultyToForm(initialValues) : emptyForm);
      setFieldError(null);
    }
  }, [open, initialValues]);

  function set(key: keyof FacultyFormState, value: string) {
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
      <DialogContent data-ocid="faculty_form.dialog">
        <DialogHeader>
          <DialogTitle>
            {mode === "add" ? "Add Faculty" : "Edit Faculty"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {/* Full Name */}
          <div className="space-y-1.5">
            <Label htmlFor="ff-name">
              Full Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="ff-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Dr. Ramesh Kumar"
              data-ocid="faculty_form.name.input"
            />
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="ff-email">
              Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="ff-email"
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="e.g. ramesh.kumar@vemu.ac.in"
              data-ocid="faculty_form.email.input"
            />
          </div>

          {/* Employee ID */}
          <div className="space-y-1.5">
            <Label htmlFor="ff-empid">
              Employee ID <span className="text-destructive">*</span>
            </Label>
            <Input
              id="ff-empid"
              value={form.employeeId}
              onChange={(e) => set("employeeId", e.target.value)}
              placeholder="e.g. VEMU-FAC-001"
              data-ocid="faculty_form.employee_id.input"
            />
          </div>

          {/* Department */}
          <div className="space-y-1.5">
            <Label>
              Department <span className="text-destructive">*</span>
            </Label>
            <Select
              value={form.department}
              onValueChange={(v) => set("department", v)}
            >
              <SelectTrigger data-ocid="faculty_form.department.select">
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS_LIST.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Role */}
          <div className="space-y-1.5">
            <Label>
              Role <span className="text-destructive">*</span>
            </Label>
            <Select value={form.role} onValueChange={(v) => set("role", v)}>
              <SelectTrigger data-ocid="faculty_form.role.select">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                {FACULTY_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {formatRole(r)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <Label htmlFor="ff-phone">Phone</Label>
            <Input
              id="ff-phone"
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="e.g. +91 98765 43210"
              data-ocid="faculty_form.phone.input"
            />
          </div>

          {fieldError && (
            <p
              className="text-sm text-destructive"
              data-ocid="faculty_form.field_error"
            >
              {fieldError}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-ocid="faculty_form.cancel_button"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            data-ocid="faculty_form.submit_button"
          >
            {isSaving && <Spinner size="sm" className="mr-2" />}
            {mode === "add" ? "Add Faculty" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Role Badge ─────────────────────────────────────────────────────────────

function RolePill({ role }: { role: string }) {
  const isClass = role === "ClassTeacher";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
        isClass ? "bg-primary/10 text-primary" : "bg-chart-1/10 text-chart-1"
      }`}
    >
      {formatRole(role)}
    </span>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function FacultyPage() {
  const { user, isLoading: authLoading, role } = useAuth();
  const { actor, isFetching: actorLoading } = useBackendActor();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const isHOD = role === UserRole.HOD;

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/" });
    if (!authLoading && user && user.role !== UserRole.HOD)
      navigate({ to: "/dashboard" });
  }, [user, authLoading, navigate]);

  // ── Filters ──────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [page, setPage] = useState(1);

  // ── Dialog states ─────────────────────────────────────────────────
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Faculty | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Faculty | null>(null);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  // ── Queries ───────────────────────────────────────────────────────
  const { data: facultyList = [], isLoading: facultyLoading } = useQuery<
    Faculty[]
  >({
    queryKey: ["faculty"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getFaculty();
    },
    enabled: !!actor && !actorLoading,
  });

  // Client-side filter + search
  const filtered = useMemo(() => {
    let list = facultyList;
    if (filterRole !== "all") {
      list = list.filter((f) => f.role === filterRole);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.email.toLowerCase().includes(q) ||
          f.employeeId.toLowerCase().includes(q) ||
          f.department.toLowerCase().includes(q),
      );
    }
    return list;
  }, [facultyList, search, filterRole]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const hasActiveFilters = !!search || filterRole !== "all";

  function clearFilters() {
    setSearch("");
    setFilterRole("all");
  }

  // ── Mutations ──────────────────────────────────────────────────────
  const addMutation = useMutation({
    mutationFn: async (form: FacultyFormState) => {
      if (!actor) throw new Error("Not connected");
      const input: FacultyInput = {
        name: form.name.trim(),
        email: form.email.trim(),
        employeeId: form.employeeId.trim(),
        department: form.department.trim(),
        role: form.role,
        phone: form.phone.trim(),
      };
      const result = await actor.addFaculty(input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["faculty"] });
      toast.success("Faculty member added successfully.");
      setAddOpen(false);
    },
    onError: (err: Error) => {
      toast.error(err.message ?? "Failed to add faculty.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      form,
    }: { id: FacultyId; form: FacultyFormState }) => {
      if (!actor) throw new Error("Not connected");
      const input: FacultyInput = {
        name: form.name.trim(),
        email: form.email.trim(),
        employeeId: form.employeeId.trim(),
        department: form.department.trim(),
        role: form.role,
        phone: form.phone.trim(),
      };
      const result = await actor.updateFaculty(id, input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["faculty"] });
      toast.success("Faculty member updated successfully.");
      setEditTarget(null);
    },
    onError: (err: Error) => {
      toast.error(err.message ?? "Failed to update faculty.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: FacultyId) => {
      if (!actor) throw new Error("Not connected");
      const result = await actor.deleteFaculty(id);
      if (result.__kind__ === "err") throw new Error(result.err);
      return id;
    },
    onMutate: (id) => {
      setDeletingIds((prev) => new Set(prev).add(String(id)));
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ["faculty"] });
      toast.success("Faculty member removed.");
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(String(id));
        return next;
      });
    },
    onError: (err: Error, id) => {
      toast.error(err.message ?? "Failed to delete faculty.");
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(String(id));
        return next;
      });
    },
  });

  const isLoading = authLoading || actorLoading || facultyLoading;

  if (authLoading || !user) return <PageSpinner />;

  return (
    <Layout title="Faculty">
      {/* ── Page header ──────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-semibold text-foreground tracking-tight">
            Faculty
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage faculty members, their roles, and department assignments.
          </p>
        </div>
        {isHOD && (
          <Button
            onClick={() => setAddOpen(true)}
            data-ocid="faculty.add_button"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Faculty
          </Button>
        )}
      </div>

      {/* ── Filter bar ───────────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-md p-3 mb-4 flex flex-wrap gap-2 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, ID or department…"
            className="pl-8 h-8 text-sm"
            data-ocid="faculty.search_input"
          />
        </div>

        {/* Role filter */}
        <div className="min-w-[160px]">
          <Select value={filterRole} onValueChange={setFilterRole}>
            <SelectTrigger
              className="h-8 text-sm"
              data-ocid="faculty.role_filter.select"
            >
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              {FACULTY_ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {formatRole(r)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-muted-foreground hover:text-foreground gap-1"
            onClick={clearFilters}
            data-ocid="faculty.clear_filters.button"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      {/* ── Table ────────────────────────────────────────────────── */}
      {isLoading ? (
        <PageSpinner />
      ) : (
        <div className="bg-card border border-border rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table
              className="w-full text-sm border-collapse"
              data-ocid="faculty.table"
            >
              <thead>
                <tr className="bg-muted/40 border-b border-border text-muted-foreground text-xs uppercase tracking-wide">
                  <th className="text-left px-4 py-2.5 font-semibold w-10">
                    #
                  </th>
                  <th className="text-left px-4 py-2.5 font-semibold">
                    Employee ID
                  </th>
                  <th className="text-left px-4 py-2.5 font-semibold">Name</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Email</th>
                  <th className="text-left px-4 py-2.5 font-semibold">
                    Department
                  </th>
                  <th className="text-left px-4 py-2.5 font-semibold">Role</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Phone</th>
                  {isHOD && (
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
                      colSpan={isHOD ? 8 : 7}
                      className="text-center py-14 text-muted-foreground"
                      data-ocid="faculty.empty_state"
                    >
                      <div className="flex flex-col items-center gap-3">
                        <UserCircle className="h-8 w-8 text-muted-foreground/30" />
                        <div>
                          <p className="font-medium text-foreground">
                            No faculty found
                          </p>
                          <p className="text-xs mt-0.5">
                            {hasActiveFilters
                              ? "Try adjusting your filters."
                              : "No faculty members have been added yet."}
                          </p>
                        </div>
                        {hasActiveFilters && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={clearFilters}
                            data-ocid="faculty.empty_clear_filters.button"
                          >
                            Clear filters
                          </Button>
                        )}
                        {!hasActiveFilters && isHOD && (
                          <Button
                            size="sm"
                            onClick={() => setAddOpen(true)}
                            data-ocid="faculty.empty_add.button"
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Add First Faculty Member
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginated.map((faculty, idx) => {
                    const globalIdx = (safePage - 1) * PAGE_SIZE + idx + 1;
                    const isDeleting = deletingIds.has(String(faculty.id));
                    return (
                      <tr
                        key={String(faculty.id)}
                        className="table-row-alt border-b border-border/60 last:border-b-0 hover:bg-muted/30 transition-colors"
                        data-ocid={`faculty.item.${globalIdx}`}
                      >
                        <td className="px-4 py-2.5 text-muted-foreground text-xs tabular-nums">
                          {globalIdx}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="font-mono text-xs font-semibold text-primary bg-primary/8 px-1.5 py-0.5 rounded">
                            {faculty.employeeId}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-medium text-foreground truncate max-w-[180px]">
                          {faculty.name}
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[200px]">
                          {faculty.email}
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[180px]">
                          {faculty.department}
                        </td>
                        <td className="px-4 py-2.5">
                          <RolePill role={faculty.role} />
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground">
                          {faculty.phone || "—"}
                        </td>
                        {isHOD && (
                          <td className="px-4 py-2.5">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-primary"
                                onClick={() => setEditTarget(faculty)}
                                aria-label="Edit faculty"
                                data-ocid={`faculty.edit_button.${globalIdx}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                onClick={() => setDeleteTarget(faculty)}
                                disabled={isDeleting}
                                aria-label="Delete faculty"
                                data-ocid={`faculty.delete_button.${globalIdx}`}
                              >
                                {isDeleting ? (
                                  <Spinner size="sm" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                              </Button>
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

          {/* ── Pagination ──────────────────────────────────────── */}
          {totalPages > 1 && (
            <div className="border-t border-border px-4 py-2.5 flex items-center justify-between bg-muted/20">
              <p className="text-xs text-muted-foreground">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length} faculty members
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="h-7 text-xs"
                  data-ocid="faculty.pagination_prev"
                >
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-7 text-xs"
                  data-ocid="faculty.pagination_next"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Add Faculty Dialog ──────────────────────────────────── */}
      <FacultyFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        mode="add"
        onSave={(form) => addMutation.mutate(form)}
        isSaving={addMutation.isPending}
      />

      {/* ── Edit Faculty Dialog ─────────────────────────────────── */}
      <FacultyFormDialog
        open={editTarget !== null}
        onOpenChange={(v) => {
          if (!v) setEditTarget(null);
        }}
        initialValues={editTarget ?? undefined}
        mode="edit"
        onSave={(form) => {
          if (editTarget) updateMutation.mutate({ id: editTarget.id, form });
        }}
        isSaving={updateMutation.isPending}
      />

      {/* ── Delete Confirm ──────────────────────────────────────── */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(v) => {
          if (!v) setDeleteTarget(null);
        }}
        title="Remove Faculty"
        description={`Are you sure you want to remove ${deleteTarget?.name ?? "this faculty member"}? This action cannot be undone.`}
        confirmLabel="Remove Faculty"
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
