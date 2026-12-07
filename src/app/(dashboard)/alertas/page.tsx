'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import {
    Bell,
    ShieldAlert,
    Clock,
    CheckCircle2,
    CheckCheck,
    Check,
    RefreshCw,
    ExternalLink,
    FileText,
    Flame,
    Kanban,
    Search,
    Inbox,
} from 'lucide-react'
import type { Notificacion } from '@/contracts/notificaciones'
import type { Incapacidad } from '@/contracts/incapacidades'
import type { Pago } from '@/contracts/cobros'
import {
    getNotificaciones,
    getUnreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
} from '@/services/notificacion.service'
import {
    getAlertasVencimiento,
    getCarteraVencida,
    type AlertaVencimientoData,
} from '@/services/cartera.service'
import { getIncapacidades } from '@/services/incapacidad.service'
import {
    AlertaCard,
    type AlertaOperativaItem,
    type TipoAlertaOperativa,
    type PrioridadAlerta,
} from '@/components/alertas/AlertaCard'

type VistaPrincipal = 'tablero' | 'notificaciones'
type TabFiltro = 'todas' | 'no_leidas' | 'vencimientos' | 'documentos'
type FiltroTipoAlerta = 'todos' | TipoAlertaOperativa

const TIPO_FILTROS: Array<{ id: FiltroTipoAlerta; label: string }> = [
    { id: 'todos', label: 'Todos los tipos' },
    { id: 'documentos_faltantes', label: 'Documentos Faltantes' },
    { id: 'pago_vencido', label: 'Pago Vencido' },
    { id: 'transcripcion_proxima', label: 'Transcripción Próxima' },
    { id: 'mayor_90_dias', label: '> 90 Días' },
]

const COLUMNAS_TRELLO: Array<{
    prioridad: PrioridadAlerta
    title: string
    dot: string
    headerBg: string
    countBadge: string
}> = [
    {
        prioridad: 'alta',
        title: 'Prioridad Alta',
        dot: '🔴',
        headerBg: 'bg-rose-500/10 border-rose-500/30',
        countBadge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    },
    {
        prioridad: 'media',
        title: 'Prioridad Media',
        dot: '🟡',
        headerBg: 'bg-amber-500/10 border-amber-500/30',
        countBadge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    },
    {
        prioridad: 'baja',
        title: 'Prioridad Baja',
        dot: '🟢',
        headerBg: 'bg-emerald-500/10 border-emerald-500/30',
        countBadge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    },
]

function normalizePrioridad(raw: string, diasVencidos = 0): PrioridadAlerta {
    const p = raw.toLowerCase()
    if (p.includes('alt') || p.includes('crit') || p.includes('urg') || diasVencidos > 15) {
        return 'alta'
    }
    if (p.includes('med') || diasVencidos > 0) {
        return 'media'
    }
    return 'baja'
}

