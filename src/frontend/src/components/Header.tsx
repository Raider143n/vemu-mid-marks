import { useAuth } from "@/lib/auth";
import { UserRole } from "@/lib/types";
import { formatRole } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Menu } from "lucide-react";

const roleBadgeClass: Record<UserRole, string> = {
  [UserRole.HOD]: "bg-primary/10 text-primary border-primary/20",
  [UserRole.ClassTeacher]: "bg-accent/10 text-accent border-accent/20",
  [UserRole.SubjectTeacher]:
    "bg-secondary text-secondary-foreground border-border",
  [UserRole.Student]: "bg-muted text-muted-foreground border-border",
};

interface HeaderProps {
  title?: string;
  onMenuClick?: () => void;
  showMenu?: boolean;
}

export default function Header({ title, onMenuClick, showMenu }: HeaderProps) {
  const { user } = useAuth();

  return (
    <header
      className="flex items-center justify-between bg-card border-b border-border px-4 py-3 sm:px-6 shrink-0 shadow-xs"
      data-ocid="header.panel"
    >
      <div className="flex items-center gap-3 min-w-0">
        {showMenu && (
          <button
            type="button"
            aria-label="Open menu"
            onClick={onMenuClick}
            className="text-muted-foreground hover:text-foreground p-1 -ml-1"
            data-ocid="header.menu_button"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}

        {/* Logo + institution */}
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/assets/vemu-circle-logo.png"
            alt="VEMU Institute of Technology"
            className="h-10 w-10 rounded-full object-contain shrink-0 bg-white p-0.5"
          />
          <div className="hidden sm:block min-w-0">
            <p className="text-xs font-medium text-muted-foreground leading-none truncate">
              VEMU Institute of Technology (Autonomous)
            </p>
            <p className="text-sm font-semibold text-foreground font-display leading-tight truncate">
              {title ?? "Mid Marks Management System"}
            </p>
          </div>
          {title && (
            <div className="sm:hidden min-w-0">
              <p className="text-sm font-semibold text-foreground font-display truncate">
                {title}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* User info */}
      {user && (
        <div
          className="flex items-center gap-2 shrink-0"
          data-ocid="header.user_info"
        >
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-xs font-medium text-foreground leading-none">
              {user.name}
            </span>
            <span className="text-xs text-muted-foreground">
              {user.username}
            </span>
          </div>
          <span
            className={cn(
              "text-xs px-2 py-0.5 rounded-full border font-medium",
              roleBadgeClass[user.role],
            )}
          >
            {formatRole(user.role)}
          </span>
        </div>
      )}
    </header>
  );
}
