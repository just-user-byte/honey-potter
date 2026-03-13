import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import api from '../services/api'
import { Field, SectionIntro } from '../components/ui'
import { useI18n } from '../services/i18n'

const copy = {
  en: {
    loading: 'Loading settings...',
    eyebrow: 'Settings',
    title: 'Notification rules and operator routing',
    description: 'Tune what qualifies for immediate attention and where alerts are delivered once trap activity crosses the configured threshold.',
    delivery: 'Delivery',
    telegramRouting: 'Telegram routing',
    deliveryText: 'Use a dedicated bot and chat for operational alerts. These values are stored server-side for the authenticated operator.',
    enableTelegram: 'Enable Telegram notifications',
    enableTelegramText: 'Disable to keep alerts local only.',
    botToken: 'Telegram bot token',
    botTokenPlaceholder: 'Bot token from BotFather',
    chatId: 'Telegram chat id',
    chatIdPlaceholder: 'Numeric chat identifier',
    escalation: 'Escalation',
    thresholds: 'Alert thresholds',
    thresholdsText: 'Keep noisy low-level telemetry silent if needed, but preserve escalation on brute force and honeytoken activation.',
    levels: [
      ['Level 1', 'Connection noise, scans and low-confidence probes.'],
      ['Level 2', 'Brute force, suspicious interaction and active probing.'],
      ['Level 3', 'Confirmed compromise signals and honeytoken usage.'],
    ],
    notify: 'Notify',
    saving: 'Saving...',
    save: 'Save settings',
    saved: 'Settings saved.',
    saveError: 'Failed to save settings',
  },
  ru: {
    loading: 'Загружаем настройки...',
    eyebrow: 'Настройки',
    title: 'Правила уведомлений и маршрутизация оператора',
    description: 'Настройте, что требует немедленного внимания и куда отправлять оповещения после пересечения порога активности.',
    delivery: 'Доставка',
    telegramRouting: 'Маршрутизация Telegram',
    deliveryText: 'Используйте отдельного бота и чат для операционных уведомлений. Эти значения сохраняются на сервере для текущего оператора.',
    enableTelegram: 'Включить Telegram-уведомления',
    enableTelegramText: 'Отключите, если хотите оставить алерты только внутри панели.',
    botToken: 'Токен Telegram-бота',
    botTokenPlaceholder: 'Токен от BotFather',
    chatId: 'Telegram chat id',
    chatIdPlaceholder: 'Числовой идентификатор чата',
    escalation: 'Эскалация',
    thresholds: 'Пороги алертов',
    thresholdsText: 'При необходимости заглушите шум низкого уровня, но сохраните эскалацию на брутфорс и активацию ханитокенов.',
    levels: [
      ['Уровень 1', 'Шум соединений, сканы и низкоуверенные пробы.'],
      ['Уровень 2', 'Брутфорс, подозрительное взаимодействие и активное зондирование.'],
      ['Уровень 3', 'Подтверждённые сигналы компрометации и использование ханитокенов.'],
    ],
    notify: 'Уведомлять',
    saving: 'Сохраняем...',
    save: 'Сохранить настройки',
    saved: 'Настройки сохранены.',
    saveError: 'Не удалось сохранить настройки',
  },
} as const

