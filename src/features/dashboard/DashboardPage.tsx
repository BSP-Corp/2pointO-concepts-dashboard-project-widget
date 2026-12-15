import { useMemo, useState } from 'react'
import { useDashboard, useDashboardField } from '@/features/projects/api'
import type { Nav } from '@/features/console/ConsoleApp'
import { Avatar, Logo, Stat, useInDevelopment } from '@/features/console/artifactUi'
import { ErrorPanel, SectionSkeleton } from '@/features/console/ui'
import { formatDate, formatMoney, statusKey } from '@/lib/utils'
import type { DashboardField, DashboardProject, GoToEstimate } from '@/types/domain'
import { localToday } from '@/features/project/model'
import { PERSON_COLORS } from '@/features/project/stageColors'
import { DealSearch } from './DealSearch'
import { ProjectSearch } from './ProjectSearch'

/**
 * Status groups (project lifecycle): Completed, DLP / Service and Closed = closed; On Hold; Cancelled;
 * every other stage = active.
 */
const group = (status: string) => {
  const k = statusKey(status)
  return /^(completed|dlp|closed)/.test(k) ? 'Closed' : k === 'on hold' ? 'On Hold' : k === 'cancelled' ? 'Cancelled' : 'Active'
}
/** Health: same rule as the Project Widget — a delayed milestone or an open Critical risk = At Risk. Closed projects are not rated. */
export const healthOf = (p: DashboardProject) => (group(p.status) === 'Closed' || group(p.status) === 'Cancelled' ? 'Closed' : p.milestonesDelayed > 0 || p.risksCritical > 0 ? 'At Risk' : 'On Track')
const isOverdue = (p: DashboardProject, today: string) => group(p.status) !== 'Closed' && group(p.status) !== 'Cancelled' && !!p.completionDate && p.completionDate < today
const HEALTH_DOT: Record<string, string> = { 'At Risk': '#e07b3c', 'On Track': '#8cc152', Closed: '#c3c8d2' }
const aed = (n: number) => `AED ${Math.round(n).toLocaleString('en-US')}`
const SECTIONS = ['Services', 'Schedule', 'Hardware list'] as const

/** Projects in view: every word of the search must appear in the name, PR #, account or stage */
export function matchesProject(p: DashboardProject, q: string) {
  const hay = [p.reference, p.name, p.client, p.status].join(' ').toLowerCase()
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w))
}

/** Cost analyses in view: every word of the New cost analysis search must appear in the quote, PR #, customer, status, stage, owner or total */
export function matchesEstimate(e: GoToEstimate, q: string) {
  const hay = [e.reference, e.quoteNo, e.version, e.customer, e.status, e.dealStage, e.owner, String(e.total)].join(' ').toLowerCase()
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w))
}

type HomeTab = 'projects' | 'costAnalysis'

/**
 * Home — Projects (2.0 Concepts artifact "Projects — Main Home Dashboard"): sections bar, the CRM deal lookup (New cost
 * analysis), the project search box (filters the cards), the five figures, Needs attention and one card per project with the hours booked this month.
 * Two tabs (2PO-I107): Projects (Find a project, figures, project cards) and Cost Analysis (the New cost analysis deal lookup and
 * one card per cost analysis — Widget.project_dashboard "estimates", latest versions; a card opens it like the deal lookup does).
 */
