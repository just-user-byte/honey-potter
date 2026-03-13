import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import { cx, EmptyState, Field, Pagination, SectionIntro, StatusBadge } from '../components/ui'
import { useI18n } from '../services/i18n'

const HONEYPOTS_PER_PAGE = 6

const defaultCreateState = {
  name: '',
  description: '',
  type: 'http',
  port: 8080,
  address: '0.0.0.0',
}

const copy = {
  en: {
    eyebrow: 'Trap fleet',
    title: 'Deploy and operate decoy services',
    description: 'Create new listener profiles, keep them cleanly isolated and control the active attack surface from one screen.',
    exitSelect: 'Exit select mode',
    selectMode: 'Select mode',
    closeForm: 'Close form',
    createHoneypot: 'Create honeypot',
    name: 'Name',
    desc: 'Description',
    type: 'Type',
    port: 'Port',
    bind: 'Bind address',
    namePlaceholder: 'Public search mirror',
    descPlaceholder: 'Optional context',
    creating: 'Creating...',
    createProfile: 'Create profile',
    cancel: 'Cancel',
    selectionNote: 'Selection mode is active. Choose decoys for batch cleanup.',
    deselectAll: 'Deselect all',
    selectAll: 'Select all',
    deleteSelected: 'Delete selected',
    loading: 'Loading honeypots...',
    emptyTitle: 'No honeypots yet',
    emptyDesc: 'Create the first decoy service to start capturing probes and live interactions.',
    listener: 'Listener',
    container: 'Container',
    profile: 'Notification profile',
    activity: 'Activity',
    notAssigned: 'Not assigned',
    l1: 'L1', l2: 'L2', l3: 'L3', on: 'on', off: 'off',
    awaiting: 'Awaiting command',
    saveChanges: 'Save changes',
    saving: 'Saving...',
    start: 'Start', stop: 'Stop', restart: 'Restart', edit: 'Edit', del: 'Delete', select: 'select',
    unnamed: 'Unnamed honeypot',
    noDesc: 'No description provided.',
    enterName: 'Please enter a name for the honeypot',
    confirmDelete: 'Are you sure you want to delete this honeypot?',
    selectAtLeastOne: 'Please select at least one honeypot to delete.',
    confirmBulk: (n: number) => `Are you sure you want to delete ${n} selected honeypot(s)?`,
    errPrefix: 'Error',
    startErr: 'Failed to start honeypot',
    stopErr: 'Failed to stop honeypot',
    restartErr: 'Failed to restart honeypot',
    updateErr: 'Failed to update honeypot',
    pages: 'Honeypot pages',
    prev: 'Prev',
    next: 'Next',
  },
  ru: {
    eyebrow: 'Парк ловушек',
    title: 'Развёртывание и управление сервисами-приманками',
    description: 'Создавайте новые профили слушателей, держите их изолированными и управляйте активной поверхностью атаки с одного экрана.',
    exitSelect: 'Выйти из режима выбора',
    selectMode: 'Режим выбора',
    closeForm: 'Закрыть форму',
    createHoneypot: 'Создать ханипот',
    name: 'Имя',
    desc: 'Описание',
    type: 'Тип',
    port: 'Порт',
    bind: 'Адрес привязки',
    namePlaceholder: 'Публичное зеркало поиска',
    descPlaceholder: 'Необязательный контекст',
    creating: 'Создаём...',
    createProfile: 'Создать профиль',
    cancel: 'Отмена',
    selectionNote: 'Режим выбора активен. Отметьте ловушки для пакетного удаления.',
    deselectAll: 'Снять выбор',
    selectAll: 'Выбрать все',
    deleteSelected: 'Удалить выбранные',
    loading: 'Загружаем ханипоты...',
    emptyTitle: 'Ханипотов пока нет',
    emptyDesc: 'Создайте первую приманку, чтобы начать собирать пробы и реальные взаимодействия.',
    listener: 'Слушатель',
    container: 'Контейнер',
    profile: 'Профиль уведомлений',
    activity: 'Активность',
    notAssigned: 'Не назначен',
    l1: 'У1', l2: 'У2', l3: 'У3', on: 'вкл', off: 'выкл',
    awaiting: 'Ожидает команды',
    saveChanges: 'Сохранить изменения',
    saving: 'Сохраняем...',
    start: 'Запустить', stop: 'Остановить', restart: 'Перезапустить', edit: 'Изменить', del: 'Удалить', select: 'выбрать',
    unnamed: 'Ханипот без имени',
    noDesc: 'Описание не задано.',
    enterName: 'Введите имя ханипота',
    confirmDelete: 'Удалить этот ханипот?',
    selectAtLeastOne: 'Выберите хотя бы один ханипот для удаления.',
    confirmBulk: (n: number) => `Удалить ${n} выбранных ханипот(ов)?`,
    errPrefix: 'Ошибка',
    startErr: 'Не удалось запустить ханипот',
    stopErr: 'Не удалось остановить ханипот',
    restartErr: 'Не удалось перезапустить ханипот',
    updateErr: 'Не удалось обновить ханипот',
    pages: 'Страницы ханипотов',
    prev: 'Назад',
    next: 'Далее',
  },
} as const

