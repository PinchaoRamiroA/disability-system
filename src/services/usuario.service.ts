import { apiClient } from '@/lib/api/axios'
import type { User } from '@/contracts/auth'

export interface UsuarioItem extends User {
    id_usuario: number
    nombre_rol?: string | null
    ultimo_acceso?: string | null
    updated_at?: string | null
}

export interface ListarUsuariosParams {
    page?: number
    limit?: number
    search?: string
    estado?: boolean
    id_rol?: number
}

export interface UsuariosListResponse {
    items: UsuarioItem[]
    total: number
    page: number
    limit: number
    total_pages: number
}

export interface CreateUsuarioPayload {
    nombre: string
    correo: string
    password: string
    numero_documento: string
    numero_celular: string
    direccion: string
    id_rol?: number
}

export interface UpdateUsuarioPayload {
    nombre?: string
    correo?: string
    numero_documento?: string
    numero_celular?: string
    direccion?: string
    id_rol?: number
}

/**
 * Obtiene la lista de usuarios/colaboradores registrados
 */
export async function getUsuarios(
    params: ListarUsuariosParams = {}
): Promise<UsuarioItem[]> {
    try {
        const cleanParams: Record<string, string | number | boolean> = {
            page: params.page || 1,
            limit: Math.min(Math.max(params.limit || 50, 1), 100),
        }
        if (params.search) cleanParams.search = params.search
        if (params.estado !== undefined) cleanParams.estado = params.estado
        if (params.id_rol !== undefined) cleanParams.id_rol = params.id_rol

        const response = await apiClient.get<{
            success: boolean
            data:
                | UsuarioItem[]
                | {
                      items?: UsuarioItem[]
                      total?: number
                      page?: number
                      limit?: number
                      total_pages?: number
                  }
        }>('/usuarios', { params: cleanParams })

        const raw = response.data?.data
        if (Array.isArray(raw)) return raw
        return raw?.items || []
    } catch {
        return []
    }
}

/**
 * Obtiene un usuario por su ID
 */
export async function getUsuarioById(id: number): Promise<UsuarioItem> {
    const response = await apiClient.get<{
        success: boolean
        data: UsuarioItem
    }>(`/usuarios/${id}`)
    return response.data.data
}

/**
 * Crea un nuevo usuario vía POST /usuarios
 */
export async function createUsuario(
    payload: CreateUsuarioPayload
): Promise<UsuarioItem> {
    const response = await apiClient.post<{
        success: boolean
        data: UsuarioItem
    }>('/usuarios', payload)
    return response.data.data
}

/**
 * Actualiza los datos de un usuario vía PUT /usuarios/{id}
 */
export async function updateUsuario(
    id: number,
    payload: UpdateUsuarioPayload
): Promise<UsuarioItem> {
    const response = await apiClient.put<{
        success: boolean
        data: UsuarioItem
    }>(`/usuarios/${id}`, payload)
    return response.data.data
}

/**
 * Habilita o bloquea un usuario vía PATCH /usuarios/{id}/estado
 */
export async function toggleUsuarioEstado(
    id: number,
    estado: boolean
): Promise<void> {
    await apiClient.patch(`/usuarios/${id}/estado`, { estado })
}

/**
 * Asigna un rol a un usuario vía POST /usuarios/{id}/rol
 */
export async function assignUsuarioRol(
    id: number,
    id_rol: number
): Promise<void> {
    await apiClient.post(`/usuarios/${id}/rol`, { id_rol })
}

/**
 * Restablece/cambia la contraseña de un usuario vía POST /usuarios/{id}/password
 */
export async function resetUsuarioPassword(
    id: number,
    password: string
): Promise<void> {
    await apiClient.post(`/usuarios/${id}/password`, { password })
}

/**
 * Elimina un usuario vía DELETE /usuarios/{id}
 */
export async function deleteUsuario(id: number): Promise<void> {
    await apiClient.delete(`/usuarios/${id}`)
}

export const usuarioService = {
    getUsuarios,
    getUsuarioById,
    createUsuario,
    updateUsuario,
    toggleUsuarioEstado,
    assignUsuarioRol,
    resetUsuarioPassword,
    deleteUsuario,
}

export default usuarioService
