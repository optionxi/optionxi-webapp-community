import { motion, useReducedMotion } from "framer-motion"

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