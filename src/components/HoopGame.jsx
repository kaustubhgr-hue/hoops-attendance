import { useEffect, useRef, useState } from 'react'

// Side-on shootaround. Drag back from the ball, release to shoot.
const W = 400, H = 300
const FLOOR = 282
const R = 11 // ball radius
const RIM_Y = 118, RIM_FRONT = 306, RIM_BACK = 346
const BOARD_X = 352, BOARD_TOP = 64, BOARD_BOT = 132
const G = 980, POWER = 5.6, MAX_V = 760

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
const bestKey = 'hoop-best-streak'

function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)))
  return [ax + t * dx, ay + t * dy]
}

function newSpot() {
  return { x: 40 + Math.random() * 150, y: 175 + Math.random() * 70 }
}

export default function HoopGame({ className = '' }) {
  const canvasRef = useRef(null)
  const g = useRef(null)
  const [hud, setHud] = useState({ made: 0, shots: 0, streak: 0, best: 0, call: '' })

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const best = Number(localStorage.getItem(bestKey) || 0)
    const spot = newSpot()
    const s = g.current = {
      ball: { x: spot.x, y: spot.y, vx: 0, vy: 0, a: 0 },
      home: spot, state: 'ready', aim: null, t: 0,
      touched: false, scored: false, sway: 0, made: 0, shots: 0, streak: 0, best, call: '', callT: 0,
      raf: 0, last: 0, colors: {},
    }
    setHud({ made: 0, shots: 0, streak: 0, best, call: '' })

    function readColors() {
      s.colors = {
        line: css('--color-line'), chalk: css('--color-chalk'), muted: css('--color-muted'),
        ball: css('--color-leather'), seam: css('--color-on-accent'), panel: css('--color-panel'),
      }
    }
    readColors()

    function fit() {
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth
      canvas.width = w * dpr
      canvas.height = (w * H / W) * dpr
      ctx.setTransform((w * dpr) / W, 0, 0, (w * dpr) / W, 0, 0)
      draw()
    }

    function launchVelocity(aim) {
      let vx = (s.ball.x - aim.x) * POWER, vy = (s.ball.y - aim.y) * POWER
      const sp = Math.hypot(vx, vy)
      if (sp > MAX_V) { vx *= MAX_V / sp; vy *= MAX_V / sp }
      return [vx, vy]
    }

    function collidePoint(cx, cy, e = 0.55) {
      const b = s.ball
      const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy)
      if (d >= R || d === 0) return false
      const nx = dx / d, ny = dy / d
      b.x = cx + nx * R; b.y = cy + ny * R
      const vn = b.vx * nx + b.vy * ny
      if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny }
      return true
    }

    function endShot() {
      s.shots++
      if (s.scored) {
        s.made++; s.streak++
        if (s.streak > s.best) { s.best = s.streak; localStorage.setItem(bestKey, String(s.best)) }
      } else {
        s.streak = 0
        s.call = 'Miss'; s.callT = 0.9
      }
      s.home = newSpot()
      Object.assign(s.ball, { x: s.home.x, y: s.home.y, vx: 0, vy: 0 })
      s.state = 'ready'
      setHud({ made: s.made, shots: s.shots, streak: s.streak, best: s.best, call: s.call })
    }

    function step(dt) {
      const b = s.ball
      const prevY = b.y
      b.vy += G * dt
      b.x += b.vx * dt; b.y += b.vy * dt
      b.a += (b.vx * dt) / R
      if (collidePoint(RIM_FRONT, RIM_Y)) s.touched = true
      if (collidePoint(RIM_BACK, RIM_Y)) s.touched = true
      const [bx, by] = closestOnSegment(b.x, b.y, BOARD_X, BOARD_TOP, BOARD_X, BOARD_BOT)
      if (collidePoint(bx, by, 0.6)) s.touched = true
      if (b.y + R > FLOOR) { b.y = FLOOR - R; b.vy *= -0.5; b.vx *= 0.75 }
      if (!s.scored && prevY < RIM_Y && b.y >= RIM_Y && b.x > RIM_FRONT + 3 && b.x < RIM_BACK - 3 && b.vy > 0) {
        s.scored = true; s.sway = 1
        s.call = s.touched ? 'Bucket' : 'Swish'; s.callT = 1.1
        setHud((h) => ({ ...h, call: s.call }))
      }
      s.t += dt
      const resting = b.y >= FLOOR - R - 0.5 && Math.abs(b.vy) < 40
      if (s.t > 3.2 || b.x < -40 || b.x > W + 40 || (resting && s.t > 0.6)) endShot()
    }

    function drawBall(x, y, a, alpha = 1) {
      const c = s.colors
      ctx.save(); ctx.globalAlpha = alpha
      ctx.translate(x, y); ctx.rotate(a)
      ctx.fillStyle = c.ball
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = c.seam; ctx.lineWidth = 1.1
      ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, -R); ctx.lineTo(0, R); ctx.stroke()
      ctx.beginPath(); ctx.arc(-R * 1.35, 0, R * 0.95, -0.85, 0.85); ctx.stroke()
      ctx.beginPath(); ctx.arc(R * 1.35, 0, R * 0.95, Math.PI - 0.85, Math.PI + 0.85); ctx.stroke()
      ctx.restore()
    }

    function draw() {
      const c = s.colors
      ctx.clearRect(0, 0, W, H)
      // floor and the three-point line marker
      ctx.strokeStyle = c.line; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.moveTo(0, FLOOR); ctx.lineTo(W, FLOOR); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(150, FLOOR - 5); ctx.lineTo(150, FLOOR + 5); ctx.stroke()
      // stanchion
      ctx.strokeStyle = c.muted; ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(BOARD_X + 3, BOARD_BOT - 10); ctx.lineTo(385, BOARD_BOT); ctx.lineTo(385, FLOOR); ctx.stroke()
      // backboard
      ctx.strokeStyle = c.chalk; ctx.lineWidth = 4
      ctx.beginPath(); ctx.moveTo(BOARD_X, BOARD_TOP); ctx.lineTo(BOARD_X, BOARD_BOT); ctx.stroke()
      // net
      const sway = Math.sin(s.sway * 14) * s.sway * 4
      ctx.strokeStyle = c.muted; ctx.lineWidth = 1
      for (let i = 0; i <= 4; i++) {
        const top = RIM_FRONT + ((RIM_BACK - RIM_FRONT) * i) / 4
        const bot = RIM_FRONT + 7 + ((RIM_BACK - RIM_FRONT - 14) * i) / 4 + sway
        ctx.beginPath(); ctx.moveTo(top, RIM_Y); ctx.lineTo(bot, RIM_Y + 26); ctx.stroke()
      }
      ctx.beginPath(); ctx.moveTo(RIM_FRONT + 3, RIM_Y + 13); ctx.lineTo(RIM_BACK - 3 + sway / 2, RIM_Y + 13); ctx.stroke()
      // ball behind rim front when dropping through
      const b = s.ball
      // rim
      ctx.strokeStyle = c.ball; ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(RIM_FRONT, RIM_Y); ctx.lineTo(BOARD_X - 2, RIM_Y); ctx.stroke()
      // aim preview
      if (s.state === 'aiming' && s.aim) {
        const [vx, vy] = launchVelocity(s.aim)
        ctx.fillStyle = c.muted
        for (let i = 1; i <= 9; i++) {
          const t = i * 0.06
          ctx.beginPath(); ctx.arc(b.x + vx * t, b.y + vy * t + 0.5 * G * t * t, 1.8, 0, Math.PI * 2); ctx.fill()
        }
        ctx.strokeStyle = c.line; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4])
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(s.aim.x, s.aim.y); ctx.stroke(); ctx.setLineDash([])
      }
      if (s.state === 'ready' || s.state === 'aiming') {
        ctx.strokeStyle = c.line; ctx.lineWidth = 1
        ctx.beginPath(); ctx.ellipse(s.home.x, FLOOR, 14, 3, 0, 0, Math.PI * 2); ctx.stroke()
      }
      drawBall(b.x, b.y, b.a)
      // call-out
      if (s.callT > 0) {
        ctx.globalAlpha = Math.min(1, s.callT * 2)
        ctx.fillStyle = s.call === 'Miss' ? c.muted : c.ball
        ctx.font = '800 34px "Big Shoulders Display", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(s.call.toUpperCase(), 200, 70)
        ctx.globalAlpha = 1
      }
      if (s.shots === 0 && s.state === 'ready') {
        ctx.fillStyle = c.muted; ctx.font = '500 13px "Instrument Sans Variable", sans-serif'; ctx.textAlign = 'left'
        ctx.fillText('Drag back from the ball, let go to shoot', 16, 24)
      }
    }

    function loop(now) {
      const dt = Math.min(0.033, (now - (s.last || now)) / 1000)
      s.last = now
      if (s.state === 'flying') {
        // sub-steps keep the rim from being tunnelled through
        for (let i = 0; i < 4; i++) if (s.state === 'flying') step(dt / 4)
      }
      s.sway = Math.max(0, s.sway - dt * 1.2)
      s.callT = Math.max(0, s.callT - dt)
      draw()
      if (s.state === 'flying' || s.sway > 0 || s.callT > 0) s.raf = requestAnimationFrame(loop)
      else { s.raf = 0; s.last = 0 }
    }
    const kick = () => { if (!s.raf) s.raf = requestAnimationFrame(loop) }

    function toWorld(e) {
      const r = canvas.getBoundingClientRect()
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
    }
    function down(e) {
      if (s.state !== 'ready') return
      const p = toWorld(e)
      if (Math.hypot(p.x - s.ball.x, p.y - s.ball.y) > 46) return
      canvas.setPointerCapture(e.pointerId)
      s.state = 'aiming'; s.aim = p; draw()
    }
    function move(e) {
      if (s.state !== 'aiming') return
      s.aim = toWorld(e); draw()
    }
    function up() {
      if (s.state !== 'aiming') return
      const [vx, vy] = launchVelocity(s.aim)
      s.aim = null
      if (Math.hypot(vx, vy) < 120) { s.state = 'ready'; draw(); return }
      Object.assign(s.ball, { vx, vy })
      s.state = 'flying'; s.t = 0; s.touched = false; s.scored = false
      kick()
    }
    const onTheme = () => { readColors(); draw() }

    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    window.addEventListener('resize', fit)
    window.addEventListener('themechange', onTheme)
    document.fonts?.ready.then(draw)
    fit()
    return () => {
      cancelAnimationFrame(s.raf)
      window.removeEventListener('resize', fit)
      window.removeEventListener('themechange', onTheme)
    }
  }, [])

  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold">Shootaround</h2>
        <div className="flex gap-4 text-sm text-muted">
          <span><span className="tnum font-semibold text-chalk">{hud.made}</span> of {hud.shots} made</span>
          <span>Streak <span className="tnum font-semibold text-chalk">{hud.streak}</span></span>
          <span>Best <span className="tnum font-semibold text-chalk">{hud.best}</span></span>
        </div>
      </div>
      <canvas ref={canvasRef} className="block aspect-[4/3] w-full touch-none select-none rounded-lg border border-line bg-panel"
        role="img" aria-label="Mini basketball game. Drag back from the ball and let go to shoot at the hoop." />
    </div>
  )
}
