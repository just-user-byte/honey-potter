import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import { EmptyState, Pagination, SectionIntro, StatusBadge, ThreatBadge } from '../components/ui'
import { useI18n } from '../services/i18n'

const LIVE_REFETCH_MS = 5000
const EVENTS_PER_PAGE = 6
const INCIDENTS_PER_PAGE = 6
const TIMELINE_PER_PAGE = 10

function formatValue(value: unknown) {
  if (value == null) return ''
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

function DetailBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="panel-muted p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{title}</p>
      <div className="mt-3 text-sm leading-6 text-slate-600">{children}</div>
    </div>
  )
}

function JsonPreview({ value }: { value: unknown }) {
  return <pre className="overflow-x-auto rounded-2xl border border-cyan-900/60 bg-slate-950 p-4 text-xs leading-6 text-cyan-100 shadow-inner">{JSON.stringify(value, null, 2)}</pre>
}

function LogBlock({ title, value, tone = 'amber' }: { title: string; value: unknown; tone?: 'amber' | 'emerald' | 'cyan' }) {
  const tones = {
    amber: 'border-amber-900/60 text-amber-100',
    emerald: 'border-emerald-900/60 text-emerald-100',
    cyan: 'border-cyan-900/60 text-cyan-100',
  } as const

  return (
    <div className="mt-4">
      <DetailBlock title={title}>
        <pre className={`overflow-x-auto rounded-2xl border bg-slate-950 p-4 text-xs leading-6 shadow-inner ${tones[tone]}`}>
          {formatValue(value)}
        </pre>
      </DetailBlock>
    </div>
  )
}

const copy = {
  en: {
    eyebrow: 'Telemetry',
    title: 'Correlated events and live incident context',
    description: 'Read raw interactions, trace escalation paths and review incidents without letting the page grow endlessly.',
    incoming: 'Incoming activity',
    recentEvents: 'Recent events',
    shown: 'shown',
    loading: 'Loading events...',
    noEventsTitle: 'No events yet',
    noEventsDesc: 'Attack traces will appear here as soon as any honeypot receives traffic.',
    honeypot: 'Honeypot',
    source: 'Source',
    incident: 'Incident',
    standalone: 'Standalone event',
    grouped: 'Grouped response',
    incidents: 'Incidents',
    total: 'total',
    noIncidentsTitle: 'No incidents',
    noIncidentsDesc: 'As events get correlated by honeypot and source, incidents will collect them here.',
    eventsSuffix: 'events',
    detail: 'Incident detail',
    sourceSentence: 'Source',
    timelineDesc: 'Timeline below includes attached events for this case, split into manageable pages.',
    close: 'Close detail',
    sourceIp: 'Source IP',
    firstSeen: 'First seen',
    lastSeen: 'Last seen',
    timeline: 'Timeline',
    noTimelineTitle: 'No event details yet',
    noTimelineDesc: 'The incident has been selected, but the timeline request returned no attached events.',
    honeytoken: 'Honeytoken triggered',
    summary: 'Details summary',
    sql: 'SQL query',
    command: 'Command',
    raw: 'Raw request data',
    payload: 'Structured payload',
    method: 'Method',
    path: 'Path',
    username: 'Username',
    database: 'Database',
    commandObserved: 'Command observed.',
    structuredBelow: 'Structured details available below.',
    unknown: 'Unknown',
    unknownHoneypot: 'Unknown honeypot',
    eventPages: 'Event pages',
    incidentPages: 'Incident pages',
    timelinePages: 'Timeline pages',
    prev: 'Prev',
    next: 'Next',
  },
  ru: {
    eyebrow: 'Телеметрия',
    title: 'Коррелированные события и живой контекст инцидентов',
    description: 'Читайте сырые взаимодействия, отслеживайте эскалацию и просматривайте инциденты без бесконечного роста страницы вниз.',
    incoming: 'Входящая активность',
    recentEvents: 'Последние события',
    shown: 'показано',
    loading: 'Загружаем события...',
    noEventsTitle: 'Событий пока нет',
    noEventsDesc: 'Следы атак появятся здесь, как только любой ханипот получит трафик.',
    honeypot: 'Ханипот',
    source: 'Источник',
    incident: 'Инцидент',
    standalone: 'Событие без инцидента',
    grouped: 'Группированный ответ',
    incidents: 'Инциденты',
    total: 'всего',
    noIncidentsTitle: 'Инцидентов нет',
    noIncidentsDesc: 'Когда события будут скоррелированы по ханипоту и источнику, инциденты появятся здесь.',
    eventsSuffix: 'событий',
    detail: 'Детали инцидента',
    sourceSentence: 'Источник',
    timelineDesc: 'Ниже показан таймлайн событий этого кейса, разбитый на удобные страницы.',
    close: 'Закрыть детали',
    sourceIp: 'IP источника',
    firstSeen: 'Первое наблюдение',
    lastSeen: 'Последнее наблюдение',
    timeline: 'Таймлайн',
    noTimelineTitle: 'Подробностей пока нет',
    noTimelineDesc: 'Инцидент выбран, но запрос таймлайна не вернул прикреплённых событий.',
    honeytoken: 'Сработал ханитокен',
    summary: 'Сводка деталей',
    sql: 'SQL-запрос',
    command: 'Команда',
    raw: 'Сырые данные запроса',
    payload: 'Структурированная нагрузка',
    method: 'Метод',
    path: 'Путь',
    username: 'Имя пользователя',
    database: 'База данных',
    commandObserved: 'Зафиксирована команда.',
    structuredBelow: 'Ниже доступны структурированные детали.',
    unknown: 'Неизвестно',
    unknownHoneypot: 'Неизвестный ханипот',
    eventPages: 'Страницы событий',
    incidentPages: 'Страницы инцидентов',
    timelinePages: 'Страницы таймлайна',
    prev: 'Назад',
    next: 'Далее',
  },
} as const

