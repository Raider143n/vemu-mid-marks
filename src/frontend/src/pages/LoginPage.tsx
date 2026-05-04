import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import { UserRole } from "@/lib/types";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import * as Select from "@radix-ui/react-select";
import { useNavigate } from "@tanstack/react-router";
import { Check, ChevronDown, Loader2, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ROLE_OPTIONS = [
  { value: UserRole.HOD, label: "HOD (Head of Department)" },
  { value: UserRole.ClassTeacher, label: "Class Teacher" },
  { value: UserRole.SubjectTeacher, label: "Subject Teacher" },
  { value: UserRole.Student, label: "Student" },
];

function getDefaultRoute(role: UserRole): string {
  switch (role) {
    case UserRole.HOD:
      return "/dashboard";
    case UserRole.ClassTeacher:
      return "/dashboard";
    case UserRole.SubjectTeacher:
      return "/marks";
    case UserRole.Student:
      return "/my-marks";
  }
}

// ---------------------------------------------------------------------------
// LoginPage
// ---------------------------------------------------------------------------

interface RegFormErrors {
  username?: string;
  name?: string;
  role?: string;
}

export default function LoginPage() {
  const {
    isAuthenticated: iiAuthenticated,
    isInitializing,
    isLoggingIn,
    login: iiLogin,
  } = useInternetIdentity();
  const { actor, isFetching: actorLoading } = useBackendActor();
  const { setUser, user } = useAuth();
  const navigate = useNavigate();

  // step: "login" = role-select + II button, "register" = first-time profile setup
  const [step, setStep] = useState<"login" | "register">("login");

  // login form state
  const [role, setRole] = useState<UserRole>(UserRole.HOD);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // registration form state
  const [regName, setRegName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regRole, setRegRole] = useState<UserRole>(UserRole.Student);
  const [regErrors, setRegErrors] = useState<RegFormErrors>({});

  const profileChecked = useRef(false);
  const pendingRole = useRef<UserRole>(UserRole.HOD);

  // Load remembered role
  useEffect(() => {
    const remembered = localStorage.getItem("vemu_remembered_role");
    if (
      remembered &&
      Object.values(UserRole).includes(remembered as UserRole)
    ) {
      setRole(remembered as UserRole);
      setRememberMe(true);
    }
  }, []);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate({ to: getDefaultRoute(user.role) });
    }
  }, [user, navigate]);

  // Once II authenticated + actor ready → check/fetch profile
  useEffect(() => {
    if (
      !iiAuthenticated ||
      actorLoading ||
      !actor ||
      profileChecked.current ||
      user
    )
      return;
    profileChecked.current = true;

    actor
      .getMyProfile()
      .then((profile) => {
        if (!profile) throw new Error("No profile");
        setUser(profile);
        navigate({ to: getDefaultRoute(profile.role) });
      })
      .catch(() => {
        // First time: pre-fill register form with selected role
        setRegRole(pendingRole.current);
        setStep("register");
      });
  }, [iiAuthenticated, actorLoading, actor, user, setUser, navigate]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");

    if (rememberMe) {
      localStorage.setItem("vemu_remembered_role", role);
    } else {
      localStorage.removeItem("vemu_remembered_role");
    }

    pendingRole.current = role;

    try {
      iiLogin();
    } catch {
      setLoginError("Login failed. Please try again.");
    }
  }

  function validateRegisterForm(): boolean {
    const newErrors: RegFormErrors = {};
    if (!regName.trim()) newErrors.name = "Full name is required.";
    if (!regUsername.trim()) newErrors.username = "Username is required.";
    if (!regRole) newErrors.role = "Please select a role.";
    setRegErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!validateRegisterForm() || !actor) return;
    setSubmitting(true);
    try {
      const res = await actor.registerUser(regUsername, regName, regRole, null);
      if (res.__kind__ === "err") {
        toast.error(res.err);
      } else {
        const profile = await actor.getMyProfile();
        if (!profile) throw new Error("Profile not found");
        setUser(profile);
        toast.success(`Welcome, ${profile.name}!`);
        navigate({ to: getDefaultRoute(profile.role) });
      }
    } catch {
      toast.error("Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const isSignInDisabled = submitting || isInitializing || isLoggingIn;

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{
        backgroundImage: "url(/assets/login-bg.jpg)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
      }}
      data-ocid="login.page"
    >
      {/* Dark overlay for readability */}
      <div
        className="absolute inset-0 bg-black/60 pointer-events-none"
        aria-hidden="true"
      />

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-md bg-white border border-border/30 rounded-xl shadow-2xl overflow-hidden">
        {/* Institution header band */}
        <div
          className="px-6 py-5 text-center"
          style={{ background: "oklch(0.30 0.14 240)" }}
        >
          <div className="flex justify-center mb-3">
            <img
              src="/assets/vemu-circle-logo.png"
              alt="VEMU Institute of Technology"
              className="h-20 w-20 object-contain rounded-full border-2 border-white/30 bg-white/10 p-1"
            />
          </div>
          <h1 className="text-base font-bold text-white leading-snug">
            VEMU Institute of Technology (Autonomous)
          </h1>
          <p className="text-xs text-white/70 mt-0.5">
            P. Kothakota, Chittoor District
          </p>
        </div>

        {/* System title bar */}
        <div
          className="border-b px-6 py-2.5 text-center"
          style={{
            background: "oklch(0.96 0.012 240)",
            borderColor: "oklch(0.88 0.015 240)",
          }}
        >
          <p
            className="text-sm font-semibold tracking-wide"
            style={{ color: "oklch(0.30 0.14 240)" }}
          >
            Mid Marks Management System
          </p>
        </div>

        {/* Form body */}
        <div className="px-6 pb-6 pt-5 bg-white">
          {step === "login" ? (
            <LoginForm
              role={role}
              setRole={setRole}
              rememberMe={rememberMe}
              setRememberMe={setRememberMe}
              loginError={loginError}
              isDisabled={isSignInDisabled}
              isInitializing={isInitializing}
              isLoggingIn={isLoggingIn}
              onSubmit={handleLogin}
            />
          ) : (
            <RegisterForm
              regName={regName}
              setRegName={setRegName}
              regUsername={regUsername}
              setRegUsername={setRegUsername}
              regRole={regRole}
              setRegRole={setRegRole}
              errors={regErrors}
              submitting={submitting}
              onSubmit={handleRegister}
            />
          )}
        </div>
      </div>

      {/* Footer attribution */}
      <p className="relative z-10 mt-4 text-xs text-white/50">
        &copy; {new Date().getFullYear()} VEMU Institute of Technology
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// LoginForm sub-component
// ---------------------------------------------------------------------------

interface LoginFormProps {
  role: UserRole;
  setRole: (v: UserRole) => void;
  rememberMe: boolean;
  setRememberMe: (v: boolean) => void;
  loginError: string;
  isDisabled: boolean;
  isInitializing: boolean;
  isLoggingIn: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

function LoginForm({
  role,
  setRole,
  rememberMe,
  setRememberMe,
  loginError,
  isDisabled,
  isInitializing,
  isLoggingIn,
  onSubmit,
}: LoginFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="mb-1">
        <h2
          className="text-base font-bold"
          style={{ color: "oklch(0.20 0.01 240)" }}
        >
          Sign In
        </h2>
        <p
          className="text-xs mt-0.5"
          style={{ color: "oklch(0.50 0.008 240)" }}
        >
          Select your role and sign in with Internet Identity.
        </p>
      </div>

      {/* Role selector */}
      <div>
        <label
          htmlFor="login-role"
          className="block text-sm font-medium mb-1"
          style={{ color: "oklch(0.25 0.01 240)" }}
        >
          Role
        </label>
        <Select.Root value={role} onValueChange={(v) => setRole(v as UserRole)}>
          <Select.Trigger
            id="login-role"
            className="input-institutional w-full flex items-center justify-between cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
            aria-label="Select role"
            data-ocid="login.role_select"
          >
            <Select.Value placeholder="Select your role" />
            <Select.Icon>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              className="z-50 min-w-[14rem] bg-white border border-border rounded-md shadow-lg overflow-hidden"
              position="popper"
              sideOffset={4}
            >
              <Select.Viewport className="p-1">
                {ROLE_OPTIONS.map((opt) => (
                  <Select.Item
                    key={opt.value}
                    value={opt.value}
                    className="flex items-center gap-2 px-3 py-2 text-sm rounded cursor-pointer select-none hover:bg-muted focus:bg-muted outline-none data-[highlighted]:bg-muted"
                    style={{ color: "oklch(0.20 0.01 240)" }}
                  >
                    <Select.ItemText>{opt.label}</Select.ItemText>
                    <Select.ItemIndicator className="ml-auto">
                      <Check
                        className="h-3.5 w-3.5"
                        style={{ color: "oklch(0.55 0.18 150)" }}
                      />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>

      {/* Remember role */}
      <div className="flex items-center gap-2">
        <input
          id="remember-role"
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="h-4 w-4 rounded border-input cursor-pointer"
          style={{ accentColor: "oklch(0.30 0.14 240)" }}
          data-ocid="login.remember_me_checkbox"
        />
        <label
          htmlFor="remember-role"
          className="text-sm cursor-pointer select-none"
          style={{ color: "oklch(0.50 0.008 240)" }}
        >
          Remember my role
        </label>
      </div>

      {/* Inline error */}
      {loginError && (
        <p
          className="text-destructive text-xs rounded-sm px-3 py-2 bg-destructive/10 border border-destructive/30"
          data-ocid="login.error_state"
        >
          {loginError}
        </p>
      )}

      {/* Internet Identity Sign In */}
      <button
        type="submit"
        disabled={isDisabled}
        className="w-full flex items-center justify-center gap-2 py-2.5 mt-1 rounded-sm font-medium text-sm transition-smooth text-white disabled:opacity-60"
        style={{ background: "oklch(0.30 0.14 240)" }}
        data-ocid="login.submit_button"
      >
        {isDisabled ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>
              {isInitializing
                ? "Loading..."
                : isLoggingIn
                  ? "Opening Internet Identity..."
                  : "Please wait..."}
            </span>
          </>
        ) : (
          <>
            <ShieldCheck className="h-4 w-4" />
            <span>Sign In with Internet Identity</span>
          </>
        )}
      </button>

      <p
        className="text-center text-xs"
        style={{ color: "oklch(0.60 0.005 240)" }}
      >
        Secured by{" "}
        <span
          className="font-semibold"
          style={{ color: "oklch(0.30 0.14 240)" }}
        >
          Internet Identity
        </span>
      </p>
    </form>
  );
}

// ---------------------------------------------------------------------------
// RegisterForm sub-component
// ---------------------------------------------------------------------------

interface RegisterFormProps {
  regName: string;
  setRegName: (v: string) => void;
  regUsername: string;
  setRegUsername: (v: string) => void;
  regRole: UserRole;
  setRegRole: (v: UserRole) => void;
  errors: RegFormErrors;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

function RegisterForm({
  regName,
  setRegName,
  regUsername,
  setRegUsername,
  regRole,
  setRegRole,
  errors,
  submitting,
  onSubmit,
}: RegisterFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="mb-1">
        <h2
          className="text-base font-bold"
          style={{ color: "oklch(0.20 0.01 240)" }}
        >
          Complete Registration
        </h2>
        <p
          className="text-xs mt-0.5"
          style={{ color: "oklch(0.50 0.008 240)" }}
        >
          First time signing in? Set up your profile to get started.
        </p>
      </div>

      {/* Full Name */}
      <div>
        <label
          htmlFor="reg-name"
          className="block text-sm font-medium mb-1"
          style={{ color: "oklch(0.25 0.01 240)" }}
        >
          Full Name
        </label>
        <input
          id="reg-name"
          type="text"
          value={regName}
          onChange={(e) => setRegName(e.target.value)}
          placeholder="e.g. Dr. Ravi Kumar"
          className={`input-institutional w-full ${
            errors.name ? "border-destructive ring-1 ring-destructive" : ""
          }`}
          data-ocid="register.name_input"
          aria-invalid={!!errors.name}
        />
        {errors.name && (
          <p
            className="text-destructive text-xs mt-1"
            data-ocid="register.name_field_error"
          >
            {errors.name}
          </p>
        )}
      </div>

      {/* Username */}
      <div>
        <label
          htmlFor="reg-username"
          className="block text-sm font-medium mb-1"
          style={{ color: "oklch(0.25 0.01 240)" }}
        >
          Username
        </label>
        <input
          id="reg-username"
          type="text"
          value={regUsername}
          onChange={(e) => setRegUsername(e.target.value)}
          placeholder="e.g. ravi.kumar"
          className={`input-institutional w-full ${
            errors.username ? "border-destructive ring-1 ring-destructive" : ""
          }`}
          data-ocid="register.username_input"
          aria-invalid={!!errors.username}
        />
        {errors.username && (
          <p
            className="text-destructive text-xs mt-1"
            data-ocid="register.username_field_error"
          >
            {errors.username}
          </p>
        )}
      </div>

      {/* Role */}
      <div>
        <label
          htmlFor="reg-role"
          className="block text-sm font-medium mb-1"
          style={{ color: "oklch(0.25 0.01 240)" }}
        >
          Role
        </label>
        <Select.Root
          value={regRole}
          onValueChange={(v) => setRegRole(v as UserRole)}
        >
          <Select.Trigger
            id="reg-role"
            className={`input-institutional w-full flex items-center justify-between cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary ${
              errors.role ? "border-destructive ring-1 ring-destructive" : ""
            }`}
            aria-label="Select role"
            data-ocid="register.role_select"
          >
            <Select.Value placeholder="Select your role" />
            <Select.Icon>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              className="z-50 min-w-[14rem] bg-white border border-border rounded-md shadow-lg overflow-hidden"
              position="popper"
              sideOffset={4}
            >
              <Select.Viewport className="p-1">
                {ROLE_OPTIONS.map((opt) => (
                  <Select.Item
                    key={opt.value}
                    value={opt.value}
                    className="flex items-center gap-2 px-3 py-2 text-sm rounded cursor-pointer select-none hover:bg-muted focus:bg-muted outline-none data-[highlighted]:bg-muted"
                    style={{ color: "oklch(0.20 0.01 240)" }}
                  >
                    <Select.ItemText>{opt.label}</Select.ItemText>
                    <Select.ItemIndicator className="ml-auto">
                      <Check
                        className="h-3.5 w-3.5"
                        style={{ color: "oklch(0.55 0.18 150)" }}
                      />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
        {errors.role && (
          <p
            className="text-destructive text-xs mt-1"
            data-ocid="register.role_field_error"
          >
            {errors.role}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full flex items-center justify-center gap-2 py-2.5 mt-1 rounded-sm font-medium text-sm transition-smooth text-white disabled:opacity-60"
        style={{ background: "oklch(0.30 0.14 240)" }}
        data-ocid="register.submit_button"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Registering...</span>
          </>
        ) : (
          "Complete Registration"
        )}
      </button>
    </form>
  );
}
