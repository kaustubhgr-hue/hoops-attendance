const paths = {
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  mark: 'M5 4h14v16H5zM9 9l2 2 4-4M9 15h6',
  players: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14c2 .8 3 3 3 6',
  sessions: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
  me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.4 3.6-8 8-8s8 3.6 8 8',
  team: 'M3 20V9l9-5 9 5v11M8 20v-6h8v6',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  chain: 'M9 15l6-6M10.5 6.5l1.5-1.5a4 4 0 0 1 5.7 5.7L16.2 12M13.5 17.5 12 19a4 4 0 0 1-5.7-5.7L7.8 12',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M9 15l2 2 4-4',
  whistle: 'M14 9h7v4h-5a5 5 0 1 1-5-5h3zM8 13h.01',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  arrow: 'M4 17l6-6 4 4 6-7M15 8h5v5',
  chevron: 'M6 9l6 6 6-6',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  x: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  down: 'M12 4v12M7 11l5 5 5-5M5 20h14',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  report: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
}
export default function Icon({ name, className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name]} />
    </svg>
  )
}