export function DashboardPage({ nav }: { nav: Nav }) {
  const q = useDashboard()
  const field = useDashboardField()
  const dev = useInDevelopment()
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<HomeTab>('costAnalysis')
  const [caSearch, setCaSearch] = useState('')
  const today = localToday()

  const m = useMemo(() => {
    if (!q.data) return undefined
    const ps = [...q.data.projects].sort((a, b) => (b.reference || '').localeCompare(a.reference || ''))
    const active = ps.filter((p) => group(p.status) === 'Active' || group(p.status) === 'On Hold')
    return {
      ps,
      active: active.length,
      atRisk: active.filter((p) => healthOf(p) === 'At Risk').length,
      overdue: ps.filter((p) => isOverdue(p, today)),
      value: active.reduce((t, p) => t + p.value, 0),
    }
  }, [q.data, today])

  const list = m ? m.ps.filter((p) => matchesProject(p, search)) : []
  const estimates = useMemo(() => [...(q.data?.estimates ?? [])].sort((a, b) => (b.reference || '').localeCompare(a.reference || '') || Number(b.id) - Number(a.id)), [q.data])
  const caList = estimates.filter((e) => matchesEstimate(e, caSearch))
  const f = field.data
  const util = f?.utilisation
  const attention = m
    ? [
        ...m.overdue.map((p) => ({ tone: 'red' as const, text: `Overdue · ${p.reference} ${p.name} · due ${formatDate(p.completionDate).replace(/ \d{4}$/, '')}`, projectId: p.id })),
        ...(f?.attention ?? []),
      ]
    : []

  return (
    <main className="ax ax-page">
      <div className="ax-wrap ax-card">
        <div className="ax-bar">
          <Logo onHome={nav.home} />
          <nav className="ax-nav" aria-label="Sections">
            <button type="button" aria-current={tab === 'costAnalysis' ? 'page' : undefined} onClick={() => setTab('costAnalysis')}>
              Cost Analysis
            </button>
            <button type="button" aria-current={tab === 'projects' ? 'page' : undefined} onClick={() => setTab('projects')}>
              Projects
            </button>
            {SECTIONS.map((s) => (
              <button key={s} type="button" onClick={() => dev.open(s)}>
                {s}
              </button>
            ))}
          </nav>
          {tab === 'costAnalysis' ? (
            <div className="gc-finder gc-finder--search ax-deal" title="CRM opportunities that have no cost analysis yet">
              <span className="gc-finder__label">New cost analysis</span>
              <DealSearch onCreated={nav.newCostAnalysis} onSearch={setCaSearch} />
            </div>
          ) : (
            <div className="ax-search" role="search">
              <ProjectSearch value={search} onChange={setSearch} projects={list} onOpen={nav.project} />
            </div>
          )}
          {q.data?.user && (
            <div className="ax-bar__end">
              <span className="ax-user" title={`Signed in as ${q.data.user}`}>
                <Avatar name={q.data.user} />
                {q.data.user}
              </span>
            </div>
          )}
        </div>
      </div>

      {q.error ? (
        <div className="ax-wrap">
          <ErrorPanel error={q.error} onRetry={() => q.refetch()} />
        </div>
      ) : !m ? (
        <div className="ax-wrap">
          <SectionSkeleton label={tab === 'costAnalysis' ? 'Loading cost analyses' : 'Loading projects'} />
        </div>
      ) : tab === 'costAnalysis' ? (
        <section aria-labelledby="ax-cost-analyses" className="ax-wrap ax-sec">
          <div className="ax-sec__head">
            <h2 id="ax-cost-analyses">Cost analyses ({caList.length})</h2>
            <span className="ax-sec__sub">Click a card to open the cost analysis</span>
          </div>
          {caList.length === 0 ? (
            <div className="ax-empty">{estimates.length ? `No cost analysis matches “${caSearch}”` : 'No cost analyses — Widget.project_dashboard returned no Estimate records (latest versions).'}</div>
          ) : (
            <div className="ax-cards">
              {caList.map((e) => (
                <CostAnalysisCard key={e.id} e={e} onOpen={() => nav.newCostAnalysis(e.id)} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          <div className="ax-wrap ax-stats" style={{ ['--ax-n' as string]: 5 }}>
            <Stat label="Active projects" value={m.active} />
            <Stat label="At risk" value={m.atRisk} valueClass={m.atRisk ? 'ax-risk' : ''} />
            <Stat label="Overdue" value={m.overdue.length} valueClass={m.overdue.length ? 'ax-red' : ''} />
            <Stat
              label="Field utilisation"
              value={util === null || util === undefined ? '—' : `${util}%`}
              valueClass={util === null || util === undefined ? 'ax-mute' : util < 60 ? 'ax-risk' : 'ax-good'}
              title={fieldTitle(field.error, util)}
            />
            <Stat label="Contract value" value={aed(m.value)} />
          </div>

          <section aria-labelledby="ax-projects" className="ax-wrap ax-sec">
            <div className="ax-sec__head">
              <h2 id="ax-projects">Projects ({list.length})</h2>
              <span className="ax-sec__sub">Click a card to open the project</span>
            </div>
            <div className="ax-attn">
              <span className="ax-attn__label">Needs attention</span>
              {attention.length === 0 ? (
                <span className="ax-mute">{field.isLoading ? 'Checking…' : 'Nothing needs attention'}</span>
              ) : (
                attention.slice(0, 8).map((a, i) => (
                  <button key={i} type="button" className={`ax-chip ax-chip--${a.tone}`} onClick={() => a.projectId && nav.project(a.projectId)} disabled={!a.projectId}>
                    <span className="ax-dot" />
                    {a.text}
                  </button>
                ))
              )}
            </div>
            {list.length === 0 ? (
              <div className="ax-empty">{m.ps.length ? `No project matches “${search}”` : 'No projects — Widget.project_dashboard returned no Project records for your user.'}</div>
            ) : (
              <div className="ax-cards">
                {list.map((p) => (
                  <ProjectCard key={p.id} p={p} today={today} hours={f?.hours[p.id]} hoursKnown={!!f} onOpen={() => nav.project(p.id)} />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {dev.alert}
    </main>
  )
}

/** One cost analysis (latest Estimate version), in the project card style; opens it in the Cost Analysis widget */
function CostAnalysisCard({ e, onOpen }: { e: GoToEstimate; onOpen: () => void }) {
  return (
    <button type="button" className="ax-pc" onClick={onOpen} aria-label={`Open cost analysis ${[e.reference, e.quoteNo].filter(Boolean).join(' ') || e.id}`}>
      <span className="ax-pc__top">
        <span className="ax-pc__text">
          <span className="ax-pc__line1">
            <span className="ax-pc__pr">{e.reference || '—'}</span>
            <span className="ax-pc__name ax-ell">
              {e.quoteNo || 'Cost analysis'}
              {e.version ? ` · ${e.version}` : ''}
            </span>
          </span>
          <span className="ax-ell" style={{ color: 'var(--ax-body)' }}>
            {e.customer || '—'}
          </span>
          <span className="ax-ell ax-soft">
            {[e.status || 'No status', e.dealStage].filter(Boolean).join(' · ')} · {e.date ? formatDate(e.date) : '—'}
          </span>
        </span>
        {e.projectId && <span className="ax-pc__health" style={{ background: HEALTH_DOT['On Track'] }} title="A project exists for this cost analysis" />}
      </span>
      <span className="ax-pc__line1">
        <b>{formatMoney(e.total)}</b>
        {e.owner && <span className="ax-ell ax-soft">{e.owner}</span>}
      </span>
    </button>
  )
}

const fieldTitle = (error: Error | null, util: number | null | undefined) =>
  error ? 'Field utilisation is in development' : util === null ? 'No technicians (Users with a technician role)' : 'Technicians’ booked days this week ÷ working days (work orders)'

function ProjectCard({ p, today, hours, hoursKnown, onOpen }: { p: DashboardProject; today: string; hours?: DashboardField['hours'][string]; hoursKnown: boolean; onOpen: () => void }) {
  const h = healthOf(p)
  const overdue = isOverdue(p, today)
  const people = [...(hours ?? [])].filter((x) => x.hours > 0).sort((a, b) => b.hours - a.hours)
  const total = people.reduce((t, x) => t + x.hours, 0)
  let acc = 0
  const stops = people.map((x, i) => {
    const a0 = (acc / total) * 360
    acc += x.hours
    return `${PERSON_COLORS[i % PERSON_COLORS.length]} ${a0}deg ${(acc / total) * 360}deg`
  })
  const top = people.slice(0, 4)
  const rest = people.slice(4)
  const restH = rest.reduce((t, x) => t + x.hours, 0)
  return (
    <button type="button" className="ax-pc" onClick={onOpen} aria-label={`Open ${p.reference} ${p.name}`}>
      <span className="ax-pc__top">
        <span className="ax-pc__text">
          <span className="ax-pc__line1">
            <span className="ax-pc__pr">{p.reference || '—'}</span>
            <span className="ax-pc__name ax-ell">{p.name || '—'}</span>
          </span>
          <span className="ax-ell" style={{ color: 'var(--ax-body)' }}>
            {p.client || '—'}
          </span>
          <span className="ax-ell ax-soft">
            {p.status || 'No status'} · <span className={overdue ? 'ax-red' : ''}>due {p.completionDate ? formatDate(p.completionDate) : '—'}</span>
          </span>
        </span>
        <span className="ax-pc__health" style={{ background: HEALTH_DOT[h] }} title={`Health: ${h}`} />
      </span>
      <span className="ax-pc__time">
        <span className="ax-donut" style={total ? { background: `conic-gradient(${stops.join(', ')})` } : undefined}>
          <span className="ax-donut__hole">
            <b>{hoursKnown ? Math.round(total) : '—'}</b>
            <span>hrs</span>
          </span>
        </span>
        <span className="ax-techs">
          {!hoursKnown ? <span className="ax-mute">Hours in development</span> : total === 0 && <span className="ax-mute">No time booked</span>}
          {top.map((x, i) => (
            <span key={x.name} className="ax-techs__row">
              <span className="ax-dot" style={{ background: PERSON_COLORS[i % PERSON_COLORS.length] }} />
              <Avatar name={x.name} size={16} />
              <span className="ax-ell">{x.name.split(' ')[0]}</span>
              <span>{Math.round(x.hours)} h</span>
            </span>
          ))}
          {restH > 0 && (
            <span className="ax-techs__row">
              <span className="ax-dot" style={{ background: '#c3c8d2' }} />
              <span className="ax-ell">
                +{rest.length} {rest.length === 1 ? 'other' : 'others'}
              </span>
              <span>{Math.round(restH)} h</span>
            </span>
          )}
        </span>
      </span>
    </button>
  )
}
