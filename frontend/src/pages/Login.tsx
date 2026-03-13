import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../services/auth'
import { useI18n } from '../services/i18n'
import { cx } from '../components/ui'

const copy = {
  en: {
    eyebrow: 'Deception platform',
    title: 'Minimal control surface for observing hostile behavior in real time.',
    description: 'Deploy decoys, seed honeytokens, correlate inbound traces and keep notification thresholds under one operator-grade console.',
    cards: [
      ['HTTP / SSH / PostgreSQL', 'Deploy protocol-specific traps'],
      ['Telemetry feed', 'Collect requests, queries and auth attempts'],
      ['Honeytoken alerts', 'Escalate when fake credentials are touched'],
    ],
    access: 'Operator access',
    signIn: 'Sign in',
    signInNote: 'Authenticate with the administrator account configured in the backend environment.',
    username: 'Username',
    password: 'Password',
    placeholderUser: 'admin',
    submit: 'Enter control room',
    loading: 'Entering workspace...',
    authFailed: 'Authentication failed',
  },
  ru: {
    eyebrow: 'Платформа deception-защиты',
    title: 'Минималистичный пульт для наблюдения за враждебной активностью в реальном времени.',
    description: 'Разворачивайте приманки, раскладывайте ханитокены, связывайте входящие следы и держите пороги уведомлений под единым операторским контролем.',
    cards: [
      ['HTTP / SSH / PostgreSQL', 'Развёртывание ловушек под разные протоколы'],
      ['Поток телеметрии', 'Сбор запросов, SQL и попыток аутентификации'],
      ['Алерты по токенам', 'Эскалация при касании фальшивых учётных данных'],
    ],
    access: 'Доступ оператора',
    signIn: 'Вход',
    signInNote: 'Авторизуйтесь учётной записью администратора, настроенной в backend-окружении.',
    username: 'Имя пользователя',
    password: 'Пароль',
    placeholderUser: 'admin',
    submit: 'Войти в пульт',
    loading: 'Входим в рабочее пространство...',
    authFailed: 'Ошибка аутентификации',
  },
} as const

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const { language, setLanguage } = useI18n()
  const navigate = useNavigate()
  const t = copy[language]

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(username, password)
      navigate('/')
    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || err.message || t.authFailed
      setError(Array.isArray(errorMessage) ? errorMessage.join(', ') : errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="shell flex min-h-screen items-center justify-center px-4 py-10">
      <div className="absolute inset-0 bg-hero-glow opacity-90" />
      <div className="relative grid w-full max-w-6xl gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="panel hidden overflow-hidden p-10 lg:block">
          <div className="flex h-full flex-col justify-between gap-12">
            <div className="space-y-6">
              <span className="eyebrow">{t.eyebrow}</span>
              <div className="space-y-4">
                <h1 className="max-w-xl text-5xl font-semibold tracking-tight text-ink">{t.title}</h1>
                <p className="max-w-lg text-base leading-7 text-slate-600">{t.description}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {t.cards.map(([title, text]) => (
                <div key={title} className="panel-muted p-4">
                  <p className="text-sm font-semibold text-ink">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel relative overflow-hidden p-6 sm:p-8 lg:p-10">
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative">
            <div className="mb-6 grid w-full grid-cols-2 rounded-2xl border border-line bg-white/85 p-1 shadow-panel">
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
            <span className="eyebrow">{t.access}</span>
            <div className="mt-6 space-y-2">
              <h2 className="text-3xl font-semibold tracking-tight text-ink">{t.signIn}</h2>
              <p className="text-sm leading-6 text-slate-500">{t.signInNote}</p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <label className="block">
                <span className="label">{t.username}</span>
                <input className="input" type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t.placeholderUser} required />
              </label>
              <label className="block">
                <span className="label">{t.password}</span>
                <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
              </label>

              {error ? <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

              <button type="submit" disabled={loading} className="button-primary w-full">
                {loading ? t.loading : t.submit}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}
