import { apiClient } from '@/lib/api/axios'

export type TipoReporte =
    | 'incapacidades'
    | 'ausentismo'
    | 'cartera'
    | 'juridico'
    | 'sg-sst'

export interface GenerarReporteRequest {
    tipo_reporte: TipoReporte
    fecha_inicio?: string
    fecha_fin?: string
    id_entidad?: number
    id_tipo?: number
    id_estado?: number
}

export interface ReporteRow {
    id?: number | string
    titulo?: string
    entidad?: string
    tipo?: string
    estado?: string
    fecha_inicio?: string
    fecha_fin?: string
    dias?: number
    valor?: string | number
    observaciones?: string
    [key: string]: unknown
}

export interface ReporteGeneradoResponse {
    tipo_reporte: TipoReporte
    generado_en: string
    total_registros: number
    resumen: Record<string, string | number>
    items: ReporteRow[]
}

export interface ResumenEjecutivoData {
    total_incapacidades: number
    incapacidades_activas: number
    total_dias_perdidos: number
    valor_total_cartera: number
    valor_recuperado: number
    valor_pendiente: number
    tasa_recuperacion: number
    casos_juridicos: number
    casos_mayor_180_dias: number
}

/**
 * Genera un reporte administrativo o SG-SST vía POST /reportes
 */
export async function generarReporte(
    payload: GenerarReporteRequest
): Promise<ReporteGeneradoResponse> {
    const cleanBody: Record<string, string | number> = {
        tipo_reporte: payload.tipo_reporte,
    }
    if (payload.fecha_inicio) cleanBody.fecha_inicio = payload.fecha_inicio
    if (payload.fecha_fin) cleanBody.fecha_fin = payload.fecha_fin
    if (payload.id_entidad) cleanBody.id_entidad = payload.id_entidad
    if (payload.id_tipo) cleanBody.id_tipo = payload.id_tipo
    if (payload.id_estado) cleanBody.id_estado = payload.id_estado

    const response = await apiClient.post<{
        success: boolean
        data:
            | ReporteRow[]
            | {
                  items?: ReporteRow[]
                  registros?: ReporteRow[]
                  data?: ReporteRow[]
                  total?: number
                  resumen?: Record<string, string | number>
                  generado_en?: string
              }
    }>('/reportes', cleanBody)

    const raw = response.data?.data

    if (Array.isArray(raw)) {
        return {
            tipo_reporte: payload.tipo_reporte,
            generado_en: new Date().toISOString(),
            total_registros: raw.length,
            resumen: {},
            items: raw,
        }
    }

    const items = raw?.items || raw?.registros || raw?.data || []
    return {
        tipo_reporte: payload.tipo_reporte,
        generado_en: raw?.generado_en || new Date().toISOString(),
        total_registros: raw?.total ?? items.length,
        resumen: raw?.resumen || {},
        items,
    }
}

/**
 * Obtiene el resumen ejecutivo consolidado vía GET /reportes/resumen-ejecutivo
 */
export async function getResumenEjecutivo(): Promise<ResumenEjecutivoData | null> {
    try {
        const response = await apiClient.get<{
            success: boolean
            data: Record<string, unknown>
        }>('/reportes/resumen-ejecutivo')

        const d = response.data?.data
        if (!d) return null

        const totalCartera = Number(
            d.valor_total_cartera ?? d.ValorTotalCartera ?? d.total_cartera ?? 0
        )
        const valorRecuperado = Number(
            d.valor_recuperado ?? d.ValorRecuperado ?? d.total_cobrado ?? 0
        )
        const valorPendiente = Number(
            d.valor_pendiente ?? d.ValorPendiente ?? Math.max(0, totalCartera - valorRecuperado)
        )
        const tasa =
            d.tasa_recuperacion !== undefined
                ? Number(d.tasa_recuperacion)
                : totalCartera > 0
                  ? Math.round((valorRecuperado / totalCartera) * 100)
                  : 0

        return {
            total_incapacidades: Number(d.total_incapacidades ?? d.TotalIncapacidades ?? 0),
            incapacidades_activas: Number(d.incapacidades_activas ?? d.IncapacidadesActivas ?? 0),
            total_dias_perdidos: Number(d.total_dias_perdidos ?? d.TotalDiasPerdidos ?? 0),
            valor_total_cartera: totalCartera,
            valor_recuperado: valorRecuperado,
            valor_pendiente: valorPendiente,
            tasa_recuperacion: tasa,
            casos_juridicos: Number(d.casos_juridicos ?? d.CasosJuridicos ?? 0),
            casos_mayor_180_dias: Number(d.casos_mayor_180_dias ?? d.CasosMayor180Dias ?? 0),
        }
    } catch (error) {
        console.error('Error al obtener resumen ejecutivo:', error)
        return null
    }
}