export default function AlertasPage() {
    const [vista, setVista] = useState<VistaPrincipal>('tablero')
    const [notificaciones, setNotificaciones] = useState<Notificacion[]>([])
    const [alertasVencimiento, setAlertasVencimiento] = useState<AlertaVencimientoData[]>([])
    const [carteraVencida, setCarteraVencida] = useState<Pago[]>([])
    const [incapacidades, setIncapacidades] = useState<Incapacidad[]>([])
    const [unreadCount, setUnreadCount] = useState<number>(0)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<TabFiltro>('todas')
    const [tipoAlertaFiltro, setTipoAlertaFiltro] = useState<FiltroTipoAlerta>('todos')
    const [searchTerm, setSearchTerm] = useState('')
    const [referenceTime, setReferenceTime] = useState<number>(() => Date.now())
    const [actionLoading, setActionLoading] = useState(false)
    const [toastMessage, setToastMessage] = useState<string | null>(null)

    const showToast = (text: string) => {
        setToastMessage(text)
        setTimeout(() => setToastMessage(null), 3500)
    }

    const fetchData = useCallback(async () => {
        setLoading(true)
        try {
            const [listRes, count, alertasRes, vencidaRes, incRes] = await Promise.all([
                getNotificaciones({ limit: 50 }),
                getUnreadNotificationsCount(),
                getAlertasVencimiento(),
                getCarteraVencida(),
                getIncapacidades({ limit: 150 }),
            ])
            setNotificaciones(listRes.items || [])
            setUnreadCount(count)
            setAlertasVencimiento(alertasRes || [])
            setCarteraVencida(vencidaRes || [])
            setIncapacidades(incRes.items || [])
            setReferenceTime(Date.now())
        } catch (err) {
            console.error('Error fetching alertas/notificaciones:', err)
            showToast('Error al consultar notificaciones y alertas.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        let isMounted = true
        Promise.all([
            getNotificaciones({ limit: 50 }),
            getUnreadNotificationsCount(),
            getAlertasVencimiento(),
            getCarteraVencida(),
            getIncapacidades({ limit: 150 }),
        ])
            .then(([listRes, count, alertasRes, vencidaRes, incRes]) => {
                if (!isMounted) return
                setNotificaciones(listRes.items || [])
                setUnreadCount(count)
                setAlertasVencimiento(alertasRes || [])
                setCarteraVencida(vencidaRes || [])
                setIncapacidades(incRes.items || [])
            })
            .catch(() => {})
            .finally(() => {
                if (isMounted) setLoading(false)
            })

        return () => {
            isMounted = false
        }
    }, [])

    const handleMarkAsRead = async (id: number) => {
        try {
            await markNotificationAsRead(id)
            setNotificaciones((prev) =>
                prev.map((n) => (n.id_notificacion === id ? { ...n, leida: true } : n))
            )
            setUnreadCount((prev) => Math.max(0, prev - 1))
            showToast('Notificación marcada como leída.')
        } catch {
            showToast('Error al marcar notificación.')
        }
    }

    const handleMarkAllAsRead = async () => {
        try {
            setActionLoading(true)
            await markAllNotificationsAsRead()
            setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })))
            setUnreadCount(0)
            showToast('Todas las notificaciones marcadas como leídas.')
        } catch {
            showToast('Error al procesar la solicitud.')
        } finally {
            setActionLoading(false)
        }
    }

    // Construcción unificada de tarjetas Trello de alertas (8.1.2, 8.1.3, 8.1.4)
    const alertasOperativas = useMemo<AlertaOperativaItem[]>(() => {
        const items: AlertaOperativaItem[] = []
        const seen = new Set<string>()

        const pushUnique = (item: AlertaOperativaItem) => {
            const key = `${item.tipo}:${item.id_incapacidad}`
            if (seen.has(key)) return
            seen.add(key)
            items.push(item)
        }

        // 1. Alertas directas de GET /cartera/alertas-vencimiento
        alertasVencimiento.forEach((alerta, idx) => {
            const lowerTipo = (alerta.tipo_alerta || '').toLowerCase()
            let tipo: TipoAlertaOperativa = 'pago_vencido'
            if (lowerTipo.includes('transc')) tipo = 'transcripcion_proxima'
            else if (lowerTipo.includes('doc')) tipo = 'documentos_faltantes'
            else if (lowerTipo.includes('90')) tipo = 'mayor_90_dias'

            pushUnique({
                id: `venc-${alerta.id_incapacidad}-${idx}`,
                id_incapacidad: alerta.id_incapacidad,
                titulo: alerta.incapacidad?.titulo || `Incapacidad #${alerta.id_incapacidad}`,
                entidad: alerta.nombre_entidad || 'Entidad',
                tipo,
                prioridad: normalizePrioridad(alerta.prioridad, alerta.dias_vencidos),
                mensaje: alerta.mensaje || 'Alerta de vencimiento de cartera.',
                fecha_referencia: alerta.fecha_vencimiento
                    ? alerta.fecha_vencimiento.split('T')[0]
                    : undefined,
                valor_aproximado: alerta.valor_aproximado,
                href: `/incapacidades/${alerta.id_incapacidad}`,
            })
        })

        // 2. Cartera vencida (GET /cartera/vencida) -> Pago Vencido
        carteraVencida.forEach((pago, idx) => {
            const raw = pago as Pago & {
                titulo?: string
                entidad?: string
                dias_vencidos?: number
            }
            const dias = Number(raw.dias_vencidos || 0)
            pushUnique({
                id: `pago-${pago.id_pago || idx}-${pago.id_incapacidad}`,
                id_incapacidad: pago.id_incapacidad,
                titulo: raw.titulo || `Pago vencido #${pago.id_incapacidad}`,
                entidad: pago.nombre_entidad || raw.entidad || 'Entidad',
                tipo: 'pago_vencido',
                prioridad: dias > 15 ? 'alta' : 'media',
                mensaje:
                    dias > 0
                        ? `Pago con ${dias} días de vencimiento en cartera.`
                        : 'Pago pendiente vencido requiere seguimiento de cobro.',
                fecha_referencia: pago.fecha_pago ? pago.fecha_pago.split('T')[0] : undefined,
                valor_aproximado: pago.valor,
                href: `/cobros/pagos`,
            })
        })

        // 3. Reglas operativas sobre incapacidades (documentos faltantes, transcripción próxima, >90 días)
        const now = referenceTime
        incapacidades.forEach((inc) => {
            const estado = inc.estado?.nombre?.toLowerCase() || ''
            const entidad = inc.entidad?.nombre || 'Entidad no asignada'
            const titulo = inc.titulo || `Incapacidad #${inc.id_incapacidad}`

            const startMs = inc.fecha_inicio ? new Date(inc.fecha_inicio).getTime() : now
            const endMs = inc.fecha_fin ? new Date(inc.fecha_fin).getTime() : now
            const diasTranscurridos = Math.max(0, Math.floor((now - startMs) / (1000 * 60 * 60 * 24)))
            const duracionDias = Math.max(1, Math.ceil(Math.abs(endMs - startMs) / (1000 * 60 * 60 * 24)) + 1)

            // Documentos faltantes
            if (estado.includes('incompleta') || estado.includes('validac') || estado.includes('faltan')) {
                pushUnique({
                    id: `doc-${inc.id_incapacidad}`,
                    id_incapacidad: inc.id_incapacidad,
                    titulo,
                    entidad,
                    tipo: 'documentos_faltantes',
                    prioridad: diasTranscurridos > 7 ? 'alta' : diasTranscurridos > 3 ? 'media' : 'baja',
                    mensaje: `Estado "${inc.estado?.nombre}". Requiere completar o validar soportes documentales.`,
                    fecha_referencia: inc.fecha_inicio?.split('T')[0],
                    href: `/documentos`,
                })
            }

            // Transcripción próxima / pendiente
            if (
                (estado.includes('pend') && !estado.includes('pago')) ||
                estado.includes('transcri') ||
                estado.includes('recibida')
            ) {
                pushUnique({
                    id: `transc-${inc.id_incapacidad}`,
                    id_incapacidad: inc.id_incapacidad,
                    titulo,
                    entidad,
                    tipo: 'transcripcion_proxima',
                    prioridad: diasTranscurridos > 10 ? 'alta' : diasTranscurridos > 4 ? 'media' : 'baja',
                    mensaje: `Radicación/transcripción ante ${entidad} pendiente (${diasTranscurridos} días desde inicio).`,
                    fecha_referencia: inc.fecha_inicio?.split('T')[0],
                    href: `/transcripciones`,
                })
            }

            // Casos > 90 días
            if (duracionDias > 90) {
                pushUnique({
                    id: `90d-${inc.id_incapacidad}`,
                    id_incapacidad: inc.id_incapacidad,
                    titulo,
                    entidad,
                    tipo: 'mayor_90_dias',
                    prioridad: duracionDias > 150 ? 'alta' : duracionDias > 120 ? 'media' : 'baja',
                    mensaje: `Incapacidad prolongada de ${duracionDias} días. Requiere concepto de rehabilitación.`,
                    fecha_referencia: inc.fecha_fin?.split('T')[0],
                    href: `/incapacidades/${inc.id_incapacidad}`,
                })
            }
        })

        return items
    }, [alertasVencimiento, carteraVencida, incapacidades, referenceTime])

    const filteredAlertas = useMemo(() => {
        const term = searchTerm.trim().toLowerCase()
        return alertasOperativas.filter((a) => {
            if (tipoAlertaFiltro !== 'todos' && a.tipo !== tipoAlertaFiltro) return false
            if (!term) return true
            return (
                a.titulo.toLowerCase().includes(term) ||
                a.entidad.toLowerCase().includes(term) ||
                a.mensaje.toLowerCase().includes(term)
            )
        })
    }, [alertasOperativas, tipoAlertaFiltro, searchTerm])

    // Filtrado de notificaciones
    const filteredNotificaciones = useMemo(() => {
        return notificaciones.filter((n) => {
            if (activeTab === 'no_leidas') return !n.leida
            if (activeTab === 'vencimientos') {
                const lower = (n.tipo_notificacion || n.titulo || '').toLowerCase()
                return (
                    lower.includes('venc') ||
                    lower.includes('alerta') ||
                    lower.includes('transc') ||
                    lower.includes('plazo')
                )
            }
            if (activeTab === 'documentos') {
                const lower = (n.tipo_notificacion || n.titulo || '').toLowerCase()
                return lower.includes('doc') || lower.includes('incompleto')
            }
            return true
        })
    }, [notificaciones, activeTab])

    const metrics = useMemo(() => {
        const altas = alertasOperativas.filter((a) => a.prioridad === 'alta').length
        const totalAlertas = alertasOperativas.length
        const noLeidas = unreadCount
        return { totalAlertas, altas, noLeidas }
    }, [alertasOperativas, unreadCount])

    const getIconForType = (tipo: string) => {
        const lower = (tipo || '').toLowerCase()
        if (lower.includes('urgente') || lower.includes('crítico')) {
            return (
                <div className="h-9 w-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                    <ShieldAlert className="h-5 w-5" />
                </div>
            )
        }
        if (lower.includes('venc') || lower.includes('plazo') || lower.includes('transc')) {
            return (
                <div className="h-9 w-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                    <Flame className="h-5 w-5" />
                </div>
            )
        }
        return (
            <div className="h-9 w-9 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                <FileText className="h-5 w-5" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Toast Feedback */}
            {toastMessage && (
                <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[#064e3b] border border-emerald-500/40 text-emerald-200 text-xs font-semibold shadow-xl flex items-center gap-2.5 animate-in slide-in-from-bottom duration-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#334155]">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
                        <Bell className="h-6 w-6 text-red-400" />
                        <span>Centro de Alertas y Notificaciones</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-[#94a3b8] mt-1">
                        Tablero de alertas priorizadas (documentos, pagos vencidos, transcripciones y casos &gt;90 días) y bandeja de notificaciones.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={handleMarkAllAsRead}
                            disabled={actionLoading}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-sm transition disabled:opacity-50"
                        >
                            <CheckCheck className="h-3.5 w-3.5" />
                            <span>Marcar todas leídas</span>
                        </button>
                    )}
                    <button
                        onClick={fetchData}
                        disabled={loading}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#cbd5e1] bg-[#1f2937] hover:bg-[#374151] border border-[#334155] transition disabled:opacity-50"
                        title="Actualizar registros"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>Actualizar</span>
                    </button>
                </div>
            </div>

            {/* Métricas Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#111827] border border-[#334155] flex items-center justify-between">
                    <div>
                        <span className="text-xs text-[#94a3b8] font-medium block">
                            Alertas Operativas Activas
                        </span>
                        <div className="text-2xl font-bold text-white mt-1">
                            {loading ? '...' : metrics.totalAlertas}
                        </div>
                    </div>
                    <div className="h-9 w-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                        <Kanban className="h-5 w-5" />
                    </div>
                </div>

                <div className="p-4 rounded-xl bg-[#111827] border border-[#334155] flex items-center justify-between">
                    <div>
                        <span className="text-xs text-[#94a3b8] font-medium block">
                            Prioridad Alta (🔴 Críticas)
                        </span>
                        <div className="text-2xl font-bold text-rose-400 mt-1">
                            {loading ? '...' : metrics.altas}
                        </div>
                    </div>
                    <div className="h-9 w-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                        <ShieldAlert className="h-5 w-5" />
                    </div>
                </div>

                <div className="p-4 rounded-xl bg-[#111827] border border-[#334155] flex items-center justify-between">
                    <div>
                        <span className="text-xs text-[#94a3b8] font-medium block">
                            Notificaciones Sin Leer
                        </span>
                        <div className="text-2xl font-bold text-amber-400 mt-1">
                            {loading ? '...' : metrics.noLeidas}
                        </div>
                    </div>
                    <div className="h-9 w-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                        <Clock className="h-5 w-5" />
                    </div>
                </div>
            </div>

            {/* Selector de Vista Principal: Tablero Trello vs Bandeja de Notificaciones */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#334155] pb-3">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setVista('tablero')}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                            vista === 'tablero'
                                ? 'bg-blue-600/20 text-blue-300 border-blue-500/40'
                                : 'bg-[#111827] text-[#94a3b8] border-[#334155] hover:text-white'
                        }`}
                    >
                        <Kanban className="h-4 w-4" />
                        <span>Tablero de Alertas ({alertasOperativas.length})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setVista('notificaciones')}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                            vista === 'notificaciones'
                                ? 'bg-blue-600/20 text-blue-300 border-blue-500/40'
                                : 'bg-[#111827] text-[#94a3b8] border-[#334155] hover:text-white'
                        }`}
                    >
                        <Inbox className="h-4 w-4" />
                        <span>Notificaciones ({notificaciones.length})</span>
                        {unreadCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                                {unreadCount}
                            </span>
                        )}
                    </button>
                </div>

                {vista === 'tablero' && (
                    <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#94a3b8]" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Filtrar por entidad o caso..."
                            className="w-full pl-9 pr-3 py-2 bg-[#111827] border border-[#334155] rounded-xl text-xs text-white placeholder-[#64748b] focus:outline-none focus:border-blue-500"
                        />
                    </div>
                )}
            </div>

            {vista === 'tablero' ? (
                <div className="space-y-4">
                    {/* Filtros por Tipo de Alerta (8.1.2) */}
                    <div className="flex items-center gap-2 flex-wrap">
                        {TIPO_FILTROS.map((f) => (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setTipoAlertaFiltro(f.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                                    tipoAlertaFiltro === f.id
                                        ? 'bg-blue-600 text-white border-blue-500'
                                        : 'bg-[#111827] text-[#94a3b8] border-[#334155] hover:text-white'
                                }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>

                    {/* Tablero Tipo Trello por Prioridad (8.1.3) */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
                        {COLUMNAS_TRELLO.map((col) => {
                            const colItems = filteredAlertas.filter(
                                (a) => a.prioridad === col.prioridad
                            )
                            return (
                                <div
                                    key={col.prioridad}
                                    className="rounded-2xl bg-[#111827] border border-[#334155] overflow-hidden flex flex-col"
                                >
                                    <div
                                        className={`px-4 py-3 border-b flex items-center justify-between ${col.headerBg}`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm">{col.dot}</span>
                                            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                                                {col.title}
                                            </h3>
                                        </div>
                                        <span
                                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${col.countBadge}`}
                                        >
                                            {colItems.length}
                                        </span>
                                    </div>

                                    <div className="p-3 space-y-3 max-h-[600px] overflow-y-auto">
                                        {loading ? (
                                            Array.from({ length: 2 }).map((_, i) => (
                                                <div
                                                    key={i}
                                                    className="h-28 rounded-xl bg-[#1e293b] animate-pulse"
                                                />
                                            ))
                                        ) : colItems.length === 0 ? (
                                            <div className="py-8 text-center text-xs text-[#64748b]">
                                                Sin alertas en esta prioridad.
                                            </div>
                                        ) : (
                                            colItems.map((alerta) => (
                                                <AlertaCard key={alerta.id} alerta={alerta} />
                                            ))
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    {/* Pestañas de Filtro de Notificaciones */}
                    <div className="flex items-center gap-2 border-b border-[#334155] pb-px overflow-x-auto">
                        {[
                            { id: 'todas', label: 'Todas las Notificaciones' },
                            { id: 'no_leidas', label: `Sin Leer (${unreadCount})` },
                            { id: 'vencimientos', label: 'Vencimientos y Plazos' },
                            { id: 'documentos', label: 'Documentos' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as TabFiltro)}
                                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition whitespace-nowrap ${
                                    activeTab === tab.id
                                        ? 'border-red-500 text-red-400 bg-red-500/5'
                                        : 'border-transparent text-[#94a3b8] hover:text-white hover:border-[#334155]'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Listado de Notificaciones */}
                    <div className="space-y-3">
                        {loading ? (
                            Array.from({ length: 4 }).map((_, i) => (
                                <div
                                    key={i}
                                    className="p-5 rounded-2xl bg-[#111827] border border-[#334155] animate-pulse h-24"
                                />
                            ))
                        ) : filteredNotificaciones.length === 0 ? (
                            <div className="p-12 rounded-2xl bg-[#111827] border border-[#334155] text-center space-y-3">
                                <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mx-auto">
                                    <CheckCircle2 className="h-5 w-5" />
                                </div>
                                <h3 className="text-sm font-semibold text-white">
                                    No hay notificaciones en este filtro
                                </h3>
                                <p className="text-xs text-[#94a3b8]">
                                    Todas las alertas de este grupo han sido atendidas o no se han generado nuevos vencimientos.
                                </p>
                            </div>
                        ) : (
                            filteredNotificaciones.map((notif) => {
                                const targetUrl = notif.id_incapacidad
                                    ? `/incapacidades/${notif.id_incapacidad}`
                                    : '/transcripciones'

                                return (
                                    <div
                                        key={notif.id_notificacion}
                                        className={`p-5 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                                            !notif.leida
                                                ? 'bg-[#141d2e] border-blue-500/30 shadow-md shadow-blue-500/5 ring-1 ring-blue-500/20'
                                                : 'bg-[#111827] border-[#334155] hover:border-[#475569]'
                                        }`}
                                    >
                                        <div className="flex items-start gap-3.5 flex-1 min-w-0">
                                            {getIconForType(notif.tipo_notificacion)}

                                            <div className="space-y-1 min-w-0 flex-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h4
                                                        className={`text-xs sm:text-sm font-semibold ${
                                                            !notif.leida ? 'text-white' : 'text-[#cbd5e1]'
                                                        }`}
                                                    >
                                                        {notif.titulo}
                                                    </h4>
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#1e293b] text-[#94a3b8] border border-[#334155]">
                                                        {notif.tipo_notificacion || 'General'}
                                                    </span>
                                                    {!notif.leida && (
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40">
                                                            Nueva
                                                        </span>
                                                    )}
                                                </div>

                                                <p className="text-xs text-[#94a3b8] leading-relaxed">
                                                    {notif.mensaje}
                                                </p>

                                                <div className="text-[10px] text-[#64748b] font-mono pt-0.5">
                                                    {notif.created_at
                                                        ? new Date(notif.created_at).toLocaleString('es-CO', {
                                                              year: 'numeric',
                                                              month: 'short',
                                                              day: 'numeric',
                                                              hour: '2-digit',
                                                              minute: '2-digit',
                                                          })
                                                        : 'Reciente'}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                            {!notif.leida && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleMarkAsRead(notif.id_notificacion)}
                                                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#cbd5e1] bg-[#1f2937] hover:bg-[#374151] border border-[#334155] transition flex items-center gap-1.5"
                                                    title="Marcar como leída"
                                                >
                                                    <Check className="h-3.5 w-3.5 text-blue-400" />
                                                    <span>Marcar leída</span>
                                                </button>
                                            )}

                                            <Link
                                                href={targetUrl}
                                                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-sm transition flex items-center gap-1"
                                            >
                                                <span>Ir al Expediente</span>
                                                <ExternalLink className="h-3 w-3" />
                                            </Link>
                                        </div>
                                    </div>
                                )
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
