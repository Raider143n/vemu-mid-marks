import { useBackendActor } from "@/hooks/useBackendActor";
import { useAuth } from "@/lib/auth";
import { UserRole } from "@/lib/types";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import * as Select from "@radix-ui/react-select";
import { useNavigate } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react";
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

interface FormErrors {
  username?: string;
  password?: string;
  role?: string;
  name?: string;
}

export default function LoginPage() {
  const {
    isAuthenticated: iiAuthenticated,
    isInitializing,
    isLoggingIn,
    login: iiLogin,
  } = useInternetIdentity();
  const { actor, isFetching: actorLoading } = useBackendActor();
  const { setUser, user, loginWithDemo } = useAuth();
  const navigate = useNavigate();

  // step: "credentials" = username/password form, "register" = first-time profile setup
  const [step, setStep] = useState<"credentials" | "register">("credentials");

  // credentials form state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(UserRole.HOD);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  // registration form state
  const [regName, setRegName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regRole, setRegRole] = useState<UserRole>(UserRole.Student);
  const [regErrors, setRegErrors] = useState<FormErrors>({});

  const profileChecked = useRef(false);
  const pendingCredentials = useRef<{
    username: string;
    role: UserRole;
  } | null>(null);

  // Load remembered username
  useEffect(() => {
    const remembered = localStorage.getItem("vemu_remembered_user");
    if (remembered) {
      setUsername(remembered);
      setRememberMe(true);
    }
  }, []);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate({ to: getDefaultRoute(user.role) });
    }
  }, [user, navigate]);

  // Once II authenticated + actor ready → check/fetch profile (only for II sessions)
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
        // First time: pre-fill register form with pending credentials
        if (pendingCredentials.current) {
          setRegUsername(pendingCredentials.current.username);
          setRegRole(pendingCredentials.current.role);
        }
        setStep("register");
      });
  }, [iiAuthenticated, actorLoading, actor, user, setUser, navigate]);

  // ---------------------------------------------------------------------------
  // Validation
  // ---------------------------------------------------------------------------

  function validateCredentialsForm(): boolean {
    const newErrors: FormErrors = {};
    if (!username.trim()) newErrors.username = "Username or email is required.";
    if (!password.trim()) newErrors.password = "Password is required.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function validateRegisterForm(): boolean {
    const newErrors: FormErrors = {};
    if (!regName.trim()) newErrors.name = "Full name is required.";
    if (!regUsername.trim()) newErrors.username = "Username is required.";
    if (!regRole) newErrors.role = "Please select a role.";
    setRegErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  function handleForgotPassword(e: React.MouseEvent) {
    e.preventDefault();
    toast.info("Please contact the administrator to reset your password.");
  }

  async function handleCredentialsSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateCredentialsForm()) return;

    if (rememberMe) {
      localStorage.setItem("vemu_remembered_user", username);
    } else {
      localStorage.removeItem("vemu_remembered_user");
    }

    setSubmitting(true);

    try {
      // Try demo credentials first — no Internet Identity required
      const demoResult = loginWithDemo(username, password);
      if (demoResult) {
        toast.success(`Welcome, ${demoResult.name}!`);
        navigate({ to: getDefaultRoute(demoResult.role) });
        return;
      }

      // Not a demo credential — use Internet Identity
      pendingCredentials.current = { username, role };
      iiLogin();
    } catch {
      toast.error("Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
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

  const isButtonDisabled = submitting || isInitializing || isLoggingIn;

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
        className="absolute inset-0 bg-black/50 pointer-events-none"
        aria-hidden="true"
      />

      {/* Card */}
      <div className="relative z-10 w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
        {/* Institution header band */}
        <div className="bg-primary px-6 py-5 text-center">
          <div className="flex justify-center mb-3">
            <img
              src="/assets/vemu-circle-logo.png"
              alt="VEMU Institute of Technology"
              className="h-20 w-20 object-contain rounded-full bg-white/10 p-1"
            />
          </div>
          <h1 className="text-lg font-display font-bold text-primary-foreground leading-tight">
            VEMU Institute of Technology (Autonomous)
          </h1>
          <p className="text-xs text-primary-foreground/75 mt-0.5">
            P. Kothakota, Chittoor District
          </p>
        </div>

        {/* System title bar */}
        <div className="bg-primary/10 border-b border-primary/20 px-6 py-2.5 text-center">
          <p className="text-sm font-display font-semibold text-primary tracking-wide">
            Mid Marks Management System
          </p>
        </div>

        {/* Form body */}
        <div className="px-6 pb-6 pt-5">
          {step === "credentials" ? (
            <CredentialsForm
              username={username}
              setUsername={setUsername}
              password={password}
              setPassword={setPassword}
              role={role}
              setRole={setRole}
              rememberMe={rememberMe}
              setRememberMe={setRememberMe}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              errors={errors}
              isButtonDisabled={isButtonDisabled}
              isInitializing={isInitializing}
              isLoggingIn={isLoggingIn}
              onSubmit={handleCredentialsSubmit}
              onForgotPassword={handleForgotPassword}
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

      {/* Demo credentials hint */}
      <div className="relative z-10 mt-5 w-full max-w-md">
        <p className="text-xs text-white/70 mb-2 font-semibold text-center">
          Demo Credentials
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {[
            { role: "HOD", email: "hod@vemu.ac.in", pass: "hod@1234" },
            {
              role: "Class Teacher",
              email: "classteacher@vemu.ac.in",
              pass: "teacher@1234",
            },
            {
              role: "Subject Teacher",
              email: "subjectteacher@vemu.ac.in",
              pass: "subject@1234",
            },
            {
              role: "Student",
              email: "student@vemu.ac.in",
              pass: "student@1234",
            },
          ].map((c) => (
            <button
              key={c.email}
              type="button"
              data-ocid={`login.demo_${c.role.toLowerCase().replace(/\s/g, "_")}`}
              onClick={() => {
                setUsername(c.email);
                setPassword(c.pass);
              }}
              className="flex items-center justify-between bg-black/30 hover:bg-black/40 border border-white/10 rounded px-3 py-1.5 text-xs text-white/70 hover:text-white/90 transition-colors text-left"
            >
              <span className="font-medium text-white/80">{c.role}</span>
              <span className="font-mono text-white/50">{c.email}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-white/40 text-center mt-2">
          Click a role above to auto-fill, then click Sign In
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CredentialsForm sub-component
// ---------------------------------------------------------------------------

interface CredentialsFormProps {
  username: string;
  setUsername: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  role: UserRole;
  setRole: (v: UserRole) => void;
  rememberMe: boolean;
  setRememberMe: (v: boolean) => void;
  showPassword: boolean;
  setShowPassword: (v: boolean) => void;
  errors: FormErrors;
  isButtonDisabled: boolean;
  isInitializing: boolean;
  isLoggingIn: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onForgotPassword: (e: React.MouseEvent) => void;
}

function CredentialsForm({
  username,
  setUsername,
  password,
  setPassword,
  role,
  setRole,
  rememberMe,
  setRememberMe,
  showPassword,
  setShowPassword,
  errors,
  isButtonDisabled,
  isInitializing,
  isLoggingIn,
  onSubmit,
  onForgotPassword,
}: CredentialsFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="mb-1">
        <h2 className="text-base font-display font-semibold text-foreground">
          Sign In
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Enter your credentials to access the portal.
        </p>
      </div>

      {/* Username */}
      <div>
        <label
          htmlFor="login-username"
          className="block text-sm font-medium text-foreground mb-1"
        >
          Email / Username
        </label>
        <input
          id="login-username"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="e.g. hod@vemu.ac.in"
          autoComplete="username"
          className={`input-institutional w-full ${errors.username ? "border-destructive ring-1 ring-destructive" : ""}`}
          data-ocid="login.username_input"
          aria-describedby={errors.username ? "username-error" : undefined}
          aria-invalid={!!errors.username}
        />
        {errors.username && (
          <p
            id="username-error"
            className="text-destructive text-xs mt-1"
            data-ocid="login.username_field_error"
          >
            {errors.username}
          </p>
        )}
      </div>

      {/* Password */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-foreground"
          >
            Password
          </label>
          <button
            type="button"
            onClick={onForgotPassword}
            className="text-xs text-primary hover:text-primary/80 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
            data-ocid="login.forgot_password_link"
          >
            Forgot Password?
          </button>
        </div>
        <div className="relative">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            className={`input-institutional w-full pr-10 ${errors.password ? "border-destructive ring-1 ring-destructive" : ""}`}
            data-ocid="login.password_input"
            aria-describedby={errors.password ? "password-error" : undefined}
            aria-invalid={!!errors.password}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors duration-150 focus:outline-none"
            aria-label={showPassword ? "Hide password" : "Show password"}
            data-ocid="login.password_toggle"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        {errors.password && (
          <p
            id="password-error"
            className="text-destructive text-xs mt-1"
            data-ocid="login.password_field_error"
          >
            {errors.password}
          </p>
        )}
      </div>

      {/* Role - still shown for II login context */}
      <div>
        <label
          htmlFor="login-role"
          className="block text-sm font-medium text-foreground mb-1"
        >
          Role{" "}
          <span className="text-xs text-muted-foreground font-normal">
            (for new Internet Identity accounts)
          </span>
        </label>
        <Select.Root value={role} onValueChange={(v) => setRole(v as UserRole)}>
          <Select.Trigger
            id="login-role"
            className={`input-institutional w-full flex items-center justify-between cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary ${errors.role ? "border-destructive ring-1 ring-destructive" : ""}`}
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
              className="z-50 min-w-[12rem] bg-card border border-border rounded-md shadow-lg overflow-hidden"
              position="popper"
              sideOffset={4}
            >
              <Select.Viewport className="p-1">
                {ROLE_OPTIONS.map((opt) => (
                  <Select.Item
                    key={opt.value}
                    value={opt.value}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-foreground rounded cursor-pointer select-none hover:bg-muted focus:bg-muted outline-none data-[highlighted]:bg-muted"
                  >
                    <Select.ItemText>{opt.label}</Select.ItemText>
                    <Select.ItemIndicator className="ml-auto">
                      <Check className="h-3.5 w-3.5 text-primary" />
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
            data-ocid="login.role_field_error"
          >
            {errors.role}
          </p>
        )}
      </div>

      {/* Remember Me */}
      <div className="flex items-center gap-2">
        <input
          id="remember-me"
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="h-4 w-4 rounded border-input accent-primary cursor-pointer"
          data-ocid="login.remember_me_checkbox"
        />
        <label
          htmlFor="remember-me"
          className="text-sm text-muted-foreground cursor-pointer select-none"
        >
          Remember Me
        </label>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isButtonDisabled}
        className="button-primary w-full flex items-center justify-center gap-2 py-2.5 mt-1"
        data-ocid="login.submit_button"
      >
        {isButtonDisabled ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>
              {isInitializing
                ? "Loading..."
                : isLoggingIn
                  ? "Signing in..."
                  : "Please wait..."}
            </span>
          </>
        ) : (
          <>
            <ShieldCheck className="h-4 w-4" />
            <span>Sign In</span>
          </>
        )}
      </button>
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
  errors: FormErrors;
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
        <h2 className="text-base font-display font-semibold text-foreground">
          Complete Registration
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          First time? Set up your profile to get started.
        </p>
      </div>

      {/* Full Name */}
      <div>
        <label
          htmlFor="reg-name"
          className="block text-sm font-medium text-foreground mb-1"
        >
          Full Name
        </label>
        <input
          id="reg-name"
          type="text"
          value={regName}
          onChange={(e) => setRegName(e.target.value)}
          placeholder="e.g. Dr. Ravi Kumar"
          className={`input-institutional w-full ${errors.name ? "border-destructive ring-1 ring-destructive" : ""}`}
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
          className="block text-sm font-medium text-foreground mb-1"
        >
          Username
        </label>
        <input
          id="reg-username"
          type="text"
          value={regUsername}
          onChange={(e) => setRegUsername(e.target.value)}
          placeholder="e.g. ravi.kumar"
          className={`input-institutional w-full ${errors.username ? "border-destructive ring-1 ring-destructive" : ""}`}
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
          className="block text-sm font-medium text-foreground mb-1"
        >
          Role
        </label>
        <Select.Root
          value={regRole}
          onValueChange={(v) => setRegRole(v as UserRole)}
        >
          <Select.Trigger
            id="reg-role"
            className={`input-institutional w-full flex items-center justify-between cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary ${errors.role ? "border-destructive ring-1 ring-destructive" : ""}`}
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
              className="z-50 min-w-[12rem] bg-card border border-border rounded-md shadow-lg overflow-hidden"
              position="popper"
              sideOffset={4}
            >
              <Select.Viewport className="p-1">
                {ROLE_OPTIONS.map((opt) => (
                  <Select.Item
                    key={opt.value}
                    value={opt.value}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-foreground rounded cursor-pointer select-none hover:bg-muted focus:bg-muted outline-none data-[highlighted]:bg-muted"
                  >
                    <Select.ItemText>{opt.label}</Select.ItemText>
                    <Select.ItemIndicator className="ml-auto">
                      <Check className="h-3.5 w-3.5 text-primary" />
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
        className="button-primary w-full flex items-center justify-center gap-2 py-2.5 mt-1"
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
