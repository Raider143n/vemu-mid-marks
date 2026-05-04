import { useAuth } from "@/lib/auth";
import { UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatRole } from "@/lib/utils";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  BookOpen,
  CheckSquare,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Users,
  X,
} from "lucide-react";
import type { ComponentType } from "react";

interface NavItem {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  ocid: string;
}

const navByRole: Record<UserRole, NavItem[]> = {
  [UserRole.HOD]: [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      ocid: "nav.dashboard",
    },
    { label: "Students", href: "/students", icon: Users, ocid: "nav.students" },
    {
      label: "Faculty",
      href: "/faculty",
      icon: GraduationCap,
      ocid: "nav.faculty",
    },
    {
      label: "Subjects",
      href: "/subjects",
      icon: BookOpen,
      ocid: "nav.subjects",
    },
    {
      label: "Marks Entry",
      href: "/marks",
      icon: ClipboardList,
      ocid: "nav.marks",
    },
    {
      label: "Approvals",
      href: "/approvals",
      icon: CheckSquare,
      ocid: "nav.approvals",
    },
    {
      label: "Reports",
      href: "/reports",
      icon: BarChart3,
      ocid: "nav.reports",
    },
  ],
  [UserRole.ClassTeacher]: [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      ocid: "nav.dashboard",
    },
    { label: "Students", href: "/students", icon: Users, ocid: "nav.students" },
    {
      label: "Marks Entry",
      href: "/marks",
      icon: ClipboardList,
      ocid: "nav.marks",
    },
    {
      label: "Approvals",
      href: "/approvals",
      icon: CheckSquare,
      ocid: "nav.approvals",
    },
    {
      label: "Reports",
      href: "/reports",
      icon: BarChart3,
      ocid: "nav.reports",
    },
  ],
  [UserRole.SubjectTeacher]: [
    {
      label: "Marks Entry",
      href: "/marks",
      icon: ClipboardList,
      ocid: "nav.marks",
    },
    {
      label: "My Submissions",
      href: "/approvals",
      icon: FileText,
      ocid: "nav.submissions",
    },
  ],
  [UserRole.Student]: [
    {
      label: "My Marks",
      href: "/my-marks",
      icon: GraduationCap,
      ocid: "nav.my_marks",
    },
  ],
};

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
}

interface NavLinkProps {
  item: NavItem;
}

function NavLink({ item }: NavLinkProps) {
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;
  const isActive =
    pathname === item.href || pathname.startsWith(`${item.href}/`);
  const Icon = item.icon;

  return (
    <Link
      to={item.href}
      data-ocid={item.ocid}
      className={cn(
        "flex items-center gap-3 rounded-sm px-3 py-2 text-sm font-medium transition-smooth",
        isActive
          ? "bg-sidebar-primary text-sidebar-primary-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
      )}
    >
      <Icon className="h-4 w-4 shrink-0 text-green-500" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

export default function Sidebar({ isOpen, onClose, isMobile }: SidebarProps) {
  const { user, role, logout } = useAuth();
  const items = role ? navByRole[role] : [];

  if (!isOpen) return null;

  return (
    <aside
      className={cn(
        "flex w-64 flex-col bg-sidebar border-r border-sidebar-border shrink-0",
        isMobile && "fixed inset-y-0 left-0 z-30",
      )}
      data-ocid="sidebar.panel"
    >
      {/* Brand */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/assets/vemu-circle-logo.png"
            alt="VEMU Institute of Technology"
            className="h-10 w-10 rounded-full object-contain shrink-0 bg-white p-0.5"
          />
          <span className="font-display font-semibold text-sidebar-foreground text-sm leading-tight line-clamp-2">
            VEMU Institute
          </span>
        </div>
        {isMobile && (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={onClose}
            className="text-sidebar-foreground hover:text-sidebar-accent-foreground p-1"
            data-ocid="sidebar.close_button"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {items.map((item) => (
          <NavLink key={item.href} item={item} />
        ))}
      </nav>

      {/* User info + logout */}
      <div className="border-t border-sidebar-border px-3 py-4 space-y-2">
        {user && (
          <div className="px-3 py-2">
            <p className="text-xs font-medium text-sidebar-foreground truncate">
              {user.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatRole(user.role)}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={logout}
          data-ocid="nav.logout_button"
          className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-smooth"
        >
          <LogOut className="h-4 w-4 shrink-0 text-green-500" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
