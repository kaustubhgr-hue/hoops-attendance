import { useEffect, useRef, useState } from 'react'

// Real-world units (metres): rim at 3.05, rim radius 0.23, ball radius 0.12.
const SHOT = 1.2 // seconds per shot
const RIM_Y = 3.05, RIM_R = 0.23, BALL_R = 0.12, BOARD_Z = -0.38
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim()

// Ball skin: eight-panel layout (equator, one meridian circle, two curved seams) on pebble grain.
function ballMaps(THREE, orange) {
  const W = 1024, H = 512
  const color = document.createElement('canvas'); color.width = W; color.height = H
  const bump = document.createElement('canvas'); bump.width = W; bump.height = H
  const c = color.getContext('2d'), b = bump.getContext('2d')
  c.fillStyle = orange; c.fillRect(0, 0, W, H)
  b.fillStyle = '#808080'; b.fillRect(0, 0, W, H)
  for (let i = 0; i < 26000; i++) { // pebbles
    const x = Math.random() * W, y = Math.random() * H, r = 0.8 + Math.random() * 1.2
    b.fillStyle = Math.random() < 0.5 ? '#9a9a9a' : '#6c6c6c'
    b.beginPath(); b.arc(x, y, r, 0, 6.283); b.fill()
    if (i % 3 === 0) { c.fillStyle = 'rgba(0,0,0,0.05)'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill() }
  }
  const seam = (ctx, col, w) => {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke()
    for (const x of [W / 4, (3 * W) / 4]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke() }
    for (const [cx, dir] of [[0, 1], [W / 2, -1], [W / 2, 1], [W, -1]]) {
      ctx.beginPath()
      for (let y = 0; y <= H; y += 4) {
        const x = cx + dir * Math.sin((y / H) * Math.PI) * W * 0.11
        y === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
  }
  seam(c, '#1c1712', 9)
  seam(b, '#202020', 13)
  const map = new THREE.CanvasTexture(color); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
  const bumpMap = new THREE.CanvasTexture(bump)
  return { map, bumpMap }
}

const ease = (t) => t * t * (3 - 2 * t)

// Flight: in from off-frame left, over the apex, into the rim, then down and out of frame.
function ballAt(p) {
  const A = [-1.45, 2.35, 1.5], C = [-0.62, 3.95, 0.6], E = [0.02, RIM_Y + 0.05, 0.02]
  if (p < 0.6) {
    const t = ease(p / 0.6) * 0.92 + (p / 0.6) * 0.08, u = 1 - t
    return A.map((a, i) => u * u * a + 2 * u * t * C[i] + t * t * E[i])
  }
  const t = (p - 0.6) / 0.4
  return [0.02, E[1] - (0.7 * t + 1.9 * t * t), 0.02 + t * 0.15]
}

export default function ShotLoader({ hold, onDone }) {
  const mount = useRef(null)
  const holdRef = useRef(hold)
  const [leaving, setLeaving] = useState(false)
  holdRef.current = hold

  useEffect(() => {
    let raf = 0, renderer, disposed = false, finishTimer
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    function finish() {
      if (disposed) return
      setLeaving(true)
      finishTimer = setTimeout(() => onDone?.(), 240)
    }
    // Slow network: never keep the page covered waiting for the 3D library.
    const giveUp = setTimeout(() => { if (!renderer && !holdRef.current) finish() }, 1500)

    import('three').then((THREE) => {
      clearTimeout(giveUp)
      if (disposed) return
      const el = mount.current
      const size = el.clientWidth || 320
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.setSize(size, size)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.05
      el.appendChild(renderer.domElement)

      const light = document.documentElement.dataset.theme === 'light'
      const chalk = new THREE.Color(css('--color-chalk'))

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40)
      camera.position.set(0.42, 2.68, 3.05)
      camera.lookAt(-0.14, 3.0, 0)

      scene.add(new THREE.AmbientLight(0xffffff, 0.55))
      const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(2.5, 5, 4); scene.add(key)
      const back = new THREE.DirectionalLight(0xffd2b0, 1.6); back.position.set(-3, 3.5, -3); scene.add(back)
      const fill = new THREE.DirectionalLight(0xbfd0ff, 0.5); fill.position.set(-2, 1, 3); scene.add(fill)

      // Backboard: glass panel, white frame and shooter's square.
      const boardGroup = new THREE.Group()
      boardGroup.position.set(0, RIM_Y + 0.33, BOARD_Z)
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.05, 0.02),
        new THREE.MeshPhysicalMaterial({ color: light ? 0xffffff : 0xcfe0ea, transparent: true, opacity: light ? 0.35 : 0.1, roughness: 0.05, metalness: 0 }),
      )
      boardGroup.add(glass)
      const paint = new THREE.MeshStandardMaterial({ color: chalk, roughness: 0.6 })
      const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.026), paint); m.position.set(x, y, 0.004); boardGroup.add(m) }
      const T = 0.045
      bar(1.8, T, 0, 0.525 - T / 2); bar(1.8, T, 0, -0.525 + T / 2); bar(T, 1.05, -0.9 + T / 2, 0); bar(T, 1.05, 0.9 - T / 2, 0)
      // shooter's square: 59 x 45 cm, bottom edge level with the rim
      const t2 = 0.04, sw = 0.59, sh = 0.45, sy = -0.33 + sh / 2
      bar(sw, t2, 0, sy + sh / 2 - t2 / 2); bar(sw, t2, 0, sy - sh / 2 + t2 / 2); bar(t2, sh, -sw / 2 + t2 / 2, sy); bar(t2, sh, sw / 2 - t2 / 2, sy)
      scene.add(boardGroup)

      // Rim, flange and bracket.
      const rimMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(css('--color-leather')), roughness: 0.35, metalness: 0.55 })
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(RIM_R, 0.011, 16, 64), rimMat)
      hoop.rotation.x = Math.PI / 2; hoop.position.y = RIM_Y; scene.add(hoop)
      const flange = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.16), rimMat)
      flange.position.set(0, RIM_Y, BOARD_Z + 0.08); scene.add(flange)

      // Net: diamond lattice, 12 strands, 5 rows, tapering to the bottom.
      const N = 12, ROWS = 5, NET_H = 0.42
      const base = []
      for (let r = 0; r <= ROWS; r++) {
        const f = r / ROWS
        const radius = RIM_R * (1 - 0.42 * f) * (1 - 0.15 * f * f)
        const y = RIM_Y - NET_H * f
        const row = []
        for (let i = 0; i < N; i++) row.push([((i + (r % 2) * 0.5) / N) * Math.PI * 2, radius, y])
        base.push(row)
      }
      const netPos = new Float32Array(ROWS * N * 2 * 2 * 3)
      const netGeo = new THREE.BufferGeometry()
      netGeo.setAttribute('position', new THREE.BufferAttribute(netPos, 3))
      const net = new THREE.LineSegments(netGeo, new THREE.LineBasicMaterial({ color: chalk, transparent: true, opacity: 0.85 }))
      scene.add(net)
      const spring = { x: 0, v: 0 }

      function vertex(r, i, ball) {
        const [a0, rad0, y0] = base[r][i]
        const f = r / ROWS
        const ripple = spring.x * f
        const a = a0 + ripple * 0.25
        let rad = rad0 * (1 + ripple * 0.18)
        const y = y0 - Math.abs(spring.x) * f * 0.06
        if (ball) { // the ball pushes the net outward as it passes
          const dy = Math.abs(y - ball.y)
          if (dy < BALL_R * 1.2) rad = Math.max(rad, Math.sqrt(Math.max(0, (BALL_R * 1.25) ** 2 - dy * dy)) + 0.01)
        }
        return [Math.cos(a) * rad, y, Math.sin(a) * rad]
      }
      function updateNet(ball) {
        let k = 0
        for (let r = 0; r < ROWS; r++) {
          for (let i = 0; i < N; i++) {
            const top = vertex(r, i, ball)
            const pair = r % 2 === 0 ? [i - 1, i] : [i, i + 1]
            for (const j of pair) {
              const bot = vertex(r + 1, (j + N) % N, ball)
              netPos.set(top, k); netPos.set(bot, k + 3); k += 6
            }
          }
        }
        netGeo.attributes.position.needsUpdate = true
      }

      const { map, bumpMap } = ballMaps(THREE, css('--color-leather'))
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(BALL_R, 64, 48),
        new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 0.6, roughness: 0.62 }),
      )
      ball.rotation.x = 0.3
      scene.add(ball)

      let kicked = false
      function pose(p, dt) {
        const [x, y, z] = ballAt(p)
        ball.position.set(x, y, z)
        ball.rotation.z = p * 9 // backspin
        const inNet = y < RIM_Y + BALL_R && y > RIM_Y - NET_H - BALL_R
        if (p > 0.6 && !kicked) { kicked = true; spring.v += 9 }
        // damped spring for the swish ripple
        spring.v += (-140 * spring.x - 7 * spring.v) * dt
        spring.x += spring.v * dt
        updateNet(inNet ? ball.position : null)
      }

      if (reduced) {
        pose(0.72, 0); renderer.render(scene, camera)
        finishTimer = setTimeout(finish, 500)
        return
      }

      let t0 = performance.now(), last = t0
      function frame(now) {
        const dt = Math.min(0.033, (now - last) / 1000); last = now
        let p = (now - t0) / 1000 / SHOT
        if (p >= 1) {
          if (holdRef.current) { t0 = now; p = 0; kicked = false }
          else { finish(); return }
        }
        pose(p, dt)
        renderer.render(scene, camera)
        raf = requestAnimationFrame(frame)
      }
      updateNet(null)
      raf = requestAnimationFrame(frame)
    }).catch(() => finish())

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      clearTimeout(finishTimer)
      clearTimeout(giveUp)
      if (renderer) {
        renderer.dispose()
        renderer.forceContextLoss()
        renderer.domElement.remove()
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div role="status" aria-label="Loading"
      className={`fixed inset-0 z-50 grid place-items-center bg-court transition-opacity duration-200 ${leaving ? 'opacity-0' : 'opacity-100'}`}>
      <div className="flex flex-col items-center">
        <div ref={mount} className="aspect-square w-[min(340px,82vw)]" />
        <p className="display mt-3 text-lg tracking-[0.2em] text-muted">CHRIST BYC <span className="text-leather">BASKETBALL</span></p>
      </div>
    </div>
  )
}
