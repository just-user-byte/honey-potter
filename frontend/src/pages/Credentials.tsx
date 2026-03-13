import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import { EmptyState, Field, Pagination, SectionIntro, StatusBadge } from '../components/ui'
import { useI18n } from '../services/i18n'

const CREDENTIALS_PER_PAGE = 6

const copy = {
  en: {
    eyebrow: 'Honeytokens', title: 'Seed credentials that should never be touched', description: 'Generate believable decoy credentials, track usage and treat any activation as a high-signal compromise event.',
    exitSelect: 'Exit select mode', selectMode: 'Select mode', closeGenerator: 'Close generator', generateTokens: 'Generate tokens',
    serviceType: 'Service type', mode: 'Generation mode', auto: 'Auto', manual: 'Manual', count: 'Count', customList: 'Custom token list', username: 'Username', desc: 'Description', remove: 'Remove', addRow: 'Add token row', generating: 'Generating...', cancel: 'Cancel', selectionNote: 'Select multiple honeytokens to remove them in one action.', deselectAll: 'Deselect all', selectAll: 'Select all', deleteSelected: 'Delete selected', loading: 'Loading honeytokens...', emptyTitle: 'No honeytokens yet', emptyDesc: 'Generate credentials to seed decoy systems and detect any real-world usage.', generated: 'Generated', statusTriggered: 'Triggered at', statusUntouched: 'Still untouched', select: 'select', del: 'Delete',
    needToken: 'Please add at least one token with username', confirmDelete: 'Are you sure you want to delete this honeytoken?', selectOne: 'Please select at least one token to delete', confirmBulk: (n: number) => `Are you sure you want to delete ${n} honeytoken(s)?`,
    pages: 'Honeytoken pages', prev: 'Prev', next: 'Next',
  },
  ru: {
    eyebrow: 'Ханитокены', title: 'Размещайте учётные данные, которых никто не должен касаться', description: 'Генерируйте правдоподобные поддельные учётки, отслеживайте использование и считайте любое срабатывание сильным сигналом компрометации.',
    exitSelect: 'Выйти из режима выбора', selectMode: 'Режим выбора', closeGenerator: 'Закрыть генератор', generateTokens: 'Сгенерировать токены',
    serviceType: 'Тип сервиса', mode: 'Режим генерации', auto: 'Авто', manual: 'Ручной', count: 'Количество', customList: 'Список токенов', username: 'Имя пользователя', desc: 'Описание', remove: 'Удалить', addRow: 'Добавить строку', generating: 'Генерируем...', cancel: 'Отмена', selectionNote: 'Выберите несколько ханитокенов для пакетного удаления.', deselectAll: 'Снять выбор', selectAll: 'Выбрать все', deleteSelected: 'Удалить выбранные', loading: 'Загружаем ханитокены...', emptyTitle: 'Ханитокенов пока нет', emptyDesc: 'Сгенерируйте учётные данные, чтобы разложить их в приманках и отслеживать реальное использование.', generated: 'Создан', statusTriggered: 'Сработал', statusUntouched: 'Пока не использовался', select: 'выбрать', del: 'Удалить',
    needToken: 'Добавьте хотя бы один токен с именем пользователя', confirmDelete: 'Удалить этот ханитокен?', selectOne: 'Выберите хотя бы один токен для удаления', confirmBulk: (n: number) => `Удалить ${n} ханитокен(ов)?`,
    pages: 'Страницы ханитокенов', prev: 'Назад', next: 'Далее',
  },
} as const

