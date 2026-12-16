import { useMemo, useState } from 'react'
import { Stat } from '@/features/console/artifactUi'
import { formatDate, formatMoney } from '@/lib/utils'
import type { GoToEstimate } from '@/types/domain'

/**
 * Home — Cost Analysis tab: insights from the latest Estimate versions (Widget.project_dashboard "estimates"):
 * figures, Pipeline by stage (click a stage to filter), Needs attention, and the deals list with Division / Country /
 * Owner filters and a List / Cards switch (List first). Division, Country and Owner filter the figures too.
 */
const MARGIN_TARGET = 40
/** Usual Zoho CRM stage order; stages not listed follow, biggest first */
const STAGE_ORDER = ['quote request', 'qualification', 'needs analysis', 'value proposition', 'identify decision makers', 'in discussion', 'proposal', 'proposal/price quote', 'quote submitted', 'likely to win', 'negotiation/review', 'contract negotiation']

type Scope = 'open' | 'won' | 'lost' | 'all'
type View = 'list' | 'cards'

export const stageOf = (e: GoToEstimate) => e.crmStage || e.dealStage || 'No stage'
export const isWon = (e: GoToEstimate) => /closed\s*won/i.test(stageOf(e)) || !!e.projectId
export const isLost = (e: GoToEstimate) => !isWon(e) && /lost/i.test(stageOf(e))
const isOpen = (e: GoToEstimate) => !isWon(e) && !isLost(e)
const amountOf = (e: GoToEstimate) => (e.crmAmount > 0 ? e.crmAmount : e.total)
const countryKey = (e: GoToEstimate) => e.countryCode || e.country
const countryLabel = (code: string) => (/^(sar|sa|ksa|saudi)/i.test(code) ? 'KSA' : /^(aed|ae|uae|united arab)/i.test(code) ? 'UAE' : code)
const compact = (n: number) => (Math.abs(n) >= 1e6 ? `AED ${(n / 1e6).toFixed(2)}M` : Math.abs(n) >= 1e3 ? `AED ${Math.round(n / 1e3)}k` : `AED ${Math.round(n)}`)
const daysTo = (iso: string, today: string) => Math.round((Date.parse(iso) - Date.parse(today)) / 86400000)
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].sort((a, b) => a.localeCompare(b))

type Flag = { tone: 'red' | 'amber'; text: string }
/** Why an open deal needs attention (worst first) */
export function flagsOf(e: GoToEstimate, today: string): Flag[] {
  if (!isOpen(e)) return []
  const f: Flag[] = []
  if (!(e.total > 0)) f.push({ tone: 'red', text: 'Not priced' })
  if (e.margin !== null && e.total > 0 && e.margin < MARGIN_TARGET) f.push({ tone: 'red', text: `Margin below ${MARGIN_TARGET}%` })
  if (e.closingDate) {
    const d = daysTo(e.closingDate, today)
    if (d < 0) f.push({ tone: 'red', text: 'Closing date passed' })
    else if (d <= 14) f.push({ tone: 'amber', text: `${d} ${d === 1 ? 'day' : 'days'} to close` })
  }
  if (/approv|pending/i.test(e.status) && !/approved|accepted/i.test(e.status)) f.push({ tone: 'amber', text: 'Needs your approval' })
  return f
}

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <span className="ax-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </span>
  )
}

