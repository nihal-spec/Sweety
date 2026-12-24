import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/constants";
import { SHOW_DEMO_CREDENTIALS } from "@/lib/flags";
import { loginFormSchema, type LoginFormValues } from "@/lib/validation";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const state = location.state as { from?: string } | null;
  const destination =
    state?.from && state.from.startsWith("/") && !state.from.startsWith("//")
      ? state.from
      : "/dashboard";

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values);
      toast.success("Welcome back!");
      navigate(destination, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        for (const field of ["email", "password"] as const) {
          const message = error.fieldErrors[field]?.[0];
          if (message) setError(field, { type: "server", message });
        }
        setServerError(error.message);
      } else {
        setServerError("Could not log in right now. Please try again.");
      }
    }
  };

  const fillDemo = () => {
    setServerError(null);
    setValue("email", DEMO_EMAIL, { shouldValidate: true, shouldDirty: true });
    setValue("password", DEMO_PASSWORD, { shouldValidate: true, shouldDirty: true });
  };

  return (
    <AuthLayout>
      <div className="animate-fade-up">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-violet-500">Welcome back</p>
        <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Good to see you again
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          Log in to see today&apos;s readings and your latest reports.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
          {serverError && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="login-email">Email address</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="pl-10"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "login-email-error" : undefined}
                {...register("email")}
              />
            </div>
            {errors.email && (
              <p id="login-email-error" role="alert" className="text-xs font-medium text-rose-600">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="pl-10 pr-11"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "login-password-error" : undefined}
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p id="login-password-error" role="alert" className="text-xs font-medium text-rose-600">
                {errors.password.message}
              </p>
            )}
          </div>

          <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              "Logging in..."
            ) : (
              <>
                Log in
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        {SHOW_DEMO_CREDENTIALS && (
          <div className="mt-5 flex flex-col gap-2.5 rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-800">
                <Sparkles className="h-3.5 w-3.5 text-pink-500" />
                Explore the demo account
              </p>
              <p className="mt-1 break-all text-[11px] leading-relaxed text-muted-foreground">
                {DEMO_EMAIL} · {DEMO_PASSWORD}
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={fillDemo} className="shrink-0 bg-white">
              Fill details
            </Button>
          </div>
        )}

        <p className="mt-7 text-center text-sm text-muted-foreground">
          New to Sweety?{" "}
          <Link
            to="/register"
            className="font-semibold text-violet-600 underline-offset-4 transition-colors hover:text-pink-500 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
