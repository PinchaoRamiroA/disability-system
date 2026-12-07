'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
    BarChart3,
    FileSpreadsheet,
    FileText,
    Filter,
    Play,
    RefreshCw,
    ShieldCheck,
    CheckCircle2,
    AlertCircle,
    Briefcase,
    Activity,
} from 'lucide-react'
import {
    generarReporte,
    getResumenEjecutivo,
    type TipoReporte,
    type ReporteRow,
    type ResumenEjecutivoData,
} from '@/services/reporte.service'
import {
    getIncapacidades,
    getEntidades,
    getTipos,
    getEstados,
} from '@/services/incapacidad.service'
import { getUsuarios } from '@/services/usuario.service'
import type {
    Incapacidad,
    Entidad,
    TipoIncapacidad,
    Estado,
} from '@/contracts/incapacidades'
import type { User } from '@/contracts/auth'
import { exportToExcelCsv } from '@/lib/export-excel'
import { exportToPdfPrint } from '@/lib/export-pdf'
import { ReporteSGSSTSection } from '@/components/reportes/ReporteSGSSTSection'

const TIPOS_REPORTE: Array<{
    id: TipoReporte
    label: string
    description: string
}> = [
    {
        id: 'incapacidades',
        label: 'Incapacidades',
        description: 'Listado consolidado por estado, entidad y días.',
    },
    {
        id: 'ausentismo',
        label: 'Ausentismo',
        description: 'Días perdidos e indicadores de recurrencia.',
    },
    {
        id: 'cartera',
        label: 'Cartera',
        description: 'Estado de recobro, valores cobrados y vencidos.',
    },
    {
        id: 'juridico',
        label: 'Jurídico',
        description: 'Casos en mora crítica y cobro jurídico.',
    },
    {
        id: 'sg-sst',
        label: 'SG-SST',
        description: 'Seguridad y salud en el trabajo (>180 días y mensual).',
    },
]

function formatCOP(value: number): string {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0,
    }).format(value || 0)
}

