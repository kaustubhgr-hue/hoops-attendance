import { useEffect, useRef, useState } from 'react'
import { shortDate, STATUS_LABEL } from '../lib/stats'

function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(600)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)))
    if (ref.current) ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

const PAD = { l: 34, r: 12, t: 14, b: 26 }
const H = 200
const scale = (lo = 0) => (p) => PAD.t + (1 - (p - lo) / (100 - lo)) * (H - PAD.t - PAD.b)
const yOf = scale(0)

function Frame({ w, threshold, children, y = yOf, ticks = [0, 50, 100] }) {
  const yOf = y
  return (
    <>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={w - PAD.r} y1={yOf(v)} y2={yOf(v)} stroke="var(--color-line)" strokeWidth="1" />
          <text x={PAD.l - 8} y={yOf(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-muted)">{v}</text>
        </g>
      ))}
      {children}
      <line x1={PAD.l} x2={w - PAD.r} y1={yOf(threshold)} y2={yOf(threshold)} stroke="var(--color-muted)" strokeDasharray="5 5" strokeWidth="1.5" pointerEvents="none" />
      <text x={PAD.l + 4} y={yOf(threshold) - 6} fontSize="12" fontWeight="600" fill="var(--color-muted)" pointerEvents="none" paintOrder="stroke" stroke="var(--color-court)" strokeWidth="4">Target {threshold}%</text>
    </>
  )
}

function Tip({ x, w, children }) {
  const left = Math.min(Math.max(x - 80, 0), w - 160)
  return (
    <div className="pointer-events-none absolute top-0 w-40 rounded-lg bg-chalk px-3 py-2 text-[13px] text-court [&_.text-muted]:text-court/70" style={{ left }}>
      {children}
    </div>
  )
}

export function TurnoutChart({ data, threshold }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const rows = data.filter((d) => d.pct !== null).slice(-24)
  if (!rows.length) return <p className="py-10 text-center text-muted">Turnout shows up here after the first marked session.</p>
  const band = (w - PAD.l - PAD.r) / rows.length
  const bw = Math.min(14, band - 2)
  const base = yOf(0)
  const h = hover !== null ? rows[hover] : null
  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden" onMouseLeave={() => setHover(null)}>
      <svg width={w} height={H} role="img" aria-label="Team turnout by session">
        <Frame w={w} threshold={threshold}>
          {rows.map((d, i) => {
            const x = PAD.l + i * band + (band - bw) / 2
            const y = yOf(d.pct)
            const r = Math.min(4, (base - y) / 2)
            return (
              <g key={d.session.id}>
                <path
                  d={`M${x},${base} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${base} Z`}
                  fill={d.session.type === 'match' ? 'var(--color-leather)' : 'var(--color-chalk)'} opacity={hover === null || hover === i ? 1 : 0.45} />
                <rect x={PAD.l + i * band} y={PAD.t} width={band} height={base - PAD.t + 14} fill="transparent"
                  onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
              </g>
            )
          })}
        </Frame>
      </svg>
      {h && (
        <Tip x={PAD.l + hover * band + band / 2} w={w}>
          <div className="font-semibold">{shortDate(h.session.date)}, {h.session.type}</div>
          <div className="text-muted">{h.attended} of {h.total} attended, {h.pct}%</div>
        </Tip>
      )}
      <div className="mt-2.5 flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] text-muted">
        <span className="flex items-center gap-[7px]"><i className="inline-block h-3 w-3 rounded-[3px] bg-chalk" />Practice</span>
        <span className="flex items-center gap-[7px]"><i className="inline-block h-3 w-3 rounded-[3px] bg-leather" />Match</span>
      </div>
    </div>
  )
}

export function ProgressLine({ points, threshold }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const pts = points.filter((p) => p.pct !== null)
  if (pts.length < 2) return <p className="py-8 text-center text-muted">Your trend appears after two marked sessions.</p>
  const lo = Math.max(0, Math.floor((Math.min(threshold, ...pts.map((p) => p.pct)) - 10) / 10) * 10)
  const yOf = scale(lo)
  const ticks = [lo, Math.round((lo + 100) / 2), 100]
  const step = (w - PAD.l - PAD.r - 30) / (pts.length - 1)
  const xs = pts.map((_, i) => PAD.l + i * step)
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${xs[i]},${yOf(p.pct)}`).join(' ')
  const last = pts.length - 1
  const h = hover !== null ? pts[hover] : null
  function move(e) {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left
    setHover(Math.max(0, Math.min(last, Math.round((x - PAD.l) / step))))
  }
  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <svg width={w} height={H} role="img" aria-label="Your overall attendance over time"
        onMouseMove={move} onMouseLeave={() => setHover(null)}>
        <Frame w={w} threshold={threshold} y={yOf} ticks={ticks}>
          {h && <line x1={xs[hover]} x2={xs[hover]} y1={PAD.t} y2={yOf(lo)} stroke="var(--color-muted)" strokeWidth="1" />}
          <path d={d} fill="none" stroke="var(--color-leather)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={xs[last]} cy={yOf(pts[last].pct)} r="4" fill="var(--color-leather)" stroke="var(--color-court)" strokeWidth="2" />
          <text x={xs[last] + 8} y={yOf(pts[last].pct) + 4} fontSize="12" fontWeight="600" fill="var(--color-chalk)">{pts[last].pct}%</text>
          {h && <circle cx={xs[hover]} cy={yOf(h.pct)} r="5" fill="var(--color-leather)" stroke="var(--color-court)" strokeWidth="2" />}
        </Frame>
      </svg>
      {h && (
        <Tip x={xs[hover]} w={w}>
          <div className="font-semibold">{shortDate(h.session.date)}, {h.session.type}</div>
          <div className="text-muted">{STATUS_LABEL[h.status]}. Overall {h.pct}%</div>
        </Tip>
      )}
    </div>
  )
}
