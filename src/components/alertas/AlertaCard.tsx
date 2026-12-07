'use client'

import React from 'react'
import Link from 'next/link'
import {
    FileWarning,
    ClockAlert,
    Send,
    CalendarClock,
    ExternalLink,
    Building2,
} from 'lucide-react'

export type TipoAlertaOperativa =
    | 'documentos_faltantes'
    | 'pago_vencido'
    | 'transcripcion_proxima'
    | 'mayor_90_dias'

export type PrioridadAlerta = 'alta' | 'media' | 'baja'

export interface AlertaOperativaItem {
    id: string
    id_incapacidad: number
    titulo: string
    entidad: string
    tipo: TipoAlertaOperativa
    prioridad: PrioridadAlerta
    mensaje: string
    fecha_referencia?: string
    valor_aproximado?: string | null
    href: string
}

const TIPO_CONFIG: Record<
    TipoAlertaOperativa,
    { label: string; icon: React.ElementType; badgeClass: string }
> = {
    documentos_faltantes: {
        label: 'Documentos Faltantes',
        icon: FileWarning,
        badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    },
    pago_vencido: {
        label: 'Pago Vencido',
        icon: ClockAlert,
        badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    },
    transcripcion_proxima: {
        label: 'Transcripción Próxima',
        icon: Send,
        badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    },
    mayor_90_dias: {
        label: '> 90 Días',
        icon: CalendarClock,
        badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    },
}

const PRIORIDAD_CONFIG: Record<
    PrioridadAlerta,
    { label: string; dot: string; borderClass: string }
> = {
    alta: {
        label: 'Alta',
        dot: '🔴',
        borderClass: 'border-l-4 border-l-rose-500 border-[#334155]',
    },
    media: {
        label: 'Media',
        dot: '🟡',
        borderClass: 'border-l-4 border-l-amber-500 border-[#334155]',
    },
    baja: {
        label: 'Baja',
        dot: '🟢',
        borderClass: 'border-l-4 border-l-emerald-500 border-[#334155]',
    },
}

interface AlertaCardProps {
    alerta: AlertaOperativaItem
}

export function AlertaCard({ alerta }: AlertaCardProps) {
    const tipoCfg = TIPO_CONFIG[alerta.tipo]
    const prioCfg = PRIORIDAD_CONFIG[alerta.prioridad]
    const Icon = tipoCfg.icon

    const formattedValor = alerta.valor_aproximado
        ? new Intl.NumberFormat('es-CO', {
              style: 'currency',
              currency: 'COP',
              maximumFractionDigits: 0,
          }).format(Number(alerta.valor_aproximado) || 0)
        : null

    return (
        <div
            className={`p-4 rounded-xl bg-[#0f172a] border ${prioCfg.borderClass} shadow-md hover:border-slate-500 transition-all space-y-3 group`}
        >
            {/* Top row: Type Badge + Priority */}
            <div className="flex items-center justify-between gap-2">
                <span
                    className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${tipoCfg.badgeClass}`}
                >
                    <Icon className="h-3 w-3" />
                    <span>{tipoCfg.label}</span>
                </span>
                <span className="text-[10px] font-semibold text-[#cbd5e1] shrink-0">
                    {prioCfg.dot} {prioCfg.label}
                </span>
            </div>

            {/* Title & Message */}
            <div className="space-y-1">
                <h4 className="text-xs font-bold text-white group-hover:text-blue-300 transition line-clamp-2">
                    {alerta.titulo}
                </h4>
                <p className="text-[11px] text-[#94a3b8] leading-relaxed line-clamp-2">
                    {alerta.mensaje}
                </p>
            </div>

            {/* Metadata */}
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#94a3b8] pt-1">
                <span className="inline-flex items-center gap-1 truncate">
                    <Building2 className="h-3 w-3 text-[#64748b] shrink-0" />
                    <span className="truncate">{alerta.entidad}</span>
                </span>
                {formattedValor && (
                    <span className="font-mono font-semibold text-white shrink-0">
                        {formattedValor}
                    </span>
                )}
            </div>

            {/* Footer Action */}
            <div className="pt-2 border-t border-[#1e293b] flex items-center justify-between text-[11px]">
                <span className="text-[#64748b] font-mono">
                    {alerta.fecha_referencia || `ID #${alerta.id_incapacidad}`}
                </span>
                <Link
                    href={alerta.href}
                    className="inline-flex items-center gap-1 font-semibold text-blue-400 hover:text-blue-300 transition"
                >
                    <span>Gestionar</span>
                    <ExternalLink className="h-3 w-3" />
                </Link>
            </div>
        </div>
    )
}