export default function Credentials() {
  const { language } = useI18n()
  const t = copy[language]
  const [showGenerate, setShowGenerate] = useState(false)
  const [generateMode, setGenerateMode] = useState<'auto' | 'manual'>('auto')
  const [generateForm, setGenerateForm] = useState({ service_type: 'ssh', count: 1 })
  const [manualTokens, setManualTokens] = useState<Array<{ username: string; meta_data: string }>>([{ username: '', meta_data: '' }])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [selectMode, setSelectMode] = useState(false)
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const { data: credentials, isLoading } = useQuery({ queryKey: ['credentials'], queryFn: () => api.get('/credentials').then((res) => res.data) })
  const credentialList = credentials?.credentials ?? []
  const totalPages = Math.max(1, Math.ceil(credentialList.length / CREDENTIALS_PER_PAGE))
  const pagedCredentials = useMemo(() => credentialList.slice((page - 1) * CREDENTIALS_PER_PAGE, page * CREDENTIALS_PER_PAGE), [credentialList, page])

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages)
    }
  }, [page, totalPages])

  const generateMutation = useMutation({ mutationFn: (data: any) => api.post('/credentials/generate', data), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['credentials'] }); setShowGenerate(false) } })
  const deleteMutation = useMutation({ mutationFn: (id: string) => api.delete(`/credentials/${id}`), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['credentials'] }); setSelectedIds(new Set()) } })
  const bulkDeleteMutation = useMutation({ mutationFn: (ids: string[]) => api.post('/credentials/bulk-delete', ids), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['credentials'] }); setSelectedIds(new Set()); setSelectMode(false) } })

  const handleGenerate = () => {
    if (generateMode === 'manual') {
      const validTokens = manualTokens.filter((token) => token.username.trim() !== '')
      if (validTokens.length === 0) return alert(t.needToken)
      generateMutation.mutate({ service_type: generateForm.service_type, items: validTokens.map((token) => ({ username: token.username.trim(), meta_data: token.meta_data.trim() || undefined })) })
      return
    }
    generateMutation.mutate(generateForm)
  }

  const handleDelete = (id: string) => window.confirm(t.confirmDelete) && deleteMutation.mutate(id)
  const handleBulkDelete = () => { if (selectedIds.size === 0) return alert(t.selectOne); if (window.confirm(t.confirmBulk(selectedIds.size))) bulkDeleteMutation.mutate(Array.from(selectedIds)) }
  const toggleSelect = (id: string) => setSelectedIds((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  const toggleSelectAll = () => setSelectedIds(selectedIds.size === credentialList.length ? new Set() : new Set(credentialList.map((item: any) => item.id)))

  return (
    <div className="space-y-6">
      <SectionIntro eyebrow={t.eyebrow} title={t.title} description={t.description} action={<><button onClick={() => setSelectMode((prev) => !prev)} className="button-secondary">{selectMode ? t.exitSelect : t.selectMode}</button><button onClick={() => setShowGenerate((prev) => !prev)} className="button-primary">{showGenerate ? t.closeGenerator : t.generateTokens}</button></>} />
      {showGenerate && <section className="panel p-6 sm:p-8"><div className="grid gap-4 lg:grid-cols-3"><Field label={t.serviceType}><select className="input" value={generateForm.service_type} onChange={(e) => setGenerateForm({ ...generateForm, service_type: e.target.value })}><option value="ssh">SSH</option><option value="postgres">PostgreSQL</option><option value="http">HTTP</option></select></Field><Field label={t.mode}><select className="input" value={generateMode} onChange={(e) => setGenerateMode(e.target.value as 'auto' | 'manual')}><option value="auto">{t.auto}</option><option value="manual">{t.manual}</option></select></Field>{generateMode === 'auto' ? <Field label={t.count}><input className="input" type="number" min="1" max="100" value={generateForm.count} onChange={(e) => setGenerateForm({ ...generateForm, count: parseInt(e.target.value, 10) || 1 })} /></Field> : <div className="lg:col-span-2"><p className="label">{t.customList}</p><div className="space-y-3">{manualTokens.map((token, index) => <div key={index} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><input className="input" placeholder={t.username} value={token.username} onChange={(e) => { const next = [...manualTokens]; next[index] = { ...next[index], username: e.target.value }; setManualTokens(next) }} /><input className="input" placeholder={t.desc} value={token.meta_data} onChange={(e) => { const next = [...manualTokens]; next[index] = { ...next[index], meta_data: e.target.value }; setManualTokens(next) }} /><button type="button" onClick={() => setManualTokens((prev) => prev.filter((_, itemIndex) => itemIndex !== index))} disabled={manualTokens.length === 1} className="button-secondary">{t.remove}</button></div>)}</div><button type="button" onClick={() => setManualTokens((prev) => [...prev, { username: '', meta_data: '' }])} className="button-ghost mt-3">{t.addRow}</button></div>}</div><div className="mt-6 flex flex-wrap gap-3"><button onClick={handleGenerate} disabled={generateMutation.isPending} className="button-primary">{generateMutation.isPending ? t.generating : t.generateTokens}</button><button onClick={() => setShowGenerate(false)} className="button-ghost">{t.cancel}</button></div></section>}
      {selectMode && <section className="panel-muted flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="text-sm text-slate-500">{t.selectionNote}</div><div className="flex flex-wrap gap-3"><button onClick={toggleSelectAll} className="button-secondary">{selectedIds.size === credentialList.length && credentialList.length > 0 ? t.deselectAll : t.selectAll}</button><button onClick={handleBulkDelete} disabled={selectedIds.size === 0} className="button-primary">{t.deleteSelected} ({selectedIds.size})</button></div></section>}
      {isLoading ? <div className="panel p-8 text-sm text-slate-500">{t.loading}</div> : credentialList.length === 0 ? <EmptyState title={t.emptyTitle} description={t.emptyDesc} /> : <div className="space-y-6"><section className="grid gap-4 xl:grid-cols-2">{pagedCredentials.map((cred: any) => <article key={cred.id} className="panel p-6"><div className="flex flex-col gap-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="space-y-2"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{cred.service_type}</span><StatusBadge value={cred.used_at ? 'used' : 'unused'} />{selectMode && <label className="ml-2 inline-flex items-center gap-2 text-sm text-slate-500"><input type="checkbox" checked={selectedIds.has(cred.id)} onChange={() => toggleSelect(cred.id)} />{t.select}</label>}</div><h2 className="text-2xl font-semibold tracking-tight text-ink">{cred.username}</h2><p className="text-sm text-slate-500">{t.generated} {new Date(cred.generated_at).toLocaleString()}</p></div>{!selectMode && <button onClick={() => handleDelete(cred.id)} className="button-ghost text-rose-600 hover:bg-rose-50 hover:text-rose-700">{t.del}</button>}</div><div className="grid gap-3 sm:grid-cols-2"><div className="panel-muted p-4"><p className="text-xs uppercase tracking-[0.16em] text-slate-400">Password</p><p className="mt-2 break-all font-mono text-sm text-ink">{cred.password}</p></div><div className="panel-muted p-4"><p className="text-xs uppercase tracking-[0.16em] text-slate-400">Status</p><p className="mt-2 text-sm text-slate-600">{cred.used_at ? `${t.statusTriggered} ${new Date(cred.used_at).toLocaleString()}` : t.statusUntouched}</p></div></div>{cred.meta_data ? <div className="rounded-3xl border border-dashed border-line px-4 py-4 text-sm leading-6 text-slate-500">{cred.meta_data}</div> : null}</div></article>)}</section><Pagination page={page} totalPages={totalPages} onChange={setPage} label={t.pages} prevLabel={t.prev} nextLabel={t.next} /></div>}
    </div>
  )
}