export default function ReportesPage() {
    const [activeSection, setActiveSection] = useState<'administrativos' | 'sgsst'>(
        'administrativos'
    )

    // Catálogos y datos base
    const [resumenEjecutivo, setResumenEjecutivo] = useState<ResumenEjecutivoData | null>(null)
    const [entidades, setEntidades] = useState<Entidad[]>([])
    const [tipos, setTipos] = useState<TipoIncapacidad[]>([])
    const [estados, setEstados] = useState<Estado[]>([])
    const [incapacidades, setIncapacidades] = useState<Incapacidad[]>([])
    const [usuariosMap, setUsuariosMap] = useState<Map<number, User>>(new Map())

    // Filtros del generador (9.1.2, 9.1.3)
    const [tipoReporte, setTipoReporte] = useState<TipoReporte>('incapacidades')
    const [fechaInicio, setFechaInicio] = useState('')
    const [fechaFin, setFechaFin] = useState('')
    const [idEntidad, setIdEntidad] = useState<string>('')
    const [idTipo, setIdTipo] = useState<string>('')
    const [idEstado, setIdEstado] = useState<string>('')

    // Resultados de POST /reportes (9.1.4)
    const [reporteRows, setReporteRows] = useState<ReporteRow[]>([])
    const [reporteResumen, setReporteResumen] = useState<Record<string, string | number>>({})
    const [hasGenerated, setHasGenerated] = useState(false)

    // Estados de carga y feedback
    const [loadingBase, setLoadingBase] = useState(true)
    const [generating, setGenerating] = useState(false)
    const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

    const showToast = useCallback((type: 'ok' | 'err', text: string) => {
        setToast({ type, text })
        setTimeout(() => setToast(null), 4000)
    }, [])

    const loadInitialData = useCallback(async () => {
        setLoadingBase(true)
        try {
            const [resumenRes, entRes, tiposRes, estRes, incRes, usrRes] =
                await Promise.all([
                    getResumenEjecutivo(),
                    getEntidades(),
                    getTipos(),
                    getEstados(),
                    getIncapacidades({ limit: 150 }),
                    getUsuarios({ limit: 150 }),
                ])

            setResumenEjecutivo(resumenRes)
            setEntidades(entRes || [])
            setTipos(tiposRes || [])
            setEstados(estRes || [])
            setIncapacidades(incRes?.items || [])

            const map = new Map<number, User>()
            ;(usrRes || []).forEach((u) => map.set(u.id, u))
            setUsuariosMap(map)
        } catch (err) {
            console.error('Error cargando datos iniciales de reportes:', err)
            showToast('err', 'Error al cargar catálogos y resumen ejecutivo.')
        } finally {
            setLoadingBase(false)
        }
    }, [showToast])

    useEffect(() => {
        let isMounted = true
        Promise.all([
            getResumenEjecutivo(),
            getEntidades(),
            getTipos(),
            getEstados(),
            getIncapacidades({ limit: 150 }),
            getUsuarios({ limit: 150 }),
        ])
            .then(([resumenRes, entRes, tiposRes, estRes, incRes, usrRes]) => {
                if (!isMounted) return
                setResumenEjecutivo(resumenRes)
                setEntidades(entRes || [])
                setTipos(tiposRes || [])
                setEstados(estRes || [])
                setIncapacidades(incRes?.items || [])

                const map = new Map<number, User>()
                ;(usrRes || []).forEach((u) => map.set(u.id, u))
                setUsuariosMap(map)
            })
            .catch(() => {})
            .finally(() => {
                if (isMounted) setLoadingBase(false)
            })

        return () => {
            isMounted = false
        }
    }, [])

    // 9.1.4 Integrar POST /reportes
    const handleGenerarReporte = async (e?: React.FormEvent) => {
        if (e) e.preventDefault()
        setGenerating(true)
        try {
            const res = await generarReporte({
                tipo_reporte: tipoReporte,
                fecha_inicio: fechaInicio || undefined,
                fecha_fin: fechaFin || undefined,
                id_entidad: idEntidad ? Number(idEntidad) : undefined,
                id_tipo: idTipo ? Number(idTipo) : undefined,
                id_estado: idEstado ? Number(idEstado) : undefined,
            })

            setReporteRows(res.items || [])
            setReporteResumen(res.resumen || {})
            setHasGenerated(true)
            showToast(
                'ok',
                `Reporte "${tipoReporte}" generado (${res.items?.length || 0} registros).`
            )
        } catch (err) {
            console.error('Error al generar reporte vía POST /reportes:', err)
            showToast('err', 'No se pudo generar el reporte desde el servidor.')
        } finally {
            setGenerating(false)
        }
    }

    // Columnas dinámicas según los registros devueltos por POST /reportes (o estructura estándar)
    const tableColumns = useMemo(() => {
        if (reporteRows.length > 0) {
            const keys = Object.keys(reporteRows[0]).slice(0, 7)
            return keys.map((k) => ({
                key: k,
                header: k.replace(/_/g, ' ').toUpperCase(),
            }))
        }
        return [
            { key: 'id', header: 'ID' },
            { key: 'titulo', header: 'TÍTULO / COLABORADOR' },
            { key: 'entidad', header: 'ENTIDAD' },
            { key: 'tipo', header: 'TIPO' },
            { key: 'estado', header: 'ESTADO' },
            { key: 'fecha_inicio', header: 'FECHA INICIO' },
            { key: 'dias', header: 'DÍAS' },
        ]
    }, [reporteRows])

    // 9.1.5 Exportar Excel
    const handleExportExcel = () => {
        if (reporteRows.length === 0) {
            showToast('err', 'Genera un reporte con registros antes de exportar a Excel.')
            return
        }

        const ok = exportToExcelCsv(
            reporteRows,
            tableColumns.map((col) => ({
                header: col.header,
                accessor: (row) => {
                    const val = row[col.key]
                    if (val && typeof val === 'object') return JSON.stringify(val)
                    return val as string | number | boolean | null | undefined
                },
            })),
            `reporte_${tipoReporte}_${new Date().toISOString().split('T')[0]}.csv`
        )

        if (ok) showToast('ok', 'Archivo Excel (.csv) descargado correctamente.')
    }

    // 9.1.5 Exportar PDF
    const handleExportPdf = () => {
        if (reporteRows.length === 0) {
            showToast('err', 'Genera un reporte con registros antes de exportar a PDF.')
            return
        }

        const tipoLabel =
            TIPOS_REPORTE.find((t) => t.id === tipoReporte)?.label || tipoReporte

        const ok = exportToPdfPrint<ReporteRow>({
            title: `Reporte Administrativo - ${tipoLabel}`,
            subtitle: `Filtros: ${fechaInicio || 'Inicio'} a ${fechaFin || 'Actualidad'}`,
            summary: Object.entries(reporteResumen)
                .slice(0, 4)
                .map(([label, value]) => ({
                    label: label.replace(/_/g, ' '),
                    value: String(value),
                })),
            columns: tableColumns.map((col) => ({
                header: col.header,
                accessor: (row) => {
                    const val = row[col.key]
                    if (val && typeof val === 'object') return JSON.stringify(val)
                    return val as string | number | boolean | null | undefined
                },
            })),
            items: reporteRows,
        })

        if (!ok) {
            showToast('err', 'Habilita las ventanas emergentes para imprimir/guardar en PDF.')
        }
    }

    return (
        <div className="space-y-6">
            {/* Toast */}
            {toast && (
                <div
                    className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl border text-xs font-semibold shadow-xl flex items-center gap-2.5 ${
                        toast.type === 'ok'
                            ? 'bg-[#064e3b] border-emerald-500/40 text-emerald-200'
                            : 'bg-[#450a0a] border-rose-500/40 text-rose-200'
                    }`}
                >
                    {toast.type === 'ok' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                        <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                    )}
                    <span>{toast.text}</span>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#334155]">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
                        <BarChart3 className="h-6 w-6 text-indigo-400" />
                        <span>Reportes Administrativos y SG-SST</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-[#94a3b8] mt-1">
                        Generación de reportes ejecutivos, indicadores de ausentismo laboral, recobro de cartera y exportación a PDF/Excel.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadInitialData}
                    disabled={loadingBase}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#cbd5e1] bg-[#1f2937] hover:bg-[#374151] border border-[#334155] transition self-start sm:self-center disabled:opacity-50"
                >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingBase ? 'animate-spin' : ''}`} />
                    <span>Actualizar</span>
                </button>
            </div>

            {/* 9.1.6 Resumen Ejecutivo (GET /reportes/resumen-ejecutivo) */}
            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-indigo-400" />
                    <h2 className="text-xs font-semibold text-white uppercase tracking-wider">
                        Resumen Ejecutivo
                    </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-[#111827] border border-[#334155]">
                        <span className="text-[11px] font-semibold text-[#94a3b8] uppercase">
                            Total Incapacidades
                        </span>
                        <div className="text-2xl font-bold font-mono text-white mt-1.5">
                            {loadingBase
                                ? '...'
                                : (
                                      resumenEjecutivo?.total_incapacidades ?? incapacidades.length
                                  ).toLocaleString('es-CO')}
                        </div>
                        <p className="text-[11px] text-[#94a3b8] mt-1">
                            Activas: {resumenEjecutivo?.incapacidades_activas ?? 0}
                        </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#111827] border border-[#334155]">
                        <span className="text-[11px] font-semibold text-[#94a3b8] uppercase">
                            Días Perdidos Totales
                        </span>
                        <div className="text-2xl font-bold font-mono text-amber-400 mt-1.5">
                            {loadingBase
                                ? '...'
                                : (resumenEjecutivo?.total_dias_perdidos ?? 0).toLocaleString('es-CO')}
                        </div>
                        <p className="text-[11px] text-[#94a3b8] mt-1">
                            Casos &gt; 180 días: {resumenEjecutivo?.casos_mayor_180_dias ?? 0}
                        </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#111827] border border-[#334155]">
                        <span className="text-[11px] font-semibold text-[#94a3b8] uppercase">
                            Cartera Recuperada
                        </span>
                        <div className="text-xl font-bold font-mono text-emerald-400 mt-1.5">
                            {loadingBase
                                ? '...'
                                : formatCOP(resumenEjecutivo?.valor_recuperado ?? 0)}
                        </div>
                        <p className="text-[11px] text-[#94a3b8] mt-1">
                            Tasa recuperación: {resumenEjecutivo?.tasa_recuperacion ?? 0}%
                        </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#111827] border border-[#334155]">
                        <span className="text-[11px] font-semibold text-[#94a3b8] uppercase">
                            Cartera Pendiente / Jurídico
                        </span>
                        <div className="text-xl font-bold font-mono text-rose-400 mt-1.5">
                            {loadingBase
                                ? '...'
                                : formatCOP(resumenEjecutivo?.valor_pendiente ?? 0)}
                        </div>
                        <p className="text-[11px] text-[#94a3b8] mt-1">
                            Casos jurídicos: {resumenEjecutivo?.casos_juridicos ?? 0}
                        </p>
                    </div>
                </div>
            </div>

            {/* Tabs Principales: 9.1 Reportes Administrativos vs 9.2 Reporte SG-SST */}
            <div className="flex items-center gap-2 border-b border-[#334155] pb-3">
                <button
                    type="button"
                    onClick={() => setActiveSection('administrativos')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                        activeSection === 'administrativos'
                            ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40'
                            : 'bg-[#111827] text-[#94a3b8] border-[#334155] hover:text-white'
                    }`}
                >
                    <FileText className="h-4 w-4" />
                    <span>Generador de Reportes (9.1)</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveSection('sgsst')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                        activeSection === 'sgsst'
                            ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-[#111827] text-[#94a3b8] border-[#334155] hover:text-white'
                    }`}
                >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Indicadores SG-SST (9.2)</span>
                </button>
            </div>

            {activeSection === 'administrativos' ? (
                <div className="space-y-6">
                    {/* Selector de Tipo + Filtros (9.1.2 & 9.1.3) */}
                    <form
                        onSubmit={handleGenerarReporte}
                        className="p-5 rounded-2xl bg-[#111827] border border-[#334155] space-y-5"
                    >
                        <div className="flex items-center justify-between flex-wrap gap-3">
                            <div className="flex items-center gap-2">
                                <Filter className="h-4 w-4 text-indigo-400" />
                                <h3 className="text-sm font-semibold text-white">
                                    Configuración del Reporte
                                </h3>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleExportExcel}
                                    disabled={reporteRows.length === 0}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 transition disabled:opacity-40"
                                >
                                    <FileSpreadsheet className="h-3.5 w-3.5" />
                                    <span>Exportar Excel</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleExportPdf}
                                    disabled={reporteRows.length === 0}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition disabled:opacity-40"
                                >
                                    <FileText className="h-3.5 w-3.5" />
                                    <span>Exportar PDF</span>
                                </button>
                            </div>
                        </div>

                        {/* 9.1.2 Tipos de Reporte */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                            {TIPOS_REPORTE.map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setTipoReporte(t.id)}
                                    className={`p-3 rounded-xl border text-left transition ${
                                        tipoReporte === t.id
                                            ? 'bg-indigo-600/15 border-indigo-500 text-white'
                                            : 'bg-[#0f172a] border-[#1e293b] text-[#94a3b8] hover:border-[#334155] hover:text-white'
                                    }`}
                                >
                                    <div className="text-xs font-bold">{t.label}</div>
                                    <p className="text-[11px] opacity-80 mt-1 line-clamp-2">
                                        {t.description}
                                    </p>
                                </button>
                            ))}
                        </div>

                        {/* 9.1.3 Filtros: fecha, entidad, tipo, estado */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-2">
                            <div>
                                <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                    Fecha Inicio
                                </label>
                                <input
                                    type="date"
                                    value={fechaInicio}
                                    onChange={(e) => setFechaInicio(e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                    Fecha Fin
                                </label>
                                <input
                                    type="date"
                                    value={fechaFin}
                                    onChange={(e) => setFechaFin(e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                    Entidad (EPS / ARL)
                                </label>
                                <select
                                    value={idEntidad}
                                    onChange={(e) => setIdEntidad(e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-indigo-500"
                                >
                                    <option value="">Todas las entidades</option>
                                    {entidades.map((ent) => (
                                        <option key={ent.id_entidad} value={ent.id_entidad}>
                                            {ent.nombre} ({ent.tipo})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                    Tipo de Incapacidad
                                </label>
                                <select
                                    value={idTipo}
                                    onChange={(e) => setIdTipo(e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-indigo-500"
                                >
                                    <option value="">Todos los tipos</option>
                                    {tipos.map((t) => (
                                        <option key={t.id_tipo} value={t.id_tipo}>
                                            {t.nombre}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                    Estado
                                </label>
                                <select
                                    value={idEstado}
                                    onChange={(e) => setIdEstado(e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-indigo-500"
                                >
                                    <option value="">Todos los estados</option>
                                    {estados.map((est) => (
                                        <option key={est.id_estado} value={est.id_estado}>
                                            {est.nombre}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center justify-end pt-2">
                            <button
                                type="submit"
                                disabled={generating}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/20 transition disabled:opacity-50"
                            >
                                <Play className="h-3.5 w-3.5" />
                                <span>{generating ? 'Generando...' : 'Generar Reporte'}</span>
                            </button>
                        </div>
                    </form>

                    {/* Resultados del Reporte */}
                    <div className="p-5 rounded-2xl bg-[#111827] border border-[#334155] space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Activity className="h-4 w-4 text-indigo-400" />
                                <h3 className="text-sm font-semibold text-white">
                                    Vista Previa de Resultados
                                </h3>
                            </div>
                            <span className="text-xs text-[#94a3b8]">
                                {reporteRows.length} registros
                            </span>
                        </div>

                        {Object.keys(reporteResumen).length > 0 && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {Object.entries(reporteResumen)
                                    .slice(0, 4)
                                    .map(([key, val]) => (
                                        <div
                                            key={key}
                                            className="p-3 rounded-xl bg-[#0f172a] border border-[#1e293b]"
                                        >
                                            <div className="text-[10px] uppercase text-[#94a3b8] font-semibold">
                                                {key.replace(/_/g, ' ')}
                                            </div>
                                            <div className="text-sm font-bold font-mono text-white mt-1">
                                                {String(val)}
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        )}

                        {!hasGenerated ? (
                            <div className="py-10 text-center text-xs text-[#94a3b8]">
                                Selecciona el tipo de reporte y los filtros deseados, luego haz clic en{' '}
                                <strong className="text-white">Generar Reporte</strong>.
                            </div>
                        ) : reporteRows.length === 0 ? (
                            <div className="py-10 text-center text-xs text-[#94a3b8]">
                                No se encontraron registros para los filtros seleccionados.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-[#334155] text-[11px] font-semibold text-[#94a3b8] uppercase">
                                            {tableColumns.map((col) => (
                                                <th key={col.key} className="py-3 px-3">
                                                    {col.header}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#1e293b] text-xs text-[#cbd5e1]">
                                        {reporteRows.slice(0, 50).map((row, idx) => (
                                            <tr
                                                key={String(row.id ?? idx)}
                                                className="hover:bg-[#0f172a]/70 transition"
                                            >
                                                {tableColumns.map((col) => {
                                                    const val = row[col.key]
                                                    const display =
                                                        val === null || val === undefined
                                                            ? '—'
                                                            : typeof val === 'object'
                                                              ? JSON.stringify(val)
                                                              : String(val)
                                                    return (
                                                        <td key={col.key} className="py-2.5 px-3">
                                                            {display}
                                                        </td>
                                                    )
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {tipoReporte === 'sg-sst' && (
                        <ReporteSGSSTSection
                            incapacidades={incapacidades}
                            usuariosMap={usuariosMap}
                            isLoading={loadingBase}
                        />
                    )}
                </div>
            ) : (
                <ReporteSGSSTSection
                    incapacidades={incapacidades}
                    usuariosMap={usuariosMap}
                    isLoading={loadingBase}
                />
            )}
        </div>
    )
}
