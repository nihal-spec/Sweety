import { Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { BrandIcon } from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";

export function FullPageLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#fbf9ff]">
      <div className="relative">
        <BrandIcon className="h-14 w-14 rounded-[1.25rem]" />
        <span className="absolute -inset-2 -z-10 rounded-[1.5rem] bg-fuchsia-400/25 blur-xl" aria-hidden="true" />
      </div>
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-violet-500" />
        Getting things ready...
      </div>
    </div>
  );
}

export function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <FullPageLoader />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
