import { Outlet, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../services/auth'
import { useI18n } from '../services/i18n'
import { cx } from './ui'

const copy = {
  en: {
    nav: ['Overview', 'Honeypots', 'Honeytokens', 'Events', 'Settings'],
    telemetry: 'Threat telemetry',
    heading: 'Decoy infrastructure control room',
    operator: 'Operator',
    operatorNote: 'Authenticated access to trap orchestration and incident streams.',
    docs: 'API Docs',
    logout: 'Logout',
  },
  ru: {
    nav: ['Обзор', 'Ханипоты', 'Ханитокены', 'События', 'Настройки'],
    telemetry: 'Телеметрия угроз',
    heading: 'Пульт управления инфраструктурой приманок',
    operator: 'Оператор',
    operatorNote: 'Аутентифицированный доступ к оркестрации ловушек и потокам инцидентов.',
    docs: 'Документация API',
    logout: 'Выйти',
  },
} as const

export default function Layout() {
  const { user, logout } = useAuth()
  const { language, setLanguage } = useI18n()
  const location = useLocation()
  const t = copy[language]

  const navItems = [
    { path: '/', label: t.nav[0], index: '01' },
    { path: '/honeypots', label: t.nav[1], index: '02' },
    { path: '/credentials', label: t.nav[2], index: '03' },
    { path: '/events', label: t.nav[3], index: '04' },
    { path: '/settings', label: t.nav[4], index: '05' },
  ]

  const docsHref = (() => {
    if (typeof window === 'undefined') return 'http://localhost:8000/docs'
    const protocol = window.location.protocol
    const hostname = window.location.hostname
    const port = window.location.port === '3000' ? '8000' : window.location.port
    return `${protocol}//${hostname}${port ? `:${port}` : ''}/docs`
  })()

  return (
    <div className="shell">
      <div className="absolute inset-x-0 top-0 h-80 bg-hero-glow opacity-90" />
      <div className="relative mx-auto flex min-h-screen max-w-[1600px] flex-col gap-6 px-4 py-4 lg:flex-row lg:px-6 lg:py-6">
        <aside className="panel flex w-full flex-col gap-5 p-4 sm:p-5 lg:sticky lg:top-6 lg:w-[312px] lg:self-start">
          <div className="flex flex-col gap-4 border-b border-line pb-5">
            <div className="space-y-3">
              <span className="eyebrow">Honey Potter</span>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">{t.telemetry}</p>
                <h1 className="mt-2 text-[2rem] font-semibold tracking-tight text-ink leading-[1.05]">{t.heading}</h1>
              </div>
            </div>
            <div className="grid w-full grid-cols-2 rounded-2xl border border-line bg-white/80 p-1">
              {(['en', 'ru'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={cx(
                    'rounded-xl px-3 py-2 text-center text-xs font-semibold uppercase tracking-[0.18em] transition',
                    language === lang ? 'bg-ink text-white' : 'text-slate-500 hover:text-ink',
                  )}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const active = location.pathname === item.path
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cx(
                    'group flex min-h-[76px] items-center justify-between rounded-[22px] border px-4 py-3 transition',
                    active
                      ? 'border-ink bg-ink text-white'
                      : 'border-transparent bg-white/50 text-slate-600 hover:border-line hover:bg-white/80 hover:text-ink',
                  )}
                >
                  <div>
                    <p className={cx('text-[11px] font-semibold uppercase tracking-[0.24em]', active ? 'text-white/60' : 'text-slate-400')}>
                      {item.index}
                    </p>
                    <p className="mt-1 text-sm font-semibold">{item.label}</p>
                  </div>
                  <span className={cx('text-lg transition group-hover:translate-x-1', active ? 'text-accentSoft' : 'text-slate-300')}>
                    /
                  </span>
                </Link>
              )
            })}
          </nav>

          <div className="mt-auto space-y-3 border-t border-line/80 pt-4">
            <div className="rounded-[26px] border border-line/80 bg-gradient-to-br from-white/85 to-mist/70 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">{t.operator}</p>
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(74,222,128,0.14)]" />
              </div>
              <p className="mt-3 break-all text-xl font-semibold tracking-tight text-ink">{user?.username}</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">{t.operatorNote}</p>
            </div>
            <div className="rounded-[26px] border border-line/70 bg-white/55 p-2">
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={docsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[52px] items-center justify-center rounded-[20px] border border-line/80 bg-white/90 px-4 text-center text-sm font-semibold leading-5 text-slate-700 transition hover:border-slate-400 hover:bg-white"
                >
                  {t.docs}
                </a>
                <button
                  onClick={logout}
                  className="inline-flex min-h-[52px] items-center justify-center rounded-[20px] bg-gradient-to-r from-slate-950 to-slate-800 px-4 text-sm font-semibold text-white transition hover:from-slate-900 hover:to-slate-700"
                >
                  {t.logout}
                </button>
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-1 pb-6 pt-2 lg:px-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