export default function Honeypots() {
  const { language } = useI18n()
  const t = copy[language]
  const [showCreate, setShowCreate] = useState(false)
  const [newHoneypot, setNewHoneypot] = useState(defaultCreateState)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [selectMode, setSelectMode] = useState(false)
  const [loadingStates, setLoadingStates] = useState<Record<string, 'starting' | 'stopping' | 'restarting'>>({})
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<any>(null)
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const { data: honeypots, isLoading } = useQuery({
    queryKey: ['honeypots'],
    queryFn: () => api.get('/honeypots').then((res) => res.data),
  })

  const honeypotList = useMemo(() => (Array.isArray(honeypots) ? honeypots : []), [honeypots])
  const totalPages = Math.max(1, Math.ceil(honeypotList.length / HONEYPOTS_PER_PAGE))
  const pagedHoneypots = useMemo(() => honeypotList.slice((page - 1) * HONEYPOTS_PER_PAGE, page * HONEYPOTS_PER_PAGE), [honeypotList, page])
  const wrapErr = (msg: string) => `${t.errPrefix}: ${msg}`

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages)
    }
  }, [page, totalPages])

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/honeypots', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['honeypots'] })
      setShowCreate(false)
      setNewHoneypot(defaultCreateState)
    },
  })

  const deleteMutation = useMutation({ mutationFn: (id: string) => api.delete(`/honeypots/${id}`), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['honeypots'] }); setSelectedIds(new Set()) } })
  const bulkDeleteMutation = useMutation({ mutationFn: (ids: string[]) => api.post('/honeypots/bulk-delete', ids), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['honeypots'] }); setSelectedIds(new Set()); setSelectMode(false) } })

  const startMutation = useMutation({
    mutationFn: (id: string) => api.post(`/honeypots/${id}/start`),
    onMutate: async (id: string) => {
      setLoadingStates((prev) => ({ ...prev, [id]: 'starting' }))
      await queryClient.cancelQueries({ queryKey: ['honeypots'] })
      const previousHoneypots = queryClient.getQueryData(['honeypots'])
      queryClient.setQueryData(['honeypots'], (old: any) => Array.isArray(old) ? old.map((hp: any) => (hp.id === id ? { ...hp, status: 'running' } : hp)) : old)
      return { previousHoneypots }
    },
    onSuccess: (_, id) => { setLoadingStates((prev) => { const next = { ...prev }; delete next[id]; return next }); queryClient.invalidateQueries({ queryKey: ['honeypots'] }) },
    onError: (error: any, id, context: any) => { setLoadingStates((prev) => { const next = { ...prev }; delete next[id]; return next }); if (context?.previousHoneypots) queryClient.setQueryData(['honeypots'], context.previousHoneypots); alert(wrapErr(error.response?.data?.detail || error.message || t.startErr)); queryClient.invalidateQueries({ queryKey: ['honeypots'] }) },
  })
  const stopMutation = useMutation({
    mutationFn: (id: string) => api.post(`/honeypots/${id}/stop`),
    onMutate: async (id: string) => {
      setLoadingStates((prev) => ({ ...prev, [id]: 'stopping' }))
      await queryClient.cancelQueries({ queryKey: ['honeypots'] })
      const previousHoneypots = queryClient.getQueryData(['honeypots'])
      queryClient.setQueryData(['honeypots'], (old: any) => Array.isArray(old) ? old.map((hp: any) => (hp.id === id ? { ...hp, status: 'stopped' } : hp)) : old)
      return { previousHoneypots }
    },
    onSuccess: (_, id) => { setLoadingStates((prev) => { const next = { ...prev }; delete next[id]; return next }); queryClient.invalidateQueries({ queryKey: ['honeypots'] }) },
    onError: (error: any, id, context: any) => { setLoadingStates((prev) => { const next = { ...prev }; delete next[id]; return next }); if (context?.previousHoneypots) queryClient.setQueryData(['honeypots'], context.previousHoneypots); alert(wrapErr(error.response?.data?.detail || error.message || t.stopErr)); queryClient.invalidateQueries({ queryKey: ['honeypots'] }) },
  })
  const restartMutation = useMutation({
    mutationFn: (id: string) => api.post(`/honeypots/${id}/restart`),
    onMutate: async (id: string) => { setLoadingStates((prev) => ({ ...prev, [id]: 'restarting' })); await queryClient.cancelQueries({ queryKey: ['honeypots'] }); return { previousHoneypots: queryClient.getQueryData(['honeypots']) } },
    onSuccess: (_, id) => { setLoadingStates((prev) => { const next = { ...prev }; delete next[id]; return next }); queryClient.invalidateQueries({ queryKey: ['honeypots'] }) },
    onError: (error: any, id, context: any) => { setLoadingStates((prev) => { const next = { ...prev }; delete next[id]; return next }); if (context?.previousHoneypots) queryClient.setQueryData(['honeypots'], context.previousHoneypots); alert(wrapErr(error.response?.data?.detail || error.message || t.restartErr)); queryClient.invalidateQueries({ queryKey: ['honeypots'] }) },
  })
  const updateMutation = useMutation({ mutationFn: ({ id, data }: { id: string; data: any }) => api.put(`/honeypots/${id}`, data), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['honeypots'] }); setEditingId(null); setEditForm(null) }, onError: (error: any) => alert(wrapErr(error.response?.data?.detail || error.message || t.updateErr)) })

  const handleEdit = (hp: any) => {
    setEditingId(hp.id)
    setEditForm({ name: hp.name || '', description: hp.description || '', type: hp.type || 'http', port: hp.port || 8080, address: hp.address || '0.0.0.0' })
  }
  const handleSaveEdit = () => editingId && editForm && updateMutation.mutate({ id: editingId, data: editForm })
  const handleCreate = () => { if (!newHoneypot.name.trim()) return alert(t.enterName); createMutation.mutate({ ...newHoneypot, config: {}, notification_levels: { '1': false, '2': true, '3': true } }) }
  const handleDelete = (id: string) => window.confirm(t.confirmDelete) && deleteMutation.mutate(id)
  const handleBulkDelete = () => { if (selectedIds.size === 0) return alert(t.selectAtLeastOne); if (window.confirm(t.confirmBulk(selectedIds.size))) bulkDeleteMutation.mutate(Array.from(selectedIds)) }
  const toggleSelect = (id: string) => setSelectedIds((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  const toggleSelectAll = () => setSelectedIds(selectedIds.size === honeypotList.length ? new Set() : new Set(honeypotList.map((hp: any) => hp.id)))

  return (
    <div className="space-y-6">
      <SectionIntro eyebrow={t.eyebrow} title={t.title} description={t.description} action={<><button onClick={() => setSelectMode((prev) => !prev)} className="button-secondary">{selectMode ? t.exitSelect : t.selectMode}</button><button onClick={() => setShowCreate((prev) => !prev)} className="button-primary">{showCreate ? t.closeForm : t.createHoneypot}</button></>} />
      {showCreate && <section className="panel p-6 sm:p-8"><div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-5"><Field label={t.name}><input className="input" value={newHoneypot.name} onChange={(e) => setNewHoneypot({ ...newHoneypot, name: e.target.value })} placeholder={t.namePlaceholder} /></Field><Field label={t.desc}><input className="input" value={newHoneypot.description} onChange={(e) => setNewHoneypot({ ...newHoneypot, description: e.target.value })} placeholder={t.descPlaceholder} /></Field><Field label={t.type}><select className="input" value={newHoneypot.type} onChange={(e) => setNewHoneypot({ ...newHoneypot, type: e.target.value })}><option value="ssh">SSH</option><option value="postgres">PostgreSQL</option><option value="http">HTTP</option></select></Field><Field label={t.port}><input className="input" type="number" value={newHoneypot.port} onChange={(e) => setNewHoneypot({ ...newHoneypot, port: parseInt(e.target.value, 10) || 0 })} /></Field><Field label={t.bind}><input className="input" value={newHoneypot.address} onChange={(e) => setNewHoneypot({ ...newHoneypot, address: e.target.value })} /></Field></div><div className="mt-6 flex flex-wrap gap-3"><button onClick={handleCreate} disabled={createMutation.isPending} className="button-primary">{createMutation.isPending ? t.creating : t.createProfile}</button><button onClick={() => setShowCreate(false)} className="button-ghost">{t.cancel}</button></div></section>}
      {selectMode && <section className="panel-muted flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="text-sm text-slate-500">{t.selectionNote}</div><div className="flex flex-wrap gap-3"><button onClick={toggleSelectAll} className="button-secondary">{selectedIds.size === honeypotList.length && honeypotList.length > 0 ? t.deselectAll : t.selectAll}</button><button onClick={handleBulkDelete} disabled={selectedIds.size === 0} className="button-primary">{t.deleteSelected} ({selectedIds.size})</button></div></section>}
      {isLoading ? <div className="panel p-8 text-sm text-slate-500">{t.loading}</div> : honeypotList.length === 0 ? <EmptyState title={t.emptyTitle} description={t.emptyDesc} /> : <div className="space-y-6"><section className="grid gap-4 xl:grid-cols-2">{pagedHoneypots.map((hp: any) => { const isEditing = editingId === hp.id; const loadingState = loadingStates[hp.id]; const formState = isEditing ? editForm : hp; return <article key={hp.id} className={cx('panel overflow-hidden p-6 transition', selectMode && selectedIds.has(hp.id) && 'ring-2 ring-amber-300')}><div className="flex flex-col gap-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="space-y-2"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{hp.type}</span><StatusBadge value={hp.status} />{selectMode && <label className="ml-2 inline-flex items-center gap-2 text-sm text-slate-500"><input type="checkbox" checked={selectedIds.has(hp.id)} onChange={() => toggleSelect(hp.id)} />{t.select}</label>}</div>{isEditing ? <input className="input max-w-md text-lg font-semibold" value={formState.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /> : <h2 className="text-2xl font-semibold tracking-tight text-ink">{hp.name || t.unnamed}</h2>}{isEditing ? <input className="input max-w-xl" value={formState.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} placeholder={t.desc} /> : <p className="max-w-xl text-sm leading-6 text-slate-500">{hp.description || t.noDesc}</p>}</div><div className="rounded-3xl border border-line bg-mist/60 px-4 py-3 text-right"><p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">{t.listener}</p>{isEditing ? <div className="mt-2 flex flex-col gap-2 sm:flex-row"><input className="input w-28" type="number" value={formState.port} onChange={(e) => setEditForm({ ...editForm, port: parseInt(e.target.value, 10) || 0 })} /><input className="input w-40" value={formState.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} /></div> : <p className="mt-2 text-lg font-semibold text-ink">{hp.address}:{hp.port}</p>}</div></div><div className="grid gap-3 sm:grid-cols-3"><div className="panel-muted p-4"><p className="text-xs uppercase tracking-[0.16em] text-slate-400">{t.container}</p><p className="mt-2 break-all font-mono text-xs text-slate-600">{hp.docker_container_id || t.notAssigned}</p></div><div className="panel-muted p-4"><p className="text-xs uppercase tracking-[0.16em] text-slate-400">{t.profile}</p><p className="mt-2 text-sm text-slate-600">{t.l1} {hp.notification_levels?.['1'] ? t.on : t.off} / {t.l2} {hp.notification_levels?.['2'] ? t.on : t.off} / {t.l3} {hp.notification_levels?.['3'] ? t.on : t.off}</p></div><div className="panel-muted p-4"><p className="text-xs uppercase tracking-[0.16em] text-slate-400">{t.activity}</p><p className="mt-2 text-sm text-slate-600">{loadingState ? `${loadingState}...` : t.awaiting}</p></div></div><div className="flex flex-wrap gap-3">{isEditing ? <><button onClick={handleSaveEdit} disabled={updateMutation.isPending} className="button-primary">{updateMutation.isPending ? t.saving : t.saveChanges}</button><button onClick={() => { setEditingId(null); setEditForm(null) }} className="button-secondary">{t.cancel}</button></> : <><button onClick={() => startMutation.mutate(hp.id)} disabled={hp.status === 'running' || !!loadingState} className="button-primary">{t.start}</button><button onClick={() => stopMutation.mutate(hp.id)} disabled={hp.status !== 'running' || !!loadingState} className="button-secondary">{t.stop}</button><button onClick={() => restartMutation.mutate(hp.id)} disabled={!!loadingState} className="button-secondary">{t.restart}</button><button onClick={() => handleEdit(hp)} className="button-ghost">{t.edit}</button><button onClick={() => handleDelete(hp.id)} className="button-ghost text-rose-600 hover:bg-rose-50 hover:text-rose-700">{t.del}</button></>}</div></div></article> })}</section><Pagination page={page} totalPages={totalPages} onChange={setPage} label={t.pages} prevLabel={t.prev} nextLabel={t.next} /></div>}
    </div>
  )
}
