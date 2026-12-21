"use client"

/**
 * app.optionxi.com/login  →  app/login/page.tsx
 *
 * Mobile-first rewrite:
 *  - Mobile: no nested card (edge-to-edge), tighter spacing, smaller mascot,
 *    ticker strip + compact feature grid + live-signal teaser so the page
 *    isn't just a bare form.
 *  - lg+: two-pane layout locked to the viewport height. Showcase on the LEFT
 *    (never scrolls), login on the RIGHT.
 *
 * Auth redirects are handled in proxy.ts: logged-in users never reach this page,
 * and logged-out users arrive with ?callbackUrl=<page they wanted>.
 */

import { useEffect, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import {
  Activity,
  BarChart3,
  Bell,
  CheckCircle2,
  Filter,
  Loader2,
  ScanLine,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react"
import XiFoxMascot from "@/components/optionxi-mascot"
import { signIn } from "next-auth/react"

const TICKER = [
  { s: "NIFTY 50", p: "24,812.35", c: 0.42 },
  { s: "BANKNIFTY", p: "53,204.10", c: -0.18 },
  { s: "RELIANCE", p: "2,948.00", c: 1.4 },
  { s: "HDFCBANK", p: "1,742.10", c: 0.2 },
  { s: "INFY", p: "1,812.55", c: -0.6 },
  { s: "ITC", p: "468.25", c: 0.1 },
  { s: "TATAMOTORS", p: "912.40", c: 2.1 },
  { s: "SBIN", p: "812.90", c: -1.2 },
]

const FEATURES = [
  { icon: BarChart3, label: "Market Sentiment", desc: "Bullish or bearish, sector by sector" },
  { icon: Filter, label: "Screeners", desc: "Rank stocks by signals earned" },
  { icon: ScanLine, label: "Scanners", desc: "Real-time breakout scans" },
  { icon: Bell, label: "Stock Alerts", desc: "Never miss a move" },
]

const TRUST = [
  "Start with a 7-day free trial",
  "Google handles sign-in, we never see your password",
  "Open source and made in India",
]

const SPARK = [12, 18, 14, 22, 19, 28, 25, 34, 30, 41, 38, 52]

function useViewportHeight(initial = 800) {
  const [vh, setVh] = useState(initial)
  useEffect(() => {
    const update = () => setVh(window.innerHeight)
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])
  return vh
}

function Sparkline({ data, id = "login-spark", className = "h-16" }: { data: number[]; id?: string; className?: string }) {
  const w = 240
  const h = 64
  const max = Math.max(...data)
  const min = Math.min(...data)
  const pts = data.map((v, i) => [
    (i / (data.length - 1)) * w,
    h - 4 - ((v - min) / (max - min || 1)) * (h - 8),
  ])
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ")
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={`w-full text-emerald-500 ${className}`} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
      <motion.path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.6, ease: "easeOut", delay: 0.3 }}
      />
    </svg>
  )
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  )
}

