import { useState } from 'react'
import Icon from './Icon'

export default function ThemeToggle({ className = '' }) {
  const [light, setLight] = useState(() => document.documentElement.dataset.theme === 'light')
  function flip() {
    const next = !light
    setLight(next)
    if (next) document.documentElement.dataset.theme = 'light'
    else delete document.documentElement.dataset.theme
    try { localStorage.setItem('theme', next ? 'light' : 'dark') } catch { /* private mode */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next ? '#F1EBDD' : '#0C0C0C')
    window.dispatchEvent(new Event('themechange'))
  }
  return (
    <button onClick={flip} className={`grid h-11 w-11 place-items-center rounded-md text-muted hover:text-chalk ${className}`}
      aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'} title={light ? 'Dark mode' : 'Light mode'}>
      <Icon name={light ? 'moon' : 'sun'} />
    </button>
  )
}
