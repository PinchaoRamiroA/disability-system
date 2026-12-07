'use client'

import React from 'react'
import Link from 'next/link'
import {
    Wallet,
    Building2,
    AlertTriangle,
    ClockAlert,
    ChevronRight,
    CheckCircle2,
    TrendingUp,
} from 'lucide-react'
import type {
    EstadisticasCarteraData,
    ResumenEntidadData,
    AlertaVencimientoData,
} from '@/services/cartera.service'
import type { Pago } from '@/contracts/cobros'

interface DashboardCarteraSectionProps {
    estadisticas: EstadisticasCarteraData | null
    resumenEntidades: ResumenEntidadData[]
    carteraVencida: Pago[]
    alertasVencimiento: AlertaVencimientoData[]
    isLoading?: boolean
}

function formatCOP(value: string | number | null | undefined): string {
    const num = Number(value || 0)
    if (Number.isNaN(num)) return '$0'
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0,
    }).format(num)
}

export function DashboardCarteraSection({
    estadisticas,
    resumenEntidades,
    carteraVencida,
    alertasVencimiento,
    isLoading = false,
}: DashboardCarteraSectionProps) {
    const statCards = [
        {
            label: 'Total Cartera',
            value: formatCOP(estadisticas?.total_valor_cartera),
            sub: `${estadisticas?.incapacidades_activas ?? 0} incapacidades activas`,
            color: 'text-blue-400',
            border: 'border-blue-500/20',
            bg: 'bg-blue-500/10',
        },
        {
            label: 'Valor Cobrado',
            value: formatCOP(estadisticas?.total_valor_cobrado),
            sub: `Promedio ${estadisticas?.promedio_dias_pago ?? 0} días de pago`,
            color: 'text-emerald-400',
            border: 'border-emerald-500/20',
            bg: 'bg-emerald-500/10',
        },
        {
            label: 'Valor Pendiente',
            value: formatCOP(estadisticas?.total_valor_pendiente),
            sub: `${estadisticas?.pagos_pendientes ?? 0} pagos pendientes`,
            color: 'text-amber-400',
            border: 'border-amber-500/20',
            bg: 'bg-amber-500/10',
        },
        {
            label: 'Cartera Vencida',
            value: formatCOP(estadisticas?.total_valor_vencido),
            sub: `${estadisticas?.pagos_vencidos ?? carteraVencida.length} pagos vencidos`,
            color: 'text-rose-400',
            border: 'border-rose-500/20',
            bg: 'bg-rose-500/10',
        },
    ]

    return (
        <div className="space-y-4">
            {/* Section Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-sm font-semibold text-white">
                        Estadísticas de Cartera y Recaudo
                    </h3>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                    <Link
                        href="/cobros/pagos"
                        className="text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1"
                    >
                        <span>Ver pagos</span>
                        <ChevronRight className="h-3 w-3" />
                    </Link>
                    <Link
                        href="/alertas"
                        className="text-amber-400 hover:text-amber-300 font-medium inline-flex items-center gap-1"
                    >
                        <span>Centro de alertas</span>
                        <ChevronRight className="h-3 w-3" />
                    </Link>
                </div>
            </div>

            {/* 7.2.1 Estadísticas de Cartera Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {statCards.map((card) => (
                    <div
                        key={card.label}
                        className={`p-4 rounded-2xl bg-[#111827] border ${card.border} shadow-lg shadow-black/20 flex flex-col justify-between`}
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider">
                                {card.label}
                            </span>
                            <div className={`p-1.5 rounded-lg ${card.bg} ${card.color}`}>
                                <TrendingUp className="h-3.5 w-3.5" />
                            </div>
                        </div>
                        {isLoading ? (
                            <div className="h-7 w-28 bg-[#1e293b] animate-pulse rounded mt-2" />
                        ) : (
                            <div className={`text-lg sm:text-xl font-bold font-mono mt-1.5 ${card.color}`}>
                                {card.value}
                            </div>
                        )}
                        <p className="text-[11px] text-[#94a3b8] mt-2 pt-2 border-t border-[#334155]/60">
                            {card.sub}
                        </p>
                    </div>
                ))}
            </div>

            {/* 7.2.2 Resumen por Entidad + 7.2.3 Cartera Vencida + 7.2.4 Alertas Vencimiento */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Resumen por Entidad (7.2.2) */}
                <div className="lg:col-span-1 p-5 rounded-2xl bg-[#111827] border border-[#334155] shadow-lg shadow-black/20 flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-blue-400" />
                            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                                Resumen por Entidad
                            </h4>
                        </div>
                        <span className="text-[11px] text-[#94a3b8]">
                            {resumenEntidades.length} entidades
                        </span>
                    </div>

                    {isLoading ? (
                        <div className="space-y-2.5">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="h-12 rounded-xl bg-[#1e293b] animate-pulse" />
                            ))}
                        </div>
                    ) : resumenEntidades.length === 0 ? (
                        <div className="py-8 text-center text-xs text-[#94a3b8]">
                            Sin datos de cartera por entidad registrados.
                        </div>
                    ) : (
                        <div className="space-y-2.5 overflow-y-auto max-h-72 pr-1">
                            {resumenEntidades.slice(0, 6).map((ent) => (
                                <div
                                    key={`${ent.id_entidad}-${ent.nombre}`}
                                    className="p-3 rounded-xl bg-[#0f172a] border border-[#1e293b] hover:border-[#334155] transition"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-white truncate">
                                            {ent.nombre}
                                        </span>
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30 shrink-0">
                                            {ent.tipo}
                                        </span>
                                    </div>
                                    <div className="mt-2 flex items-center justify-between text-[11px]">
                                        <span className="text-[#94a3b8]">
                                            Pendiente:{' '}
                                            <strong className="text-amber-400 font-mono">
                                                {formatCOP(ent.valor_pendiente)}
                                            </strong>
                                        </span>
                                        <span className="text-[#94a3b8]">
                                            Vencidos:{' '}
                                            <strong className="text-rose-400 font-mono">
                                                {ent.pagos_vencidos}
                                            </strong>
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Cartera Vencida (7.2.3) */}
                <div className="lg:col-span-1 p-5 rounded-2xl bg-[#111827] border border-[#334155] shadow-lg shadow-black/20 flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <ClockAlert className="h-4 w-4 text-rose-400" />
                            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                                Cartera Vencida
                            </h4>
                        </div>
                        <Link
                            href="/cobros/juridico"
                            className="text-[11px] text-rose-400 hover:text-rose-300 font-medium"
                        >
                            Ver todo ({carteraVencida.length})
                        </Link>
                    </div>

                    {isLoading ? (
                        <div className="space-y-2.5">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="h-12 rounded-xl bg-[#1e293b] animate-pulse" />
                            ))}
                        </div>
                    ) : carteraVencida.length === 0 ? (
                        <div className="py-8 text-center space-y-2">
                            <CheckCircle2 className="h-6 w-6 text-emerald-400 mx-auto" />
                            <p className="text-xs text-[#94a3b8]">
                                No hay pagos vencidos en cartera.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2.5 overflow-y-auto max-h-72 pr-1">
                            {carteraVencida.slice(0, 6).map((pago, idx) => {
                                const rawPago = pago as Pago & {
                                    titulo?: string
                                    entidad?: string
                                    dias_vencidos?: number
                                }
                                return (
                                    <Link
                                        key={pago.id_pago || `${pago.id_incapacidad}-${idx}`}
                                        href={`/incapacidades/${pago.id_incapacidad}`}
                                        className="block p-3 rounded-xl bg-[#0f172a] border border-[#1e293b] hover:border-rose-500/40 transition"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold text-white truncate">
                                                {rawPago.titulo || `Incapacidad #${pago.id_incapacidad}`}
                                            </span>
                                            <span className="text-xs font-mono font-bold text-rose-400 shrink-0">
                                                {formatCOP(pago.valor)}
                                            </span>
                                        </div>
                                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#94a3b8]">
                                            <span className="truncate">
                                                {pago.nombre_entidad || rawPago.entidad || 'Entidad'}
                                            </span>
                                            <span className="text-rose-300 font-medium shrink-0">
                                                {rawPago.dias_vencidos
                                                    ? `${rawPago.dias_vencidos}d vencido`
                                                    : pago.estado_pago || 'Vencido'}
                                            </span>
                                        </div>
                                    </Link>
                                )
                            })}
                        </div>
                    )}
                </div>

                {/* Alertas de Vencimiento (7.2.4) */}
                <div className="lg:col-span-1 p-5 rounded-2xl bg-[#111827] border border-[#334155] shadow-lg shadow-black/20 flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-amber-400" />
                            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                                Alertas de Vencimiento
                            </h4>
                        </div>
                        <Link
                            href="/alertas"
                            className="text-[11px] text-amber-400 hover:text-amber-300 font-medium"
                        >
                            Tablero ({alertasVencimiento.length})
                        </Link>
                    </div>

                    {isLoading ? (
                        <div className="space-y-2.5">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="h-12 rounded-xl bg-[#1e293b] animate-pulse" />
                            ))}
                        </div>
                    ) : alertasVencimiento.length === 0 ? (
                        <div className="py-8 text-center space-y-2">
                            <CheckCircle2 className="h-6 w-6 text-emerald-400 mx-auto" />
                            <p className="text-xs text-[#94a3b8]">
                                Sin alertas de vencimiento próximas.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2.5 overflow-y-auto max-h-72 pr-1">
                            {alertasVencimiento.slice(0, 6).map((alerta, idx) => (
                                <Link
                                    key={`${alerta.id_incapacidad}-${idx}`}
                                    href={`/incapacidades/${alerta.id_incapacidad}`}
                                    className="block p-3 rounded-xl bg-[#0f172a] border border-[#1e293b] hover:border-amber-500/40 transition"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-white truncate">
                                            {alerta.incapacidad?.titulo || `Incapacidad #${alerta.id_incapacidad}`}
                                        </span>
                                        <span
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                                                alerta.prioridad === 'alta'
                                                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                                    : alerta.prioridad === 'media'
                                                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                            }`}
                                        >
                                            {alerta.prioridad.toUpperCase()}
                                        </span>
                                    </div>
                                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#94a3b8]">
                                        <span className="truncate">{alerta.nombre_entidad}</span>
                                        <span className="text-amber-300 font-medium shrink-0">
                                            {alerta.mensaje}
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
