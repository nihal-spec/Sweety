import { useQuery } from "@tanstack/react-query";
import {
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Sparkles,
  Target,
} from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { api, queryKeys } from "@/lib/api";
import { getTodayString } from "@/lib/dates";
import { cn, firstName, getInitials } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/readings", label: "Readings", icon: ClipboardList },
  { to: "/reports", label: "Reports", icon: ChartNoAxesColumnIncreasing },
];

function useTodayCount() {
  const today = getTodayString();
  const query = useQuery({
    queryKey: queryKeys.todayReadings(today),
    queryFn: () => api.readings.list({ from: today, to: today, limit: 4 }),
    staleTime: 15_000,
  });
  return query.data?.readings.length ?? 0;
}

function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 to-violet-500 text-xs font-bold text-white shadow-[0_8px_20px_-10px_rgba(168,85,247,0.8)]",
        className,
      )}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const todayCount = useTodayCount();
  const progress = Math.min(100, (todayCount / 4) * 100);

  if (!user) return null;

  const handleLogout = () => {
    logout();
    toast.success("You have been logged out.");
    navigate("/login", { replace: true });
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#fbf9ff]">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute -right-32 -top-40 h-[34rem] w-[34rem] rounded-full bg-pink-200/35 blur-3xl" />
        <div className="absolute left-1/4 top-1/3 h-[28rem] w-[28rem] rounded-full bg-violet-200/30 blur-3xl" />
        <div className="absolute -bottom-40 right-1/4 h-96 w-96 rounded-full bg-fuchsia-100/40 blur-3xl" />
      </div>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 p-5 lg:block">
        <div className="flex h-full flex-col rounded-[2rem] border border-white/90 bg-white/85 p-6 shadow-soft backdrop-blur-xl">
          <Logo />

          <nav className="mt-10 space-y-2" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-all",
                    isActive
                      ? "bg-gradient-to-r from-pink-50 via-white to-violet-50 text-violet-800 shadow-[inset_0_0_0_1px_rgba(196,181,253,0.35)]"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-xl transition-all",
                        isActive
                          ? "bg-gradient-to-br from-pink-500 to-violet-500 text-white shadow-[0_8px_18px_-8px_rgba(236,72,153,0.8)]"
                          : "bg-muted/80 text-muted-foreground group-hover:bg-white group-hover:text-violet-600",
                      )}
                    >
                      <item.icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
                    </span>
                    {item.label}
                    {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-pink-400" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto space-y-4 pt-6">
            <div className="rounded-2xl border border-pink-100/80 bg-gradient-to-br from-pink-50/90 via-white to-violet-50/90 p-4">
              <div className="flex items-center gap-2 text-violet-800">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-pink-500 shadow-sm">
                  {todayCount >= 4 ? <Sparkles className="h-3.5 w-3.5" /> : <Target className="h-3.5 w-3.5" />}
                </span>
                <p className="text-xs font-bold">Today&apos;s goal</p>
              </div>
              <p className="mt-3 text-sm font-semibold text-foreground">
                {todayCount >= 4 ? "All four readings logged" : `${todayCount} of 4 readings logged`}
              </p>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white shadow-inner">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-pink-400 to-violet-500 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                {todayCount >= 4
                  ? "Lovely work. Your day is complete."
                  : "Small, steady logs add up to a clearer picture."}
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-[#faf8ff] p-3">
              <Avatar name={user.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-white hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:pl-72">
        {/* Mobile header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/70 bg-[#fbf9ff]/85 px-4 py-3 backdrop-blur-xl lg:hidden">
          <Logo compact />
          <div className="flex items-center gap-2">
            <Avatar name={user.name} className="h-9 w-9 rounded-xl" />
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-muted-foreground shadow-sm ring-1 ring-border/70 transition-colors hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-9">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-3 gap-1 rounded-2xl border border-white/90 bg-white/95 p-1.5 shadow-soft backdrop-blur-xl lg:hidden"
        aria-label="Main navigation"
      >
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all",
                isActive
                  ? "bg-gradient-to-r from-pink-50 to-violet-50 text-violet-700"
                  : "text-muted-foreground hover:text-foreground",
              )
            }
          >
            <item.icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
