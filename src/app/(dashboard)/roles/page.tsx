'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
    ShieldCheck,
    Plus,
    Save,
    Trash2,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    Shield,
    X,
} from 'lucide-react'
import {
    getRoles,
    createRol,
    updateRol,
    deleteRol,
    type RolItem,
} from '@/services/rol.service'
import { useAuth } from '@/hooks/useAuth'

const MODULOS_SISTEMA = [
    { id: 'incapacidades', label: 'Incapacidades' },
    { id: 'documentos', label: 'Documentos' },
    { id: 'transcripciones', label: 'Transcripciones' },
    { id: 'cobros', label: 'Cobros y Seguimientos' },
    { id: 'conciliacion', label: 'Conciliación' },
    { id: 'reportes', label: 'Reportes' },
    { id: 'usuarios', label: 'Usuarios' },
    { id: 'roles', label: 'Roles y Permisos' },
    { id: 'auditoria', label: 'Auditoría' },
    { id: 'configuracion', label: 'Configuración' },
] as const

const ACCIONES_MATRIZ = [
    { id: 'ver', label: 'Ver' },
    { id: 'crear', label: 'Crear' },
    { id: 'editar', label: 'Editar' },
    { id: 'eliminar', label: 'Eliminar' },
    { id: 'aprobar', label: 'Aprobar' },
] as const

function hasMatrixPermission(
    permisos: string[],
    modulo: string,
    accion: string
): boolean {
    if (permisos.includes('*') || permisos.includes(`${modulo}.*`)) return true
    return (
        permisos.includes(`${modulo}.${accion}`) ||
        permisos.includes(`${modulo}:${accion}`)
    )
}

