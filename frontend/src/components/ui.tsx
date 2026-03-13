import { useEffect, useState, type ReactNode } from 'react'

export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

export function SectionIntro({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl space-y-3">
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
          {description ? <p className="text-sm leading-6 text-slate-600 sm:text-base">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="flex flex-wrap items-center gap-3">{action}</div> : null}
    </div>
  )
}

export function StatusBadge({ value }: { value: string | number }) {
  const normalized = String(value).toLowerCase()
  const tone =
    normalized === 'running' || normalized === 'active' || normalized === 'unused'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : normalized === 'stopped' || normalized === 'resolved'
        ? 'border-slate-200 bg-slate-100 text-slate-700'
        : normalized === 'error' || normalized === 'critical' || normalized === 'used'
          ? 'border-rose-200 bg-rose-50 text-rose-700'
          : 'border-amber-200 bg-amber-50 text-amber-700'

  return <span className={cx('inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold capitalize', tone)}>{String(value)}</span>
}

export function ThreatBadge({ level }: { level: number }) {
  const tone =
    level >= 3
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : level === 2
        ? 'border-amber-200 bg-amber-50 text-amber-700'
        : 'border-emerald-200 bg-emerald-50 text-emerald-700'

  return <span className={cx('inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold', tone)}>Level {level}</span>
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="panel flex min-h-52 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <div className="h-12 w-12 rounded-full border border-line bg-white/80" />
      <div className="space-y-1">
        <h3 className="text-lg font-semibold text-ink">{title}</h3>
        <p className="max-w-md text-sm leading-6 text-slate-500">{description}</p>
      </div>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

export function Pagination({
  page,
  totalPages,
  onChange,
  label,
  prevLabel = 'Prev',
  nextLabel = 'Next',
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
  label: string
  prevLabel?: string
  nextLabel?: string
}) {
  if (totalPages <= 1) return null

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <p className="text-xs uppercase tracking-[0.14em] text-slate-400">{label}</p>
      <div className="flex items-center gap-2">
        <button onClick={() => onChange(page - 1)} disabled={page <= 1} className="button-secondary px-4 py-2 disabled:opacity-40">
          {prevLabel}
        </button>
        <span className="rounded-full border border-line px-3 py-2 text-sm text-slate-600">
          {page} / {totalPages}
        </span>
        <button onClick={() => onChange(page + 1)} disabled={page >= totalPages} className="button-secondary px-4 py-2 disabled:opacity-40">
          {nextLabel}
        </button>
      </div>
    </div>
  )
}

export function ScrollToTopButton({ label }: { label: string }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 520)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <button
      type="button"
      onClick={scrollToTop}
      className={cx(
        'fixed bottom-6 right-6 z-40 rounded-full border border-line bg-ink px-4 py-3 text-sm font-semibold text-white shadow-panel transition-all duration-300 hover:bg-slate-800',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0',
      )}
    >
      {label}
    </button>
  )
}
