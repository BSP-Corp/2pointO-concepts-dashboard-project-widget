import { useState, type ReactNode } from 'react'
import { LOGO_URL } from '@/lib/logo'
import { photoOf } from '@/lib/photos'
import { Modal } from './ui'

/** Avatar: the person's photo (Users.Image) when Creator gave one, else their initials */
export function Avatar({ name, size = 22, ring = false }: { name: string; size?: number; ring?: boolean }) {
  const photo = photoOf(name)
  const [broken, setBroken] = useState('')
  const ini =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join('') || '—'
  return (
    <span className={`ax-av${ring ? ' ax-av--ring' : ''}`} style={{ ['--ax-av' as string]: `${size}px` }} aria-hidden="true">
      {photo && broken !== photo ? <img src={photo} alt="" className="ax-av__img" referrerPolicy="no-referrer" onError={() => setBroken(photo)} /> : ini}
    </span>
  )
}

/** 2.0 Concepts logo → Home */
export function Logo({ onHome }: { onHome: () => void }) {
  return (
    <button type="button" className="ax-logo" onClick={onHome} aria-label="2.0 Concepts home — Projects" title="Home · Projects">
      {LOGO_URL ? <img src={LOGO_URL} alt="" /> : <span className="ax-logo__text">2.0</span>}
    </button>
  )
}

export function Sec({
  title,
  sub,
  end,
  note,
  foot,
  children,
  full,
  visible,
  id,
}: {
  title: string
  sub?: ReactNode
  end?: ReactNode
  note?: ReactNode
  foot?: ReactNode
  children: ReactNode
  full?: boolean
  visible?: boolean
  id?: string
}) {
  const hid = `ax-${title.replace(/\W+/g, '-').toLowerCase()}`
  return (
    <section id={id} aria-labelledby={hid} className={`ax-sec${full ? ' ax-sec--full' : ''}${visible ? ' ax-sec--visible' : ''}`}>
      <div className="ax-sec__head">
        <h2 id={hid}>{title}</h2>
        {sub !== undefined && <span className="ax-sec__sub">{sub}</span>}
        {end !== undefined && <span className="ax-sec__end">{end}</span>}
      </div>
      {note && <div className="ax-sec__note">{note}</div>}
      {children}
      {foot && <div className="ax-sec__foot">{foot}</div>}
    </section>
  )
}

/** Stat tile: label left, value right (or stacked with `col`) */
export function Stat({
  label,
  value,
  sub,
  icon,
  valueClass = '',
  col = false,
  title,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  icon?: ReactNode
  valueClass?: string
  col?: boolean
  title?: string
}) {
  if (col)
    return (
      <div className="ax-stat ax-stat--col" title={title}>
        <span className="ax-stat__label">{label}</span>
        <span className={`ax-stat__value ${valueClass}`}>{value}</span>
        {sub !== undefined && <span className="ax-stat__sub ax-ell">{sub}</span>}
      </div>
    )
  return (
    <div className="ax-stat" title={title}>
      <div className="ax-stat__main">
        <span className="ax-stat__label">{label}</span>
        {sub !== undefined && <span className="ax-stat__sub ax-ell">{sub}</span>}
      </div>
      <span className={`ax-stat__value ${valueClass}`}>{value}</span>
      {icon && <span className="ax-stat__icon">{icon}</span>}
    </div>
  )
}

export function Bar({ pct, tint = false, width = 80 }: { pct: number; tint?: boolean; width?: number }) {
  const p = Math.max(0, Math.min(100, Math.round(pct)))
  return (
    <span className={`ax-track${tint ? ' ax-track--tint' : ''}`} style={{ width }}>
      <span className={p === 100 ? 'is-done' : ''} style={{ width: `${p}%` }} />
    </span>
  )
}

/** Big alert for parts of 2.0 Concepts that are not built yet (Services, Schedule, Hardware list) */
export function useInDevelopment() {
  const [what, setWhat] = useState<string | null>(null)
  const alert = what ? (
    <Modal title={what} onClose={() => setWhat(null)}>
      <div className="ax-dev" role="alert">
        <span className="ax-dev__badge" aria-hidden="true">
          🚧
        </span>
        <p className="ax-dev__title">IN DEVELOPMENT</p>
        <p className="ax-dev__text">
          <b>{what}</b> is being built and is not available yet. It will open here once it is released.
        </p>
        <button type="button" className="gc-btn gc-btn--primary" onClick={() => setWhat(null)} autoFocus>
          OK
        </button>
      </div>
    </Modal>
  ) : null
  return { open: setWhat, alert }
}

export const Icons = {
  search: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  ),
  task: (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M9 11l3 3 8-8" />
      <path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" />
    </svg>
  ),
  risk: (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 3l9 16H3z" />
      <path d="M12 10v4M12 17h.01" />
    </svg>
  ),
  cal: (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  ),
  chev: (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  ),
}
