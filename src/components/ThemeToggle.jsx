import { useEffect, useState } from 'react'
import Icon from './Icon'

const isLight = () => document.documentElement.dataset.theme === 'light'

// The app always opens in black. This switches to cream for the current visit.
export default function ThemeToggle({ className = '', withLabel = false }) {
  const [light, setLight] = useState(isLight)
  useEffect(() => {
    const sync = () => setLight(isLight())
    window.addEventListener('themechange', sync)
    return () => window.removeEventListener('themechange', sync)
  }, [])
  function flip() {
    const next = !isLight()
    if (next) document.documentElement.dataset.theme = 'light'
    else delete document.documentElement.dataset.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next ? '#F1EBDD' : '#080808')
    window.dispatchEvent(new Event('themechange'))
  }
  const label = light ? 'Dark mode' : 'Light mode'
  if (withLabel) {
    return (
      <button onClick={flip} className={`flex h-[42px] items-center gap-3 rounded-[10px] px-3 text-left text-sm font-medium text-muted hover:text-chalk ${className}`}>
        <Icon name={light ? 'moon' : 'sun'} />{label}
      </button>
    )
  }
  return (
    <button onClick={flip} className={`grid h-11 w-11 place-items-center rounded-[10px] text-muted hover:text-chalk ${className}`}
      aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'} title={label}>
      <Icon name={light ? 'moon' : 'sun'} />
    </button>
  )
}