function Ticker({ className = "" }: { className?: string }) {
  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        className="flex w-max gap-8 whitespace-nowrap"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 36, ease: "linear", repeat: Infinity }}
      >
        {[...TICKER, ...TICKER].map((t, i) => (
          <span key={i} className="flex items-center gap-2 text-xs sm:text-sm">
            <span className="font-semibold">{t.s}</span>
            <span className="text-muted-foreground dark:text-white/55">{t.p}</span>
            <span
              className={`flex items-center gap-0.5 font-medium ${
                t.c >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
              }`}
            >
              {t.c >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {t.c >= 0 ? "+" : ""}
              {t.c.toFixed(2)}%
            </span>
          </span>
        ))}
      </motion.div>
    </div>
  )
}

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const vh = useViewportHeight()
  // mascot scales with window height so the left pane always fits
  const mascotSize = Math.round(Math.min(280, Math.max(130, vh * 0.3)))

  const handleGoogleSignIn = () => {
    setLoading(true)
    // proxy.ts sends logged-out users here with ?callbackUrl=<page they wanted>.
    // Read it at click time (no useSearchParams, so no Suspense boundary needed)
    // and only accept same-site relative paths.
    const raw = new URLSearchParams(window.location.search).get("callbackUrl") ?? "/dashboard"
    const callbackUrl =
      raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : "/dashboard"
    signIn("google", { callbackUrl }).catch(() => setLoading(false))
  }

  return (
    <div className="w-full">
      <div className="grid min-h-dvh w-full grid-cols-1 bg-background lg:h-dvh lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        {/* mobile-only ticker */}
        <Ticker className="border-b border-border bg-muted/40 py-2.5 lg:hidden" />

        {/* ------------------------------ showcase (lg+) — LEFT ------------------------------ */}
        <aside className="relative hidden h-full min-h-0 flex-col overflow-hidden border-r border-border bg-slate-50 text-foreground dark:bg-[#0b0d24] dark:text-white lg:flex">
          {/* <div
            className="pointer-events-none absolute inset-0 opacity-[0.07] dark:opacity-[0.1]"
            style={{
              backgroundImage:
                "linear-gradient(currentColor 1px,transparent 1px),linear-gradient(90deg,currentColor 1px,transparent 1px)",
              backgroundSize: "40px 40px",
              maskImage: "radial-gradient(ellipse at 60% 45%, black 25%, transparent 75%)",
              WebkitMaskImage: "radial-gradient(ellipse at 60% 45%, black 25%, transparent 75%)",
            }}
          />
          <div className="pointer-events-none absolute -left-20 top-16 h-80 w-80 rounded-full bg-violet-500/15 blur-[100px] dark:bg-violet-600/30" />
          <div className="pointer-events-none absolute -bottom-20 right-0 h-80 w-80 rounded-full bg-emerald-500/15 blur-[100px] dark:bg-emerald-500/20" /> */}
          <FlowLines />
          <Ticker className="relative z-10 shrink-0 border-b border-border bg-background/60 py-3 dark:border-white/10 dark:bg-white/[0.03]" />

          {/* three zones: heading (top) / hero (fills the middle) / features (bottom) */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-between gap-4 overflow-hidden px-6 py-5 xl:px-10 xl:py-6">
            <h2 className="shrink-0 text-3xl font-extrabold leading-[1.15] tracking-tight xl:text-4xl">
              We watch thousands of stocks.
              <br />
              <span className="text-emerald-600 dark:text-emerald-400">You hear about one.</span>
            </h2>

            {/* hero takes all remaining height and centers its content */}
            <div className="flex min-h-0 flex-1 items-center gap-4">
              <motion.div
                className="relative shrink-0"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.2 }}
              >
                <div className="absolute inset-x-3 bottom-3 top-12 rounded-full bg-gradient-to-b from-white to-white/0 shadow-[0_0_60px_rgba(139,92,246,0.12)] dark:from-white/[0.16] dark:to-white/[0.02] dark:shadow-none" />
                <div className="relative">
                  <XiFoxMascot size={mascotSize} />
                </div>
              </motion.div>

              <div className="min-w-0 flex-1 space-y-3">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.35 }}
                  className="rounded-2xl border border-border bg-card p-4 shadow-xl shadow-black/5 dark:border-white/10 dark:bg-white/[0.06] dark:shadow-black/30 dark:backdrop-blur-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground dark:text-white/60">
                        <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        WELCORP · Bullish breakout
                      </div>
                      <div className="mt-1 text-2xl font-bold tracking-tight">₹812.40</div>
                    </div>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      +2.36%
                    </span>
                  </div>
                  <Sparkline data={SPARK} className="h-12 xl:h-16" />
                  <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
                    {[
                      ["Open", "793.0"],
                      ["High", "815.2"],
                      ["Volume", "2.4×"],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-lg bg-muted py-1.5 dark:bg-white/[0.06]">
                        <div className="text-muted-foreground dark:text-white/50">{k}</div>
                        <div className="font-semibold">{v}</div>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* hidden on short windows so nothing gets cut off */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.5 }}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3 shadow-sm dark:border-white/10 dark:bg-white/[0.06] dark:backdrop-blur-md [@media(max-height:680px)]:hidden"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-500/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 text-sm">
                    <div className="truncate font-semibold">NIFTY 50 · Bullish breakout</div>
                    <div className="text-xs text-muted-foreground dark:text-white/55">
                      80% probability of a move today
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>

            <div className="shrink-0 space-y-2">
              <div className="grid grid-cols-4 gap-3">
                {FEATURES.map(({ icon: Icon, label, desc }, i) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.6 + i * 0.07 }}
                    className="rounded-xl border border-border bg-card/70 p-3 dark:border-white/10 dark:bg-white/[0.04]"
                  >
                    <Icon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <div className="mt-1.5 text-sm font-semibold leading-tight">{label}</div>
                    <div className="mt-1 text-xs leading-snug text-muted-foreground dark:text-white/50 [@media(max-height:760px)]:hidden">
                      {desc}
                    </div>
                  </motion.div>
                ))}
              </div>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70 dark:text-white/40">
                India&apos;s first open source trading platform
              </p>
            </div>
          </div>
        </aside>

        {/* ------------------------------- sign in — RIGHT ------------------------------- */}
        <section className="flex w-full flex-col px-5 py-8 sm:px-10 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:px-12 lg:py-6 xl:px-20">
          {/* my-auto centers vertically but still lets short windows scroll without clipping the top */}
          <motion.div
            className="my-auto"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            {/* mobile: mascot sits beside the badge + heading to save vertical space */}
            <div className="flex items-center gap-4 lg:block">
              <div className="shrink-0 lg:hidden">
                <XiFoxMascot size={92} shadow={false} />
              </div>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 sm:text-xs dark:text-emerald-400">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  Live market analytics
                </span>

                <h1 className="mt-3 text-[1.9rem] font-extrabold leading-[1.1] tracking-tight sm:text-4xl lg:mt-5 lg:text-[2.6rem]">
                  Sign in to
                  <br />
                  <span className="text-violet-800 dark:text-violet-400">OptionXi</span>
                </h1>
              </div>
            </div>

            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground sm:text-base">
              Sentiment, screeners, scanners and breakout alerts for Indian stocks, in one dashboard.
            </p>

            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-foreground text-[15px] font-semibold text-background shadow-lg shadow-black/10 transition active:scale-[0.99] hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-70 sm:h-14 sm:text-base lg:mt-8"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Redirecting to Google…
                </>
              ) : (
                <>
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white">
                    <GoogleIcon />
                  </span>
                  Continue with Google
                </>
              )}
            </button>

            <ul className="mt-5 space-y-2.5 text-sm text-muted-foreground lg:mt-8 lg:space-y-3">
              {TRUST.map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  {t}
                </li>
              ))}
            </ul>

            <p className="mt-6 text-xs leading-relaxed text-muted-foreground lg:mt-8 lg:border-t lg:border-border lg:pt-5">
              By continuing you agree to our Terms of Use and Privacy Policy.
            </p>

            {/* ---------------------- mobile-only teaser ---------------------- */}
            <div className="mt-8 space-y-4 border-t border-border pt-6 lg:hidden">
              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate text-xs font-medium text-muted-foreground">
                      <Activity className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      WELCORP · Bullish breakout
                    </div>
                    <div className="mt-1 text-xl font-bold tracking-tight">₹812.40</div>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    +2.36%
                  </span>
                </div>
                <Sparkline data={SPARK} id="login-spark-m" className="mt-1 h-12" />
                <div className="mt-3 flex items-center gap-3 rounded-lg bg-muted px-3 py-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">NIFTY 50</span> · 80% probability of a move today
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {FEATURES.map(({ icon: Icon, label, desc }) => (
                  <div key={label} className="rounded-xl border border-border bg-card/70 p-3">
                    <Icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <div className="mt-1.5 text-[13px] font-semibold leading-tight">{label}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </section>
      </div>
    </div>
  )
}


const FLOW_W = 800
const FLOW_H = 500
const TAU = Math.PI * 2

function flowPath(base: number, amp: number, freq: number, phase: number) {
  const N = 80
  let d = ""
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const x = t * FLOW_W
    const y =
      FLOW_H * base +
      Math.sin(t * TAU * freq + phase) * amp +
      Math.sin(t * TAU * freq * 0.5 - phase) * amp * 0.5
    d += `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)} `
  }
  return d
}

