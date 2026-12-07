'use client'

import React, { useMemo } from 'react'
import Link from 'next/link'
import {
    Activity,
    Calendar,
    Repeat,
    AlertTriangle,
    ExternalLink,
    TrendingUp,
} from 'lucide-react'
import type { Incapacidad } from '@/contracts/incapacidades'
import type { User } from '@/contracts/auth'

interface ReporteSGSSTSectionProps {
    incapacidades: Incapacidad[]
    usuariosMap: Map<number, User>
    isLoading?: boolean
}

function calcDias(inc: Incapacidad): number {
    if (!inc.fecha_inicio || !inc.fecha_fin) return 0
    const start = new Date(inc.fecha_inicio).getTime()
    const end = new Date(inc.fecha_fin).getTime()
    if (Number.isNaN(start) || Number.isNaN(end)) return 0
    return Math.max(1, Math.ceil(Math.abs(end - start) / (1000 * 60 * 60 * 24)) + 1)
}

export function ReporteSGSSTSection({
    incapacidades,
    usuariosMap,
    isLoading = false,
}: ReporteSGSSTSectionProps) {
    // 9.2.1 & 9.2.2: Indicadores mensuales y días perdidos
    const sgsstData = useMemo(() => {
        let totalDiasPerdidos = 0
        const mensualMap = new Map<string, { label: string; casos: number; dias: number }>()
        const usuarioMap = new Map<
            number,
            { id_usuario: number; nombre: string; casos: number; dias: number }
        >()
        const casosMayor180: Array<{
            incapacidad: Incapacidad
            dias: number
            colaborador: string
        }> = []

        incapacidades.forEach((inc) => {
            const dias = calcDias(inc)
            totalDiasPerdidos += dias

            // Agrupación mensual por fecha_inicio
            if (inc.fecha_inicio) {
                const dateObj = new Date(inc.fecha_inicio)
                if (!Number.isNaN(dateObj.getTime())) {
                    const key = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`
                    const label = dateObj.toLocaleDateString('es-CO', {
                        year: 'numeric',
                        month: 'short',
                    })
                    const prev = mensualMap.get(key) || { label, casos: 0, dias: 0 }
                    mensualMap.set(key, {
                        label,
                        casos: prev.casos + 1,
                        dias: prev.dias + dias,
                    })
                }
            }

            // Recurrencia por colaborador (id_usuario)
            const usr = usuariosMap.get(inc.id_usuario)
            const nombreUsr = usr?.nombre || `Colaborador #${inc.id_usuario}`
            const prevUsr = usuarioMap.get(inc.id_usuario) || {
                id_usuario: inc.id_usuario,
                nombre: nombreUsr,
                casos: 0,
                dias: 0,
            }
            usuarioMap.set(inc.id_usuario, {
                id_usuario: inc.id_usuario,
                nombre: nombreUsr,
                casos: prevUsr.casos + 1,
                dias: prevUsr.dias + dias,
            })

            // 9.2.4: Incapacidades > 180 días
            if (dias > 180) {
                casosMayor180.push({
                    incapacidad: inc,
                    dias,
                    colaborador: nombreUsr,
                })
            }
        })

        const mensual = Array.from(mensualMap.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-8)
            .map(([, v]) => v)

        const maxDiasMes = Math.max(1, ...mensual.map((m) => m.dias))

        const recurrentes = Array.from(usuarioMap.values())
            .filter((u) => u.casos >= 2)
            .sort((a, b) => b.casos - a.casos || b.dias - a.dias)

        const promedioDias =
            incapacidades.length > 0
                ? Math.round((totalDiasPerdidos / incapacidades.length) * 10) / 10
                : 0

        return {
            totalDiasPerdidos,
            promedioDias,
            mensual,
            maxDiasMes,
            recurrentes,
            casosMayor180: casosMayor180.sort((a, b) => b.dias - a.dias),
        }
    }, [incapacidades, usuariosMap])

    return (
        <div className="space-y-6">
            {/* KPIs SG-SST (9.2.2, 9.2.3, 9.2.4) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-[#111827] border border-blue-500/20">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider">
                            Total Días Perdidos
                        </span>
                        <Calendar className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="text-2xl font-bold font-mono text-white mt-2">
                        {isLoading ? '...' : sgsstData.totalDiasPerdidos.toLocaleString('es-CO')}
                    </div>
                    <p className="text-[11px] text-[#94a3b8] mt-1">
                        En {incapacidades.length} incapacidades analizadas
                    </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#111827] border border-emerald-500/20">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider">
                            Duración Promedio
                        </span>
                        <TrendingUp className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div className="text-2xl font-bold font-mono text-emerald-400 mt-2">
                        {isLoading ? '...' : `${sgsstData.promedioDias} días`}
                    </div>
                    <p className="text-[11px] text-[#94a3b8] mt-1">
                        Severidad media por evento
                    </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#111827] border border-amber-500/20">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider">
                            Casos Recurrentes
                        </span>
                        <Repeat className="h-4 w-4 text-amber-400" />
                    </div>
                    <div className="text-2xl font-bold font-mono text-amber-400 mt-2">
                        {isLoading ? '...' : sgsstData.recurrentes.length}
                    </div>
                    <p className="text-[11px] text-[#94a3b8] mt-1">
                        Colaboradores con 2+ eventos
                    </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#111827] border border-rose-500/20">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider">
                            Incapacidades &gt; 180 Días
                        </span>
                        <AlertTriangle className="h-4 w-4 text-rose-400" />
                    </div>
                    <div className="text-2xl font-bold font-mono text-rose-400 mt-2">
                        {isLoading ? '...' : sgsstData.casosMayor180.length}
                    </div>
                    <p className="text-[11px] text-[#94a3b8] mt-1">
                        Trámite fondo de pensiones / ARL
                    </p>
                </div>
            </div>

            {/* 9.2.1 Ausentismo Mensual + 9.2.3 Recurrentes + 9.2.4 >180 Días */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 9.2.1 Indicadores de Ausentismo Mensual */}
                <div className="p-5 rounded-2xl bg-[#111827] border border-[#334155] space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Activity className="h-4 w-4 text-blue-400" />
                            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                                Ausentismo Mensual (Días Perdidos)
                            </h3>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="space-y-2.5">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="h-9 bg-[#1e293b] animate-pulse rounded-lg" />
                            ))}
                        </div>
                    ) : sgsstData.mensual.length === 0 ? (
                        <p className="text-xs text-[#94a3b8] py-8 text-center">
                            Sin registros mensuales suficientes.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {sgsstData.mensual.map((m) => {
                                const widthPct = Math.max(
                                    6,
                                    Math.round((m.dias / sgsstData.maxDiasMes) * 100)
                                )
                                return (
                                    <div key={m.label} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-[#cbd5e1] font-medium capitalize">
                                                {m.label}
                                            </span>
                                            <span className="text-[#94a3b8] font-mono">
                                                <strong className="text-white">{m.dias}d</strong> ({m.casos} casos)
                                            </span>
                                        </div>
                                        <div className="h-2 rounded-full bg-[#0f172a] overflow-hidden border border-[#1e293b]">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
                                                style={{ width: `${widthPct}%` }}
                                            />
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>

                {/* 9.2.3 Incapacidades Recurrentes */}
                <div className="p-5 rounded-2xl bg-[#111827] border border-[#334155] space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Repeat className="h-4 w-4 text-amber-400" />
                            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                                Incapacidades Recurrentes
                            </h3>
                        </div>
                        <span className="text-[11px] text-amber-400 font-semibold">
                            {sgsstData.recurrentes.length} colaboradores
                        </span>
                    </div>

                    {isLoading ? (
                        <div className="space-y-2.5">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="h-12 bg-[#1e293b] animate-pulse rounded-xl" />
                            ))}
                        </div>
                    ) : sgsstData.recurrentes.length === 0 ? (
                        <p className="text-xs text-[#94a3b8] py-8 text-center">
                            No se detectan incapacidades recurrentes (2+ eventos).
                        </p>
                    ) : (
                        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                            {sgsstData.recurrentes.slice(0, 8).map((item) => (
                                <div
                                    key={item.id_usuario}
                                    className="p-3 rounded-xl bg-[#0f172a] border border-[#1e293b] flex items-center justify-between gap-2"
                                >
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-white truncate">
                                            {item.nombre}
                                        </p>
                                        <p className="text-[11px] text-[#94a3b8]">
                                            Acumulado: {item.dias} días perdidos
                                        </p>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                                        {item.casos}x
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* 9.2.4 Incapacidades > 180 Días */}
                <div className="p-5 rounded-2xl bg-[#111827] border border-[#334155] space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-rose-400" />
                            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                                Casos &gt; 180 Días (Críticos)
                            </h3>
                        </div>
                        <span className="text-[11px] text-rose-400 font-semibold">
                            {sgsstData.casosMayor180.length} casos
                        </span>
                    </div>

                    {isLoading ? (
                        <div className="space-y-2.5">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="h-12 bg-[#1e293b] animate-pulse rounded-xl" />
                            ))}
                        </div>
                    ) : sgsstData.casosMayor180.length === 0 ? (
                        <p className="text-xs text-[#94a3b8] py-8 text-center">
                            No hay incapacidades que superen los 180 días.
                        </p>
                    ) : (
                        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                            {sgsstData.casosMayor180.map(({ incapacidad, dias, colaborador }) => (
                                <Link
                                    key={incapacidad.id_incapacidad}
                                    href={`/incapacidades/${incapacidad.id_incapacidad}`}
                                    className="block p-3 rounded-xl bg-[#0f172a] border border-rose-500/20 hover:border-rose-500/50 transition"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-white truncate">
                                            {incapacidad.titulo || colaborador}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 shrink-0">
                                            {dias} días
                                        </span>
                                    </div>
                                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#94a3b8]">
                                        <span className="truncate">
                                            {incapacidad.entidad?.nombre || 'Entidad'}
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-blue-400 font-medium">
                                            <span>Ver caso</span>
                                            <ExternalLink className="h-3 w-3" />
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