export function CostAnalysisHome({ estimates, search, today, onOpen }: { estimates: GoToEstimate[]; search: (e: GoToEstimate) => boolean; today: string; onOpen: (id: string) => void }) {
  const [division, setDivision] = useState('all')
  const [country, setCountry] = useState('all')
  const [owner, setOwner] = useState('all')
  const [stage, setStage] = useState('')
  const [scope, setScope] = useState<Scope>('open')
  const [view, setView] = useState<View>('list')
  const year = today.slice(0, 4)

  const divisions = useMemo(() => uniq(estimates.map((e) => e.division)), [estimates])
  const countries = useMemo(() => uniq(estimates.map(countryKey)), [estimates])
  const owners = useMemo(() => uniq(estimates.map((e) => e.owner)), [estimates])

  /** Division / Country / Owner: figures, stages and list */
  const base = useMemo(
    () => estimates.filter((e) => (division === 'all' || e.division === division) && (country === 'all' || countryKey(e) === country) && (owner === 'all' || e.owner === owner)),
    [estimates, division, country, owner],
  )

  const k = useMemo(() => {
    const open = base.filter(isOpen)
    const won = base.filter(isWon)
    const lost = base.filter(isLost)
    const thisYear = base.filter((e) => e.date.startsWith(year))
    const wonYear = won.filter((e) => e.date.startsWith(year))
    const sum = (xs: GoToEstimate[], f: (e: GoToEstimate) => number) => xs.reduce((t, e) => t + f(e), 0)
    const decided = won.length + lost.length
    const decidedValue = sum(won, amountOf) + sum(lost, amountOf)
    const margins = open.filter((e) => e.margin !== null && e.total > 0).map((e) => e.margin as number)
    const byStage = new Map<string, GoToEstimate[]>()
    open.forEach((e) => byStage.set(stageOf(e), [...(byStage.get(stageOf(e)) ?? []), e]))
    const rank = (s: string) => {
      const i = STAGE_ORDER.indexOf(s.toLowerCase())
      return i < 0 ? 99 : i
    }
    const pipeline = sum(open, amountOf)
    const stages = [...byStage.entries()]
      .map(([name, xs]) => ({ name, count: xs.length, value: sum(xs, amountOf) }))
      .sort((a, b) => rank(a.name) - rank(b.name) || b.value - a.value)
    return {
      open,
      pipeline,
      noDeal: open.filter((e) => !e.dealName).length,
      quotes: thisYear.length,
      quotesValue: sum(thisYear, (e) => e.total),
      won: wonYear.length,
      wonValue: sum(wonYear, amountOf),
      winRate: decided ? Math.round((won.length / decided) * 100) : null,
      winRateValue: decidedValue ? Math.round((sum(won, amountOf) / decidedValue) * 100) : null,
      margin: margins.length ? Math.round(margins.reduce((t, m) => t + m, 0) / margins.length) : null,
      stages,
      maxStage: Math.max(1, ...stages.map((s) => s.value)),
    }
  }, [base, year])

  const attention = useMemo(
    () =>
      k.open
        .flatMap((e) => flagsOf(e, today).map((f) => ({ e, ...f })))
        .sort((a, b) => (a.tone === b.tone ? 0 : a.tone === 'red' ? -1 : 1)),
    [k.open, today],
  )

  const list = base
    .filter((e) => (scope === 'all' ? true : scope === 'open' ? isOpen(e) : scope === 'won' ? isWon(e) : isLost(e)))
    .filter((e) => !stage || stageOf(e) === stage)
    .filter(search)
  const filtered = division !== 'all' || country !== 'all' || owner !== 'all'
  const scopeName = { open: 'Open deals', won: 'Won deals', lost: 'Lost deals', all: 'All deals' }[scope]

  return (
    <div className="ax-ca">
      <div className="ax-wrap ax-stats ax-ca-stats">
        <Stat label="Open deals" value={k.open.length} sub={filtered ? 'Filtered' : `${k.stages.length} ${k.stages.length === 1 ? 'stage' : 'stages'}`} />
        <Stat label="Pipeline" value={compact(k.pipeline)} sub="CRM deal amount" />
        <Stat label="Quotes created" value={k.quotes} sub={`in ${year} · ${compact(k.quotesValue)}`} />
        <Stat label="Quotes won" value={k.won} valueClass="ax-good" sub={`Closed Won in ${year} · ${compact(k.wonValue)}`} />
        <Stat label="Win rate" value={k.winRate === null ? '—' : `${k.winRate}%`} valueClass="ax-accent" sub={k.winRateValue === null ? 'No closed deals yet' : `by value ${k.winRateValue}%`} />
        <Stat
          label="Avg quoted margin"
          value={k.margin === null ? '—' : `${k.margin}%`}
          valueClass={k.margin === null ? 'ax-mute' : k.margin >= MARGIN_TARGET ? 'ax-good' : 'ax-risk'}
          sub={`target ${MARGIN_TARGET}%`}
        />
      </div>

      <div className="ax-wrap ax-ca-grid">
        <section className="ax-sec" aria-labelledby="ax-ca-stages">
          <div className="ax-sec__head">
            <h2 id="ax-ca-stages">Pipeline by stage</h2>
            <span className="ax-sec__sub">Zoho CRM stages · click one to filter the list</span>
            {stage && (
              <span className="ax-sec__end">
                <button type="button" className="ax-btn ax-btn--onbar" onClick={() => setStage('')}>
                  Clear stage
                </button>
              </span>
            )}
          </div>
          {k.stages.length === 0 ? (
            <div className="ax-empty">No open deals</div>
          ) : (
            <div className="ax-ca-stages">
              {k.stages.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  className="ax-ca-stage"
                  aria-pressed={stage === s.name}
                  onClick={() => {
                    setStage(stage === s.name ? '' : s.name)
                    setScope('open')
                  }}
                >
                  <span className="ax-ca-stage__name">{s.name}</span>
                  <span>
                    <b className="ax-ca-stage__n">{s.count}</b> {s.count === 1 ? 'deal' : 'deals'}
                  </span>
                  <span className="ax-track" style={{ width: '100%' }}>
                    <span style={{ width: `${Math.round((s.value / k.maxStage) * 100)}%` }} />
                  </span>
                  <b className="ax-num">{compact(s.value)}</b>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="ax-sec" aria-labelledby="ax-ca-attn">
          <div className="ax-sec__head">
            <h2 id="ax-ca-attn">Needs attention</h2>
            <span className="ax-sec__end">
              <span className="ax-ca-count">{attention.length}</span>
            </span>
          </div>
          {attention.length === 0 ? (
            <div className="ax-empty">Nothing needs attention</div>
          ) : (
            <ul className="ax-ca-attn">
              {attention.map((a, i) => (
                <li key={i}>
                  <button type="button" onClick={() => onOpen(a.e.id)} title="Open the cost analysis">
                    <span className={`ax-dot ax-ca-dot--${a.tone}`} />
                    <span className="ax-ca-ref">{a.e.reference || a.e.quoteNo || '—'}</span>
                    <span className="ax-ell">{a.text}</span>
                    <span className="ax-ell ax-soft ax-ca-owner">{a.e.owner}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="ax-wrap ax-sec ax-sec--visible" aria-labelledby="ax-cost-analyses">
        <div className="ax-sec__head">
          <h2 id="ax-cost-analyses">
            {scopeName} ({list.length})
          </h2>
          <span className="ax-sec__sub">{stage ? `Stage: ${stage}` : 'From Zoho CRM · latest cost analysis version of each deal'}</span>
          <span className="ax-sec__end ax-ca-filters">
            <Seg label="Deals" value={scope} onChange={setScope} options={[{ value: 'open', label: 'Open' }, { value: 'won', label: 'Won' }, { value: 'lost', label: 'Lost' }, { value: 'all', label: 'All' }]} />
            <Seg label="Division" value={division} onChange={setDivision} options={[{ value: 'all', label: 'All divisions' }, ...divisions.map((d) => ({ value: d, label: d }))]} />
            <Seg label="Country" value={country} onChange={setCountry} options={[{ value: 'all', label: 'All countries' }, ...countries.map((c) => ({ value: c, label: countryLabel(c) }))]} />
            <select className="ax-ca-select" aria-label="Owner" value={owner} onChange={(ev) => setOwner(ev.target.value)}>
              <option value="all">All owners</option>
              {owners.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            <Seg label="View" value={view} onChange={setView} options={[{ value: 'list', label: 'List' }, { value: 'cards', label: 'Cards' }]} />
          </span>
        </div>
        {list.length === 0 ? (
          <div className="ax-empty">{estimates.length ? 'No cost analysis matches these filters' : 'No cost analyses — Widget.project_dashboard returned no Estimate records (latest versions).'}</div>
        ) : view === 'list' ? (
          <div className="ax-scroll">
            <table className="ax-table ax-ca-table">
              <thead>
                <tr>
                  <th>PR #</th>
                  <th>Deal</th>
                  <th>Account</th>
                  <th>Div.</th>
                  <th>Owner</th>
                  <th>Stage</th>
                  <th>Closing</th>
                  <th className="r">CRM amount</th>
                  <th>Cost analysis</th>
                  <th className="r">Quote</th>
                  <th className="r">Margin</th>
                  <th>Flag</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.map((e) => {
                  const fl = flagsOf(e, today)[0]
                  const late = isOpen(e) && !!e.closingDate && e.closingDate < today
                  return (
                    <tr key={e.id}>
                      <td className="nw ax-ca-ref">{e.reference || '—'}</td>
                      <td className="ax-ca-deal">
                        <span className="ax-ell">{e.dealName || e.quoteNo || '—'}</span>
                      </td>
                      <td>
                        <span className="ax-ell ax-ca-acc">{e.account || e.customer || '—'}</span>
                      </td>
                      <td className="nw">
                        {e.division && <span className="ax-ca-div">{e.division}</span>} <span className="ax-soft">{countryLabel(countryKey(e))}</span>
                      </td>
                      <td className="nw">{e.owner || '—'}</td>
                      <td className="nw ax-ca-stagecell">{stageOf(e)}</td>
                      <td className={`nw${late ? ' ax-red' : ''}`}>{e.closingDate ? formatDate(e.closingDate) : '—'}</td>
                      <td className="r nw">{e.crmAmount > 0 ? formatMoney(e.crmAmount) : '—'}</td>
                      <td className="nw">
                        <span className={`ax-ca-status${isWon(e) || /approved|accepted/i.test(e.status) ? ' is-ok' : ''}`}>{e.status || 'No status'}</span> <span className="ax-soft">{e.version}</span>
                      </td>
                      <td className="r nw">{formatMoney(e.total)}</td>
                      <td className={`r nw ${e.margin === null ? 'ax-mute' : e.margin >= MARGIN_TARGET ? 'ax-good' : 'ax-risk'}`}>{e.margin === null ? '—' : `${Math.round(e.margin)}%`}</td>
                      <td className="nw">{fl ? <span className={`ax-chip ax-chip--${fl.tone} ax-ca-flag`}>{fl.text}</span> : <span className="ax-mute">—</span>}</td>
                      <td className="nw">
                        <button
                          type="button"
                          className="ax-btn ax-btn--sm ax-btn--primary"
                          onClick={() => onOpen(e.id)}
                          aria-label={`Open cost analysis ${[e.reference, e.quoteNo].filter(Boolean).join(' ') || e.id}`}
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="ax-cards">
            {list.map((e) => (
              <CostAnalysisCard key={e.id} e={e} today={today} onOpen={() => onOpen(e.id)} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

/** One cost analysis (latest Estimate version), in the project card style; opens it in the Cost Analysis widget */
function CostAnalysisCard({ e, today, onOpen }: { e: GoToEstimate; today: string; onOpen: () => void }) {
  const fl = flagsOf(e, today)[0]
  return (
    <button type="button" className="ax-pc" onClick={onOpen} aria-label={`Open cost analysis ${[e.reference, e.quoteNo].filter(Boolean).join(' ') || e.id}`}>
      <span className="ax-pc__top">
        <span className="ax-pc__text">
          <span className="ax-pc__line1">
            <span className="ax-pc__pr">{e.reference || '—'}</span>
            <span className="ax-pc__name ax-ell">{e.dealName || e.quoteNo || 'Cost analysis'}</span>
          </span>
          <span className="ax-ell" style={{ color: 'var(--ax-body)' }}>
            {[e.account || e.customer || '—', e.division, countryLabel(countryKey(e))].filter(Boolean).join(' · ')}
          </span>
          <span className="ax-ell ax-soft">
            {stageOf(e)} · {e.status || 'No status'} {e.version} · {e.closingDate ? `closes ${formatDate(e.closingDate)}` : e.date ? formatDate(e.date) : '—'}
          </span>
        </span>
        {fl && <span className={`ax-pc__health ax-ca-dot--${fl.tone}`} title={fl.text} />}
      </span>
      <span className="ax-pc__line1">
        <b>{formatMoney(e.total)}</b>
        {e.margin !== null && <span className={e.margin >= MARGIN_TARGET ? 'ax-good' : 'ax-risk'}>{Math.round(e.margin)}%</span>}
        {e.owner && <span className="ax-ell ax-soft">{e.owner}</span>}
      </span>
    </button>
  )
}