const FLOW_LINES = [
  { base: 0.62, amp: 46, freq: 1.1, offset: 0,   dur: 22, w: 1.5, cls: "text-slate-400/60 dark:text-white/25" },
  { base: 0.70, amp: 38, freq: 1.4, offset: 1.6, dur: 28, w: 1.5, cls: "text-emerald-500/70 dark:text-emerald-400/60" },
  { base: 0.56, amp: 30, freq: 0.9, offset: 3.2, dur: 34, w: 1,   cls: "text-slate-300/70 dark:text-white/15" },
]

function FlowLines() {
  const reduce = useReducedMotion()
  return (
    <svg
      viewBox={`0 0 ${FLOW_W} ${FLOW_H}`}
      preserveAspectRatio="none"
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{
        maskImage: "linear-gradient(to bottom, transparent 0%, black 30%, black 80%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 30%, black 80%, transparent 100%)",
      }}
    >
      {FLOW_LINES.map((l, i) => {
        const frames = [0, 1, 2, 3, 4].map((k) =>
          flowPath(l.base, l.amp, l.freq, l.offset + (k * Math.PI) / 2)
        )
        return (
          <motion.path
            key={i}
            className={l.cls}
            d={frames[0]}
            fill="none"
            stroke="currentColor"
            strokeWidth={l.w}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            animate={reduce ? undefined : { d: frames }}
            transition={{ duration: l.dur, ease: "linear", repeat: Infinity }}
          />
        )
      })}
    </svg>
  )
}