export default function RolesPage() {
    const { user, role: currentUserRole, permissions: currentUserPermissions } = useAuth()

    const [roles, setRoles] = useState<RolItem[]>([])
    const [selectedRolId, setSelectedRolId] = useState<number | null>(null)
    const [editedNombre, setEditedNombre] = useState('')
    const [editedPermisos, setEditedPermisos] = useState<string[]>([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

    // Modal Crear Rol
    const [createModalOpen, setCreateModalOpen] = useState(false)
    const [newRolNombre, setNewRolNombre] = useState('')
    const [newRolDesc, setNewRolDesc] = useState('')

    const showToast = useCallback((type: 'ok' | 'err', text: string) => {
        setToast({ type, text })
        setTimeout(() => setToast(null), 4000)
    }, [])

    const selectRol = useCallback((rol: RolItem) => {
        setSelectedRolId(rol.id_rol || null)
        setEditedNombre(rol.nombre)
        setEditedPermisos(Array.isArray(rol.permisos) ? [...rol.permisos] : [])
    }, [])

    const fetchRoles = useCallback(async () => {
        setLoading(true)
        try {
            const list = await getRoles()
            setRoles(list)
            if (list.length > 0) {
                const current = list.find((r) => r.id_rol === selectedRolId) || list[0]
                selectRol(current)
            }
        } catch {
            showToast('err', 'Error al cargar los roles del sistema.')
        } finally {
            setLoading(false)
        }
    }, [selectedRolId, selectRol, showToast])

    useEffect(() => {
        let isMounted = true
        getRoles()
            .then((list) => {
                if (!isMounted) return
                setRoles(list)
                if (list.length > 0) {
                    setSelectedRolId(list[0].id_rol || null)
                    setEditedNombre(list[0].nombre)
                    setEditedPermisos(
                        Array.isArray(list[0].permisos) ? [...list[0].permisos] : []
                    )
                }
            })
            .catch(() => {})
            .finally(() => {
                if (isMounted) setLoading(false)
            })

        return () => {
            isMounted = false
        }
    }, [])

    const selectedRol = useMemo(
        () => roles.find((r) => r.id_rol === selectedRolId) || null,
        [roles, selectedRolId]
    )

    const togglePermiso = (modulo: string, accion: string) => {
        const key = `${modulo}.${accion}`
        const altKey = `${modulo}:${accion}`
        setEditedPermisos((prev) => {
            if (prev.includes(key) || prev.includes(altKey)) {
                return prev.filter((p) => p !== key && p !== altKey)
            }
            return [...prev, key]
        })
    }

    const toggleModuloCompleto = (modulo: string) => {
        const allKeys = ACCIONES_MATRIZ.map((a) => `${modulo}.${a.id}`)
        const allChecked = ACCIONES_MATRIZ.every((a) =>
            hasMatrixPermission(editedPermisos, modulo, a.id)
        )
        setEditedPermisos((prev) => {
            const cleaned = prev.filter(
                (p) => !p.startsWith(`${modulo}.`) && !p.startsWith(`${modulo}:`)
            )
            return allChecked ? cleaned : [...cleaned, ...allKeys]
        })
    }

    const handleSaveRol = async () => {
        if (!selectedRol) return
        setSaving(true)
        try {
            const updated = await updateRol(selectedRol.id_rol || 0, {
                nombre: editedNombre.trim() || selectedRol.nombre,
                permisos: editedPermisos,
            })
            setRoles((prev) =>
                prev.map((r) =>
                    r.id_rol === selectedRol.id_rol
                        ? { ...r, ...updated, nombre: editedNombre, permisos: editedPermisos }
                        : r
                )
            )
            showToast('ok', `Permisos del rol "${editedNombre}" guardados correctamente.`)
        } catch {
            showToast('err', 'No se pudieron guardar los cambios del rol.')
        } finally {
            setSaving(false)
        }
    }

    const handleCreateRol = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newRolNombre.trim()) return
        setSaving(true)
        try {
            const created = await createRol({
                nombre: newRolNombre.trim(),
                descripcion: newRolDesc.trim() || undefined,
                permisos: ['incapacidades.ver'],
            })
            setRoles((prev) => [...prev, created])
            selectRol(created)
            setCreateModalOpen(false)
            setNewRolNombre('')
            setNewRolDesc('')
            showToast('ok', `Rol "${created.nombre}" creado correctamente.`)
        } catch {
            showToast('err', 'No se pudo crear el rol.')
        } finally {
            setSaving(false)
        }
    }

    const handleDeleteRol = async () => {
        if (!selectedRol) return
        setSaving(true)
        try {
            await deleteRol(selectedRol.id_rol || 0)
            const remaining = roles.filter((r) => r.id_rol !== selectedRol.id_rol)
            setRoles(remaining)
            if (remaining.length > 0) {
                selectRol(remaining[0])
            } else {
                setSelectedRolId(null)
            }
            showToast('ok', `Rol "${selectedRol.nombre}" eliminado.`)
        } catch {
            showToast('err', 'No se pudo eliminar el rol (puede tener usuarios asignados).')
        } finally {
            setSaving(false)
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
                        <ShieldCheck className="h-6 w-6 text-purple-400" />
                        <span>Roles y Matriz de Permisos</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-[#94a3b8] mt-1">
                        Definición de perfiles de acceso por módulo (ver, crear, editar, eliminar, aprobar) conectados a{' '}
                        <code className="text-purple-300">rol.permisos</code>.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={fetchRoles}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#cbd5e1] bg-[#1f2937] hover:bg-[#374151] border border-[#334155] transition disabled:opacity-50"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>Actualizar</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setCreateModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-purple-600 hover:bg-purple-500 shadow-md shadow-purple-600/20 transition"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Nuevo Rol</span>
                    </button>
                </div>
            </div>

            {/* 10.2.3 Sesión Actual: rol.permisos del login */}
            <div className="p-4 rounded-2xl bg-[#111827] border border-purple-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
                        <Shield className="h-5 w-5" />
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-white">
                            Sesión actual: {user?.nombre || 'Usuario'} · Rol{' '}
                            <span className="text-purple-300">
                                {currentUserRole?.nombre || 'Sin rol'}
                            </span>
                        </div>
                        <div className="text-[11px] text-[#94a3b8]">
                            Permisos activos en <code className="text-purple-300">rol.permisos</code>:{' '}
                            {currentUserPermissions.length > 0
                                ? `${currentUserPermissions.length} permisos asignados`
                                : 'Sin permisos explícitos en el token'}
                        </div>
                    </div>
                </div>

                {currentUserPermissions.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap max-w-md">
                        {currentUserPermissions.slice(0, 6).map((p) => (
                            <span
                                key={p}
                                className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30"
                            >
                                {p}
                            </span>
                        ))}
                        {currentUserPermissions.length > 6 && (
                            <span className="text-[10px] text-[#94a3b8]">
                                +{currentUserPermissions.length - 6} más
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* Grid Roles + Matriz */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
                {/* Listado de Roles */}
                <div className="lg:col-span-1 rounded-2xl bg-[#111827] border border-[#334155] p-4 space-y-2.5">
                    <h2 className="text-xs font-semibold text-[#94a3b8] uppercase tracking-wider px-1">
                        Perfiles / Roles ({roles.length})
                    </h2>

                    {loading ? (
                        <div className="space-y-2">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="h-12 bg-[#1e293b] animate-pulse rounded-xl" />
                            ))}
                        </div>
                    ) : roles.length === 0 ? (
                        <p className="text-xs text-[#94a3b8] py-6 text-center">
                            No hay roles registrados.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {roles.map((r) => {
                                const active = r.id_rol === selectedRolId
                                return (
                                    <button
                                        key={r.id_rol}
                                        type="button"
                                        onClick={() => selectRol(r)}
                                        className={`w-full p-3 rounded-xl border text-left transition flex items-center justify-between ${
                                            active
                                                ? 'bg-purple-600/15 border-purple-500 text-white'
                                                : 'bg-[#0f172a] border-[#1e293b] text-[#cbd5e1] hover:border-[#334155]'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <div className="text-xs font-bold truncate">
                                                {r.nombre}
                                            </div>
                                            <div className="text-[11px] text-[#94a3b8]">
                                                {r.permisos?.length || 0} permisos
                                            </div>
                                        </div>
                                        {currentUserRole?.id_rol === r.id_rol && (
                                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                                                Tu rol
                                            </span>
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    )}
                </div>

                {/* Matriz de Permisos por Módulo (10.2.2) */}
                <div className="lg:col-span-3 rounded-2xl bg-[#111827] border border-[#334155] p-5 space-y-5">
                    {!selectedRol ? (
                        <div className="py-12 text-center text-xs text-[#94a3b8]">
                            Selecciona un rol de la lista o crea uno nuevo para configurar su matriz de permisos.
                        </div>
                    ) : (
                        <>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#334155]">
                                <div className="flex-1 max-w-sm">
                                    <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                        Nombre del Rol
                                    </label>
                                    <input
                                        type="text"
                                        value={editedNombre}
                                        onChange={(e) => setEditedNombre(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs font-semibold text-white focus:outline-none focus:border-purple-500"
                                    />
                                </div>

                                <div className="flex items-center gap-2 self-end">
                                    <button
                                        type="button"
                                        onClick={handleDeleteRol}
                                        disabled={saving}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition disabled:opacity-50"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        <span>Eliminar</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleSaveRol}
                                        disabled={saving}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-purple-600 hover:bg-purple-500 shadow-md shadow-purple-600/20 transition disabled:opacity-50"
                                    >
                                        <Save className="h-3.5 w-3.5" />
                                        <span>{saving ? 'Guardando...' : 'Guardar Permisos'}</span>
                                    </button>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-[#334155] text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider">
                                            <th className="py-3 px-3">Módulo</th>
                                            {ACCIONES_MATRIZ.map((acc) => (
                                                <th key={acc.id} className="py-3 px-3 text-center">
                                                    {acc.label}
                                                </th>
                                            ))}
                                            <th className="py-3 px-3 text-right">Todo</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#1e293b] text-xs">
                                        {MODULOS_SISTEMA.map((mod) => {
                                            const allChecked = ACCIONES_MATRIZ.every((a) =>
                                                hasMatrixPermission(editedPermisos, mod.id, a.id)
                                            )
                                            return (
                                                <tr
                                                    key={mod.id}
                                                    className="hover:bg-[#0f172a]/60 transition"
                                                >
                                                    <td className="py-3 px-3 font-semibold text-white">
                                                        {mod.label}
                                                    </td>
                                                    {ACCIONES_MATRIZ.map((acc) => {
                                                        const checked = hasMatrixPermission(
                                                            editedPermisos,
                                                            mod.id,
                                                            acc.id
                                                        )
                                                        return (
                                                            <td
                                                                key={acc.id}
                                                                className="py-3 px-3 text-center"
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={checked}
                                                                    onChange={() =>
                                                                        togglePermiso(mod.id, acc.id)
                                                                    }
                                                                    className="h-4 w-4 rounded border-[#334155] bg-[#0f172a] text-purple-600 focus:ring-purple-500 cursor-pointer accent-purple-500"
                                                                />
                                                            </td>
                                                        )
                                                    })}
                                                    <td className="py-3 px-3 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleModuloCompleto(mod.id)}
                                                            className="text-[11px] text-purple-400 hover:text-purple-300 font-medium"
                                                        >
                                                            {allChecked ? 'Quitar' : 'Todos'}
                                                        </button>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Modal Crear Rol */}
            {createModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="w-full max-w-md rounded-2xl bg-[#111827] border border-[#334155] shadow-2xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-[#334155] flex items-center justify-between">
                            <h3 className="text-sm font-bold text-white">Crear Nuevo Rol</h3>
                            <button
                                type="button"
                                onClick={() => setCreateModalOpen(false)}
                                className="p-1 rounded-lg text-[#94a3b8] hover:text-white"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateRol} className="p-5 space-y-4">
                            <div>
                                <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                    Nombre del Rol *
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={newRolNombre}
                                    onChange={(e) => setNewRolNombre(e.target.value)}
                                    placeholder="Ej. Analista SG-SST"
                                    className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-purple-500"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                    Descripción
                                </label>
                                <input
                                    type="text"
                                    value={newRolDesc}
                                    onChange={(e) => setNewRolDesc(e.target.value)}
                                    placeholder="Descripción breve de responsabilidades"
                                    className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-purple-500"
                                />
                            </div>

                            <div className="pt-3 border-t border-[#334155] flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCreateModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-xs font-medium text-[#cbd5e1] bg-[#1f2937] hover:bg-[#374151] transition"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-purple-600 hover:bg-purple-500 transition disabled:opacity-50"
                                >
                                    {saving ? 'Creando...' : 'Crear Rol'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
