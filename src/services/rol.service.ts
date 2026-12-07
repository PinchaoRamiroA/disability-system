import { apiClient } from '@/lib/api/axios'
import type { Rol } from '@/contracts/auth'

export interface RolItem extends Rol {
    descripcion?: string
    usuarios_count?: number
}

export interface CreateRolPayload {
    nombre: string
    descripcion?: string
    permisos: string[]
}

export interface UpdateRolPayload {
    nombre?: string
    descripcion?: string
    permisos?: string[]
}

/**
 * Obtiene la lista de roles registrados vía GET /roles
 */
export async function getRoles(): Promise<RolItem[]> {
    try {
        const response = await apiClient.get<{
            success: boolean
            data: RolItem[] | { items?: RolItem[] }
        }>('/roles')

        const raw = response.data?.data
        if (Array.isArray(raw)) return raw
        return raw?.items || []
    } catch {
        return []
    }
}

/**
 * Obtiene un rol por su ID vía GET /roles/{id}
 */
export async function getRolById(id: number): Promise<RolItem> {
    const response = await apiClient.get<{
        success: boolean
        data: RolItem
    }>(`/roles/${id}`)
    return response.data.data
}

/**
 * Crea un nuevo rol con su matriz de permisos vía POST /roles
 */
export async function createRol(payload: CreateRolPayload): Promise<RolItem> {
    const response = await apiClient.post<{
        success: boolean
        data: RolItem
    }>('/roles', payload)
    return response.data.data
}

/**
 * Actualiza un rol y sus permisos vía PUT /roles/{id}
 */
export async function updateRol(
    id: number,
    payload: UpdateRolPayload
): Promise<RolItem> {
    const response = await apiClient.put<{
        success: boolean
        data: RolItem
    }>(`/roles/${id}`, payload)
    return response.data.data
}

/**
 * Elimina un rol vía DELETE /roles/{id}
 */
export async function deleteRol(id: number): Promise<void> {
    await apiClient.delete(`/roles/${id}`)
}

export const rolService = {
    getRoles,
    getRolById,
    createRol,
    updateRol,
    deleteRol,
}

export default rolService