export default function Settings() {
  const queryClient = useQueryClient()
  const hasInitialized = useRef(false)
  const { language } = useI18n()
  const t = copy[language]

  const { data: currentSettings, isLoading } = useQuery({
    queryKey: ['notification-settings'],
    queryFn: () => api.get('/notifications/settings').then((res) => res.data),
  })

  const [localSettings, setLocalSettings] = useState({
    telegram_enabled: true,
    telegram_bot_token: '',
    telegram_chat_id: '',
    level_1_enabled: false,
    level_2_enabled: true,
    level_3_enabled: true,
  })

  useEffect(() => {
    const savedChanges = sessionStorage.getItem('notification-settings-draft')
    if (savedChanges) {
      try {
        setLocalSettings(JSON.parse(savedChanges))
      } catch {
      }
    }
  }, [])

  useEffect(() => {
    if (currentSettings && !isLoading && !hasInitialized.current) {
      const savedChanges = sessionStorage.getItem('notification-settings-draft')
      if (!savedChanges) {
        setLocalSettings({
          telegram_enabled: currentSettings.telegram_enabled ?? true,
          telegram_bot_token: currentSettings.telegram_bot_token || '',
          telegram_chat_id: currentSettings.telegram_chat_id || '',
          level_1_enabled: currentSettings.level_1_enabled ?? false,
          level_2_enabled: currentSettings.level_2_enabled ?? true,
          level_3_enabled: currentSettings.level_3_enabled ?? true,
        })
      }
      hasInitialized.current = true
    }
  }, [currentSettings, isLoading])

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.put('/notifications/settings', data).then((res) => res.data),
    onSuccess: (responseData) => {
      queryClient.setQueryData(['notification-settings'], responseData)
      setLocalSettings({
        telegram_enabled: responseData.telegram_enabled ?? true,
        telegram_bot_token: responseData.telegram_bot_token || '',
        telegram_chat_id: responseData.telegram_chat_id || '',
        level_1_enabled: responseData.level_1_enabled ?? false,
        level_2_enabled: responseData.level_2_enabled ?? true,
        level_3_enabled: responseData.level_3_enabled ?? true,
      })
      sessionStorage.removeItem('notification-settings-draft')
    },
    onError: (error: any) => {
      alert(`${t.saveError}: ${error.response?.data?.detail || error.message}`)
    },
  })

  const handleChange = (field: keyof typeof localSettings, value: string | boolean) => {
    const next = { ...localSettings, [field]: value }
    setLocalSettings(next)
    sessionStorage.setItem('notification-settings-draft', JSON.stringify(next))
  }

  if (isLoading) {
    return <div className="panel p-8 text-sm text-slate-500">{t.loading}</div>
  }

  return (
    <div className="space-y-6">
      <SectionIntro eyebrow={t.eyebrow} title={t.title} description={t.description} />

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <article className="panel p-6 sm:p-8">
          <span className="eyebrow">{t.delivery}</span>
          <h2 className="mt-4 text-2xl font-semibold text-ink">{t.telegramRouting}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">{t.deliveryText}</p>

          <div className="mt-6 space-y-5">
            <label className="panel-muted flex items-center justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-semibold text-ink">{t.enableTelegram}</p>
                <p className="mt-1 text-sm text-slate-500">{t.enableTelegramText}</p>
              </div>
              <input type="checkbox" checked={localSettings.telegram_enabled} onChange={(e) => handleChange('telegram_enabled', e.target.checked)} className="h-5 w-5" />
            </label>

            <Field label={t.botToken}>
              <input className="input" type="password" value={localSettings.telegram_bot_token} onChange={(e) => handleChange('telegram_bot_token', e.target.value)} placeholder={t.botTokenPlaceholder} />
            </Field>

            <Field label={t.chatId}>
              <input className="input" value={localSettings.telegram_chat_id} onChange={(e) => handleChange('telegram_chat_id', e.target.value)} placeholder={t.chatIdPlaceholder} />
            </Field>
          </div>
        </article>

        <article className="panel p-6 sm:p-8">
          <span className="eyebrow">{t.escalation}</span>
          <h2 className="mt-4 text-2xl font-semibold text-ink">{t.thresholds}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">{t.thresholdsText}</p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {([
              ['level_1_enabled', t.levels[0][0], t.levels[0][1]],
              ['level_2_enabled', t.levels[1][0], t.levels[1][1]],
              ['level_3_enabled', t.levels[2][0], t.levels[2][1]],
            ] as const).map(([key, title, description]) => (
              <label key={key} className="panel-muted flex flex-col gap-6 p-5">
                <div>
                  <p className="text-lg font-semibold text-ink">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{t.notify}</span>
                  <input type="checkbox" checked={localSettings[key]} onChange={(e) => handleChange(key, e.target.checked)} className="h-5 w-5" />
                </div>
              </label>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button onClick={() => updateMutation.mutate(localSettings)} disabled={updateMutation.isPending} className="button-primary">
              {updateMutation.isPending ? t.saving : t.save}
            </button>
            {updateMutation.isSuccess ? <p className="text-sm text-emerald-700">{t.saved}</p> : null}
          </div>
        </article>
      </section>
    </div>
  )
}
