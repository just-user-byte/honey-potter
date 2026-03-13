import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import { EmptyState, SectionIntro, StatusBadge, ThreatBadge } from '../components/ui'
import { useI18n } from '../services/i18n'

const LIVE_REFETCH_MS = 5000

const copy = {
  en: {
    eyebrow: 'Overview',
    title: 'Threat telemetry at a glance',
    description: 'A calm operator-facing surface for trap health, incoming signals and the incidents that matter right now.',
    stats: [
      ['Deployed honeypots', 'Registered decoy services ready for activation.'],
      ['Running traps', 'Containers currently listening for hostile traffic.'],
      ['Captured events', 'Stored interactions from probes, brute force and live use.'],
      ['Active incidents', 'Open case streams grouped by source IP and service.'],
    ],
    recentSignals: 'Recent signals',
    latestEvents: 'Latest events',
    noEventsTitle: 'No events yet',
    noEventsDesc: 'Once a decoy receives traffic, the latest interactions will appear here.',
    unknownHoneypot: 'Unknown honeypot',
    sourceIp: 'Source IP',
    responseQueue: 'Response queue',
    incidentStream: 'Incident stream',
    noIncidentsTitle: 'No incidents',
    noIncidentsDesc: 'Grouped case data will appear after event correlation creates incidents.',
    unknown: 'Unknown honeypot',
    eventsSuffix: 'events',
  },
  ru: {
    eyebrow: 'Обзор',
    title: 'Телеметрия угроз с первого взгляда',
    description: 'Спокойная операторская панель для состояния ловушек, входящих сигналов и инцидентов, требующих внимания прямо сейчас.',
    stats: [
      ['Развёрнутые ханипоты', 'Зарегистрированные сервисы-приманки, готовые к запуску.'],
      ['Активные ловушки', 'Контейнеры, которые сейчас слушают враждебный трафик.'],
      ['Собранные события', 'Сохранённые взаимодействия: сканы, брутфорс и реальное использование.'],
      ['Активные инциденты', 'Открытые кейсы, сгруппированные по IP-источнику и сервису.'],
    ],
    recentSignals: 'Последние сигналы',
    latestEvents: 'Свежие события',
    noEventsTitle: 'Событий пока нет',
    noEventsDesc: 'Как только приманка получит трафик, последние взаимодействия появятся здесь.',
    unknownHoneypot: 'Неизвестный ханипот',
    sourceIp: 'IP источника',
    responseQueue: 'Очередь реагирования',
    incidentStream: 'Поток инцидентов',
    noIncidentsTitle: 'Инцидентов нет',
    noIncidentsDesc: 'Сгруппированные кейсы появятся после корреляции событий в инциденты.',
    unknown: 'Неизвестный ханипот',
    eventsSuffix: 'событий',
  },
} as const

export default function Dashboard() {
  const { language } = useI18n()
  const t = copy[language]

  const { data: honeypots } = useQuery({
    queryKey: ['honeypots'],
    queryFn: () => api.get('/honeypots').then((res) => res.data),
  })

  const { data: events } = useQuery({
    queryKey: ['events'],
    queryFn: () => api.get('/events?limit=8').then((res) => res.data),
    refetchInterval: LIVE_REFETCH_MS,
    refetchIntervalInBackground: true,
  })

  const { data: incidents } = useQuery({
    queryKey: ['incidents'],
    queryFn: () => api.get('/incidents?limit=6').then((res) => res.data),
    refetchInterval: LIVE_REFETCH_MS,
    refetchIntervalInBackground: true,
  })

  const honeypotList = Array.isArray(honeypots) ? honeypots : []
  const recentEvents = events?.events ?? []
  const activeIncidents = incidents?.incidents ?? []

  const stats = [
    { label: t.stats[0][0], value: honeypotList.length, note: t.stats[0][1] },
    { label: t.stats[1][0], value: honeypotList.filter((item: any) => item.status === 'running').length, note: t.stats[1][1] },
    { label: t.stats[2][0], value: events?.total || 0, note: t.stats[2][1] },
    { label: t.stats[3][0], value: activeIncidents.filter((item: any) => item.status !== 'resolved').length, note: t.stats[3][1] },
  ]

  return (
    <div className="space-y-6">
      <SectionIntro eyebrow={t.eyebrow} title={t.title} description={t.description} />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article key={stat.label} className="stat-card">
            <p className="text-sm text-slate-500">{stat.label}</p>
            <p className="mt-6 text-4xl font-semibold tracking-tight text-ink">{stat.value}</p>
            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">{stat.note}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <article className="panel overflow-hidden p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{t.recentSignals}</p>
              <h2 className="mt-2 text-2xl font-semibold text-ink">{t.latestEvents}</h2>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            {recentEvents.length === 0 ? (
              <EmptyState title={t.noEventsTitle} description={t.noEventsDesc} />
            ) : (
              recentEvents.map((event: any) => (
                <div key={event.id} className="panel-muted flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ThreatBadge level={event.level} />
                      <span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{event.event_type}</span>
                    </div>
                    <p className="text-sm font-medium text-ink">
                      {event.honeypot_name || event.honeypot_type || t.unknownHoneypot}
                      {event.honeypot_port ? `:${event.honeypot_port}` : ''}
                    </p>
                    <p className="text-sm text-slate-500">{t.sourceIp}: {event.source_ip}</p>
                  </div>
                  <p className="text-sm text-slate-400">{new Date(event.timestamp).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="panel p-6 sm:p-8">
          <div className="border-b border-line pb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{t.responseQueue}</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">{t.incidentStream}</h2>
          </div>
          <div className="mt-6 space-y-4">
            {activeIncidents.length === 0 ? (
              <EmptyState title={t.noIncidentsTitle} description={t.noIncidentsDesc} />
            ) : (
              activeIncidents.slice(0, 5).map((incident: any) => (
                <div key={incident.id} className="panel-muted space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <ThreatBadge level={incident.threat_level} />
                    <StatusBadge value={incident.status} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {incident.honeypot_name || incident.honeypot_type || t.unknown}
                      {incident.honeypot_port ? `:${incident.honeypot_port}` : ''}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">{incident.source_ip}</p>
                  </div>
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-slate-400">
                    <span>{incident.event_count} {t.eventsSuffix}</span>
                    <span>{new Date(incident.last_seen).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </article>
      </section>
    </div>
  )
}
