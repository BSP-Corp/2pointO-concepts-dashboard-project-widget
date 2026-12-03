import { useEffect, useId, useRef, useState } from 'react'
import type { DashboardProject } from '@/types/domain'
import { Icons } from '@/features/console/artifactUi'

/**
 * Find a project: typing filters the project cards (as before) and a click on the box lists the matching projects;
 * choosing one opens it.
 */
export function ProjectSearch({ value, onChange, projects, onOpen }: { value: string; onChange: (v: string) => void; projects: DashboardProject[]; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const listId = useId()
  const rows = projects.slice(0, 200)
  useEffect(() => setActive(0), [value])
  useEffect(() => {
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close, true)
    return () => document.removeEventListener('mousedown', close, true)
  }, [])
  const pick = (p: DashboardProject) => (setOpen(false), onOpen(p.id))
  return (
    <div className="ax-search__box ax-psearch" ref={box}>
      {Icons.search}
      <input
        type="search"
        role="combobox"
        aria-label="Find a project"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        value={value}
        placeholder="Find a project — name, PR #, account, stage…"
        onChange={(e) => (onChange(e.target.value), setOpen(true))}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') (e.preventDefault(), setOpen(true), setActive((a) => Math.min(a + 1, rows.length - 1)))
          else if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)))
          else if (e.key === 'Enter' && open && rows[active]) (e.preventDefault(), pick(rows[active]))
          else if (e.key === 'Escape') setOpen(false)
        }}
      />
      <button type="button" className="gc-combo__chev" tabIndex={-1} aria-hidden="true" onMouseDown={(e) => (e.preventDefault(), setOpen((o) => !o))}>
        ▾
      </button>
      {open && (
        <ul className="gc-combo__list" role="listbox" id={listId} aria-label="Projects">
          {rows.length === 0 ? (
            <li className="gc-combo__empty" aria-disabled="true">
              {value ? `No project matches “${value}”` : 'No projects yet'}
            </li>
          ) : (
            rows.map((p, i) => (
              <li key={p.id} role="option" aria-selected={i === active} className={`gc-combo__item ${i === active ? 'is-active' : ''}`}
                onMouseEnter={() => setActive(i)} onMouseDown={(ev) => (ev.preventDefault(), pick(p))}>
                <span className="gc-combo__top">
                  <span className="gc-deal__name">{p.name || '—'}</span>
                  {p.reference && <span className="gc-soft">{p.reference}</span>}
                </span>
                <span className="gc-small gc-soft">{[p.client, p.status].filter(Boolean).join(' · ') || '—'}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