export default function Events() {
  const { language } = useI18n()
  const t = copy[language]
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null)
  const [eventsPage, setEventsPage] = useState(1)
  const [incidentsPage, setIncidentsPage] = useState(1)
  const [timelinePage, setTimelinePage] = useState(1)
  const detailRef = useRef<HTMLElement | null>(null)

  const { data: events, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => api.get('/events?limit=100').then((res) => res.data),
    refetchInterval: LIVE_REFETCH_MS,
    refetchIntervalInBackground: true,
  })

  const { data: incidents } = useQuery({
    queryKey: ['incidents'],
    queryFn: () => api.get('/incidents').then((res) => res.data),
    refetchInterval: LIVE_REFETCH_MS,
    refetchIntervalInBackground: true,
  })

  const { data: incidentEvents } = useQuery({
    queryKey: ['incident-events', selectedIncidentId],
    queryFn: () => api.get(`/events?incident_id=${selectedIncidentId}&limit=1000`).then((res) => res.data),
    enabled: !!selectedIncidentId,
    refetchInterval: selectedIncidentId ? LIVE_REFETCH_MS : false,
    refetchIntervalInBackground: true,
  })

  const eventList = events?.events ?? []
  const incidentList = incidents?.incidents ?? []
  const selectedIncident = incidentList.find((incident: any) => incident.id === selectedIncidentId)
  const timeline = incidentEvents?.events ?? []

  const eventsTotalPages = Math.max(1, Math.ceil(eventList.length / EVENTS_PER_PAGE))
  const incidentsTotalPages = Math.max(1, Math.ceil(incidentList.length / INCIDENTS_PER_PAGE))
  const timelineTotalPages = Math.max(1, Math.ceil(timeline.length / TIMELINE_PER_PAGE))

  const pagedEvents = useMemo(() => eventList.slice((eventsPage - 1) * EVENTS_PER_PAGE, eventsPage * EVENTS_PER_PAGE), [eventList, eventsPage])
  const pagedIncidents = useMemo(() => incidentList.slice((incidentsPage - 1) * INCIDENTS_PER_PAGE, incidentsPage * INCIDENTS_PER_PAGE), [incidentList, incidentsPage])
  const pagedTimeline = useMemo(() => timeline.slice((timelinePage - 1) * TIMELINE_PER_PAGE, timelinePage * TIMELINE_PER_PAGE), [timeline, timelinePage])

  useEffect(() => {
    if (eventsPage > eventsTotalPages) {
      setEventsPage(eventsTotalPages)
    }
  }, [eventsPage, eventsTotalPages])

  useEffect(() => {
    if (incidentsPage > incidentsTotalPages) {
      setIncidentsPage(incidentsTotalPages)
    }
  }, [incidentsPage, incidentsTotalPages])

  useEffect(() => {
    if (timelinePage > timelineTotalPages) {
      setTimelinePage(timelineTotalPages)
    }
  }, [timelinePage, timelineTotalPages])

  useEffect(() => {
    if (selectedIncidentId && !selectedIncident) {
      setSelectedIncidentId(null)
      setTimelinePage(1)
    }
  }, [selectedIncidentId, selectedIncident])

  useEffect(() => {
    if (selectedIncident && detailRef.current) {
      detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [selectedIncidentId, selectedIncident])

  const toggleIncident = (incidentId: string) => {
    setSelectedIncidentId((prev) => {
      const next = prev === incidentId ? null : incidentId
      setTimelinePage(1)
      return next
    })
  }

  return (
    <div className="space-y-6">
      <SectionIntro eyebrow={t.eyebrow} title={t.title} description={t.description} />

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <article className="panel p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{t.incoming}</p>
              <h2 className="mt-2 text-2xl font-semibold text-ink">{t.recentEvents}</h2>
            </div>
            <p className="text-sm text-slate-400">{eventList.length} {t.shown}</p>
          </div>

          <div className="mt-6 space-y-3">
            {isLoading ? (
              <div className="text-sm text-slate-500">{t.loading}</div>
            ) : pagedEvents.length === 0 ? (
              <EmptyState title={t.noEventsTitle} description={t.noEventsDesc} />
            ) : (
              pagedEvents.map((event: any) => (
                <div key={event.id} className="panel-muted flex min-h-[176px] flex-col gap-4 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <ThreatBadge level={event.level} />
                      <span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        {event.event_type}
                      </span>
                    </div>
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{new Date(event.timestamp).toLocaleString()}</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{t.honeypot}</p>
                      <p className="mt-1 text-sm font-medium text-ink">
                        {event.honeypot_name || event.honeypot_type || t.unknown}
                        {event.honeypot_port ? `:${event.honeypot_port}` : ''}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{t.source}</p>
                      <p className="mt-1 font-mono text-sm text-slate-600">{event.source_ip}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{t.incident}</p>
                      <p className="mt-1 text-sm text-slate-600">{event.incident_id || t.standalone}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6">
            <Pagination page={eventsPage} totalPages={eventsTotalPages} onChange={setEventsPage} label={t.eventPages} prevLabel={t.prev} nextLabel={t.next} />
          </div>
        </article>

        <article className="panel p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{t.grouped}</p>
              <h2 className="mt-2 text-2xl font-semibold text-ink">{t.incidents}</h2>
            </div>
            <p className="text-sm text-slate-400">{incidentList.length} {t.total}</p>
          </div>

          <div className="mt-6 space-y-3">
            {pagedIncidents.length === 0 ? (
              <EmptyState title={t.noIncidentsTitle} description={t.noIncidentsDesc} />
            ) : (
              pagedIncidents.map((incident: any) => {
                const selected = selectedIncidentId === incident.id
                return (
                  <button
                    key={incident.id}
                    type="button"
                    onClick={() => toggleIncident(incident.id)}
                    className={`panel-muted flex min-h-[176px] w-full flex-col p-4 text-left transition ${selected ? 'border-ink bg-white shadow-panel' : 'hover:border-slate-400'}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <ThreatBadge level={incident.threat_level} />
                      <StatusBadge value={incident.status} />
                    </div>
                    <div className="mt-4 flex-1 space-y-1">
                      <p className="text-sm font-semibold text-ink">
                        {incident.honeypot_name || incident.honeypot_type || t.unknown}
                        {incident.honeypot_port ? `:${incident.honeypot_port}` : ''}
                      </p>
                      <p className="font-mono text-sm text-slate-500">{incident.source_ip}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs uppercase tracking-[0.14em] text-slate-400">
                      <span>{incident.event_count} {t.eventsSuffix}</span>
                      <span>{new Date(incident.last_seen).toLocaleString()}</span>
                    </div>
                  </button>
                )
              })
            )}
          </div>

          <div className="mt-6">
            <Pagination page={incidentsPage} totalPages={incidentsTotalPages} onChange={setIncidentsPage} label={t.incidentPages} prevLabel={t.prev} nextLabel={t.next} />
          </div>
        </article>
      </section>

      {selectedIncident ? (
        <section ref={detailRef} className="panel p-6 sm:p-8">
          <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="eyebrow">{t.detail}</span>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink">{selectedIncident.honeypot_name || selectedIncident.honeypot_type || t.unknownHoneypot}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">{t.sourceSentence} {selectedIncident.source_ip}. {t.timelineDesc}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ThreatBadge level={selectedIncident.threat_level} />
              <StatusBadge value={selectedIncident.status} />
              <button onClick={() => setSelectedIncidentId(null)} className="button-secondary">
                {t.close}
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-4">
            <DetailBlock title={t.honeypot}>{selectedIncident.honeypot_name || selectedIncident.honeypot_type || t.unknown}{selectedIncident.honeypot_port ? `:${selectedIncident.honeypot_port}` : ''}</DetailBlock>
            <DetailBlock title={t.sourceIp}>{selectedIncident.source_ip}</DetailBlock>
            <DetailBlock title={t.firstSeen}>{new Date(selectedIncident.first_seen).toLocaleString()}</DetailBlock>
            <DetailBlock title={t.lastSeen}>{new Date(selectedIncident.last_seen).toLocaleString()}</DetailBlock>
          </div>

          <div className="mt-8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-ink">{t.timeline}</h3>
              <p className="text-sm text-slate-400">{timeline.length} {t.eventsSuffix}</p>
            </div>

            {pagedTimeline.length === 0 ? (
              <EmptyState title={t.noTimelineTitle} description={t.noTimelineDesc} />
            ) : (
              pagedTimeline.map((event: any, index: number) => (
                <article key={event.id} className="panel-muted p-5">
                  <div className="flex flex-col gap-3 border-b border-line pb-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold text-slate-500">#{(timelinePage - 1) * TIMELINE_PER_PAGE + index + 1}</span>
                      <ThreatBadge level={event.level} />
                      <span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{event.event_type}</span>
                      {event.honeytoken_id ? <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">{t.honeytoken}</span> : null}
                    </div>
                    <p className="text-sm text-slate-400">{new Date(event.timestamp).toLocaleString()}</p>
                  </div>

                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <DetailBlock title={t.sourceIp}>{event.source_ip}</DetailBlock>
                    <DetailBlock title={t.summary}>
                      {event.details?.method ? `${t.method} ${event.details.method}. ` : ''}
                      {event.details?.path ? `${t.path} ${event.details.path}. ` : ''}
                      {event.details?.username ? `${t.username} ${event.details.username}. ` : ''}
                      {event.details?.database ? `${t.database} ${event.details.database}. ` : ''}
                      {event.details?.command ? t.commandObserved : ''}
                      {!event.details?.method && !event.details?.username && !event.details?.database && !event.details?.command ? t.structuredBelow : ''}
                    </DetailBlock>
                  </div>

                  {event.details?.query ? <LogBlock title={t.sql} value={event.details.query} tone="amber" /> : null}

                  {event.details?.command ? <LogBlock title={t.command} value={event.details.command} tone="emerald" /> : null}

                  {event.details?.request_text ? <LogBlock title={t.raw} value={event.details.request_text} tone="cyan" /> : null}

                  <div className="mt-4">
                    <DetailBlock title={t.payload}>
                      <JsonPreview value={event.details || {}} />
                    </DetailBlock>
                  </div>
                </article>
              ))
            )}
          </div>

          <div className="mt-6">
            <Pagination page={timelinePage} totalPages={timelineTotalPages} onChange={setTimelinePage} label={t.timelinePages} prevLabel={t.prev} nextLabel={t.next} />
          </div>
        </section>
      ) : null}
    </div>
  )
}
