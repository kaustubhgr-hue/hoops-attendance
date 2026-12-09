import { useRef, useState } from 'react'

const COMMIT = 80 // px a finger has to travel to mark

// Touch only: swipe right marks present, swipe left marks absent. Mouse users keep the buttons.
export default function SwipeRow({ onSwipe, children, className = '' }) {
  const [dx, setDx] = useState(0)
  const [settling, setSettling] = useState(false)
  const g = useRef(null)

  function down(e) {
    if (e.pointerType === 'mouse') return
    g.current = { x: e.clientX, y: e.clientY, id: e.pointerId, dragging: false, moved: false }
    setSettling(false)
  }
  function move(e) {
    const s = g.current
    if (!s || s.id !== e.pointerId) return
    const mx = e.clientX - s.x, my = e.clientY - s.y
    if (!s.dragging) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { g.current = null; return } // a scroll
      if (Math.abs(mx) < 10) return
      s.dragging = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    s.moved = true
    setDx(Math.max(-140, Math.min(140, mx)))
  }
  function up() {
    const s = g.current
    g.current = null
    if (!s?.dragging) return
    if (dx >= COMMIT) { onSwipe('present'); navigator.vibrate?.(12) }
    else if (dx <= -COMMIT) { onSwipe('absent'); navigator.vibrate?.(12) }
    setSettling(true)
    setDx(0)
    swallowClick.current = true
    setTimeout(() => { swallowClick.current = false }, 50)
  }
  const swallowClick = useRef(false)

  const reveal = Math.min(1, Math.abs(dx) / COMMIT)
  const side = dx > 0 ? 'present' : 'absent'
  return (
    <li className={`relative overflow-hidden ${className}`}>
      {dx !== 0 && (
        <div aria-hidden className={`absolute inset-0 flex items-center px-5 text-sm font-semibold text-on-accent ${dx > 0 ? 'justify-start' : 'justify-end'}`}
          style={{ background: `var(--color-st-${side})`, opacity: 0.35 + reveal * 0.65 }}>
          {side === 'present' ? 'Present' : 'Absent'}
        </div>
      )}
      <div
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onClickCapture={(e) => { if (swallowClick.current) { e.stopPropagation(); e.preventDefault() } }}
        className={`relative bg-panel ${settling ? 'transition-transform duration-200' : ''}`}
        style={{ transform: `translateX(${dx}px)`, touchAction: 'pan-y' }}>
        {children}
      </div>
    </li>
  )
}
