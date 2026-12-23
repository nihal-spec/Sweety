import type { ReactNode } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/Logo";

const PREVIEW_VALUES = [
  { label: "Morning", value: 96 },
  { label: "Breakfast", value: 138 },
  { label: "Lunch", value: 124 },
  { label: "Dinner", value: 142 },
];

function AuthPreview() {
  return (
    <div className="relative mt-9 max-w-md">
      <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-pink-500/40 blur-3xl" aria-hidden="true" />
      <div className="absolute -bottom-10 -left-8 h-32 w-32 rounded-full bg-violet-500/40 blur-3xl" aria-hidden="true" />
      <div className="relative rounded-[1.75rem] border border-white/15 bg-white/[0.09] p-5 shadow-2xl backdrop-blur-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
              Today&apos;s average
            </p>
            <p className="mt-1 font-display text-[2rem] font-extrabold leading-none text-white">
              125 <span className="text-sm font-medium text-white/55">mg/dL</span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            In range
          </span>
        </div>

        <svg viewBox="0 0 360 112" className="mt-4 h-24 w-full" role="img" aria-label="Example glucose trend">
          <defs>
            <linearGradient id="authLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f9a8d4" />
              <stop offset="55%" stopColor="#f0abfc" />
              <stop offset="100%" stopColor="#c4b5fd" />
            </linearGradient>
            <linearGradient id="authArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f0abfc" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#f0abfc" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1="0" y1="28" x2="360" y2="28" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 6" />
          <line x1="0" y1="62" x2="360" y2="62" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 6" />
          <line x1="0" y1="96" x2="360" y2="96" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 6" />
          <path
            d="M0 82 C 28 76, 40 88, 64 68 S 102 42, 130 56 S 174 86, 204 64 S 250 32, 282 48 S 326 66, 360 38 L360 112 L0 112 Z"
            fill="url(#authArea)"
          />
          <path
            d="M0 82 C 28 76, 40 88, 64 68 S 102 42, 130 56 S 174 86, 204 64 S 250 32, 282 48 S 326 66, 360 38"
            fill="none"
            stroke="url(#authLine)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="64" cy="68" r="4.5" fill="#231437" stroke="#f9a8d4" strokeWidth="2.5" />
          <circle cx="204" cy="64" r="4.5" fill="#231437" stroke="#f0abfc" strokeWidth="2.5" />
          <circle cx="282" cy="48" r="4.5" fill="#231437" stroke="#c4b5fd" strokeWidth="2.5" />
          <circle cx="352" cy="40" r="5.5" fill="#fff" stroke="#c4b5fd" strokeWidth="3" />
        </svg>

        <div className="mt-3 grid grid-cols-4 gap-2">
          {PREVIEW_VALUES.map((item) => (
            <div key={item.label} className="rounded-xl border border-white/10 bg-white/[0.07] px-2 py-2.5 text-center">
              <p className="truncate text-[10px] font-medium uppercase tracking-wide text-white/45">{item.label}</p>
              <p className="mt-0.5 font-display text-sm font-bold text-white">{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#fbf9ff] p-3 sm:p-5 lg:p-7">
      <div
        className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-pink-200/40 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-violet-200/45 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-6xl overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-soft sm:min-h-[calc(100vh-2.5rem)] sm:rounded-[2.5rem] lg:grid-cols-[1.04fr_1fr]">
        <section className="relative hidden flex-col overflow-hidden bg-[#211236] p-10 text-white lg:flex xl:p-12">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-fuchsia-500/35 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-20 h-96 w-96 rounded-full bg-violet-500/35 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
              backgroundSize: "52px 52px",
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex h-full flex-col">
            <Logo variant="dark" />
            <div className="my-auto py-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.08] px-3 py-1.5 text-[11px] font-semibold text-pink-100">
                <Sparkles className="h-3.5 w-3.5 text-pink-300" />
                Gentle daily tracking
              </span>
              <h1 className="mt-5 max-w-md font-display text-4xl font-extrabold leading-[1.14] tracking-tight xl:text-[2.9rem]">
                Your glucose,{" "}
                <span className="bg-gradient-to-r from-pink-300 via-fuchsia-300 to-violet-300 bg-clip-text text-transparent">
                  beautifully clear.
                </span>
              </h1>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/65">
                Log four simple moments each day. Sweety turns them into calm, useful reports you can
                share with your care team.
              </p>
              <AuthPreview />
            </div>
            <div className="relative z-10 flex items-center gap-2 text-xs text-white/45">
              <ShieldCheck className="h-4 w-4 text-emerald-300/80" />
              Private by design. Only you can see your readings.
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-center px-5 py-10 sm:px-10 sm:py-12 lg:px-12 xl:px-16">
          <div className="mb-9 lg:hidden">
            <Logo />
          </div>
          <div className="mx-auto w-full max-w-md">{children}</div>
        </section>
      </div>
    </div>
  );
}
