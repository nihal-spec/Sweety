import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export default function NotFoundPage() {
  const { user } = useAuth();
  const target = user ? "/dashboard" : "/login";

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#fbf9ff] px-4 py-12">
      <div
        className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-pink-200/45 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-16 h-96 w-96 rounded-full bg-violet-200/50 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-100/50 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-xl text-center">
        <Link to={target} className="inline-flex justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo />
        </Link>

        <span className="mt-9 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white/80 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-violet-600 shadow-sm backdrop-blur">
          <Compass className="h-3.5 w-3.5 text-pink-500" />
          Page not found
        </span>

        <p
          className="mt-3 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-violet-500 bg-clip-text font-display text-[6.2rem] font-extrabold leading-none tracking-tighter text-transparent sm:text-[8.5rem]"
          aria-hidden="true"
        >
          404
        </p>

        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          This page wandered off.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          The page you&apos;re looking for doesn&apos;t exist or may have moved. Your readings are
          safe and right where you left them.
        </p>

        <Button asChild variant="brand" size="lg" className="mt-7">
          <Link to={target}>
            <ArrowLeft className="h-4 w-4" />
            {user ? "Back to dashboard" : "Go to login"}
          </Link>
        </Button>
      </div>
    </div>
  );
}
