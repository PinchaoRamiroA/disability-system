'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import {
    Users,
    UserPlus,
    Search,
    RefreshCw,
    Edit3,
    Lock,
    Unlock,
    KeyRound,
    CheckCircle2,
    AlertCircle,
    Shield,
    X,
    ExternalLink,
} from 'lucide-react'
import {
    getUsuarios,
    createUsuario,
    updateUsuario,
    toggleUsuarioEstado,
    assignUsuarioRol,
    resetUsuarioPassword,
    type UsuarioItem,
} from '@/services/usuario.service'
import { getRoles, type RolItem } from '@/services/rol.service'

export default function UsuariosPage() {
    const [usuarios, setUsuarios] = useState<UsuarioItem[]>([])
    const [roles, setRoles] = useState<RolItem[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [filtroEstado, setFiltroEstado] = useState<'todos' | 'activos' | 'bloqueados'>('todos')
    const [filtroRol, setFiltroRol] = useState<string>('')
    const [saving, setSaving] = useState(false)
    const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

    // Modal Crear / Editar Usuario
    const [userModalOpen, setUserModalOpen] = useState(false)
    const [editingUser, setEditingUser] = useState<UsuarioItem | null>(null)
    const [form, setForm] = useState({
        nombre: '',
        email: '',
        password: '',
        numero_documento: '',
        numero_celular: '',
        direccion: '',
        id_rol: '',
    })

    // Modal Reset Password
    const [passwordModalUser, setPasswordModalUser] = useState<UsuarioItem | null>(null)
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const showToast = useCallback((type: 'ok' | 'err', text: string) => {
        setToast({ type, text })
        setTimeout(() => setToast(null), 4000)
    }, [])

    const fetchData = useCallback(async () => {
        setLoading(true)
        try {
            const [usrRes, rolRes] = await Promise.all([
                getUsuarios({ limit: 100 }),
                getRoles(),
            ])
            setUsuarios(usrRes || [])
            setRoles(rolRes || [])
        } catch {
            showToast('err', 'Error al cargar el listado de usuarios y roles.')
        } finally {
            setLoading(false)
        }
    }, [showToast])

    useEffect(() => {
        let isMounted = true
        Promise.all([getUsuarios({ limit: 100 }), getRoles()])
            .then(([usrRes, rolRes]) => {
                if (!isMounted) return
                setUsuarios(usrRes || [])
                setRoles(rolRes || [])
            })
            .catch(() => {})
            .finally(() => {
                if (isMounted) setLoading(false)
            })

        return () => {
            isMounted = false
        }
    }, [])

    const filteredUsuarios = useMemo(() => {
        const term = searchTerm.trim().toLowerCase()
        return usuarios.filter((u) => {
            if (filtroEstado === 'activos' && !u.estado) return false
            if (filtroEstado === 'bloqueados' && u.estado) return false
            if (filtroRol && String(u.rol?.id_rol) !== filtroRol) return false
            if (!term) return true
            return (
                u.nombre.toLowerCase().includes(term) ||
                u.correo.toLowerCase().includes(term) ||
                u.numero_documento.toLowerCase().includes(term) ||
                (u.nombre_rol || '').toLowerCase().includes(term)
            )
        })
    }, [usuarios, searchTerm, filtroEstado, filtroRol])

    const stats = useMemo(() => {
        const total = usuarios.length
        const activos = usuarios.filter((u) => u.estado).length
        const bloqueados = total - activos
        return { total, activos, bloqueados }
    }, [usuarios])

    const openCreateModal = () => {
        setEditingUser(null)
        setForm({
            nombre: '',
            email: '',
            password: '',
            numero_documento: '',
            numero_celular: '',
            direccion: '',
            id_rol: roles[0] ? String(roles[0].id_rol) : '',
        })
        setUserModalOpen(true)
    }

    const openEditModal = (usr: UsuarioItem) => {
        setEditingUser(usr)
        setForm({
            nombre: usr.nombre || '',
            email: usr.correo || '',
            password: '',
            numero_documento: usr.numero_documento || '',
            numero_celular: usr.numero_celular || '',
            direccion: usr.direccion || '',
            id_rol: usr.rol?.id_rol ? String(usr.rol.id_rol) : '',
        })
        setUserModalOpen(true)
    }

    const handleSaveUser = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaving(true)
        try {
            if (editingUser) {
                await updateUsuario(editingUser.id_usuario, {
                    nombre: form.nombre,
                    correo: form.email,
                    numero_documento: form.numero_documento,
                    numero_celular: form.numero_celular,
                    direccion: form.direccion,
                })
                if (form.id_rol && Number(form.id_rol) !== editingUser.rol?.id_rol) {
                    await assignUsuarioRol(editingUser.id_usuario, Number(form.id_rol))
                }
                showToast('ok', `Usuario "${form.nombre}" actualizado correctamente.`)
            } else {
                if (form.password.length < 6) {
                    showToast('err', 'La contraseña debe tener al menos 6 caracteres.')
                    setSaving(false)
                    return
                }
                await createUsuario({
                    nombre: form.nombre,
                    correo: form.email,
                    password: form.password,
                    numero_documento: form.numero_documento,
                    numero_celular: form.numero_celular,
                    direccion: form.direccion,
                    id_rol: form.id_rol ? Number(form.id_rol) : undefined,
                })
                showToast('ok', `Usuario "${form.nombre}" creado correctamente.`)
            }
            setUserModalOpen(false)
            await fetchData()
        } catch {
            showToast('err', 'No se pudo guardar el usuario. Verifica los datos e intenta nuevamente.')
        } finally {
            setSaving(false)
        }
    }

    const handleToggleEstado = async (usr: UsuarioItem) => {
        const nextEstado = !usr.estado
        try {
            await toggleUsuarioEstado(usr.id_usuario, nextEstado)
            setUsuarios((prev) =>
                prev.map((u) => (u.id_usuario === usr.id_usuario ? { ...u, estado: nextEstado } : u))
            )
            showToast(
                'ok',
                `Usuario "${usr.nombre}" ${nextEstado ? 'habilitado' : 'bloqueado'} correctamente.`
            )
        } catch {
            showToast('err', 'Error al cambiar el estado del usuario.')
        }
    }

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!passwordModalUser) return
        if (newPassword.length < 6) {
            showToast('err', 'La nueva contraseña debe tener mínimo 6 caracteres.')
            return
        }
        if (newPassword !== confirmPassword) {
            showToast('err', 'Las contraseñas no coinciden.')
            return
        }
        setSaving(true)
        try {
            await resetUsuarioPassword(passwordModalUser.id_usuario, newPassword)
            showToast('ok', `Contraseña de "${passwordModalUser.nombre}" restablecida.`)
            setPasswordModalUser(null)
            setNewPassword('')
            setConfirmPassword('')
        } catch {
            showToast('err', 'No se pudo restablecer la contraseña.')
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
                        <Users className="h-6 w-6 text-blue-400" />
                        <span>Gestión de Usuarios</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-[#94a3b8] mt-1">
                        Administración de cuentas, asignación de roles, bloqueo de acceso y restablecimiento de contraseñas.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                    <Link
                        href="/login?tab=register"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#cbd5e1] bg-[#111827] hover:bg-[#1e293b] border border-[#334155] transition"
                    >
                        <span>Registro en Login</span>
                        <ExternalLink className="h-3 w-3" />
                    </Link>

                    <button
                        type="button"
                        onClick={fetchData}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#cbd5e1] bg-[#1f2937] hover:bg-[#374151] border border-[#334155] transition disabled:opacity-50"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>Actualizar</span>
                    </button>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-600/20 transition"
                    >
                        <UserPlus className="h-4 w-4" />
                        <span>Nuevo Usuario</span>
                    </button>
                </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#111827] border border-[#334155]">
                    <span className="text-xs text-[#94a3b8]">Total Usuarios</span>
                    <div className="text-2xl font-bold font-mono text-white mt-1">
                        {loading ? '...' : stats.total}
                    </div>
                </div>
                <div className="p-4 rounded-xl bg-[#111827] border border-emerald-500/20">
                    <span className="text-xs text-[#94a3b8]">Cuentas Activas</span>
                    <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
                        {loading ? '...' : stats.activos}
                    </div>
                </div>
                <div className="p-4 rounded-xl bg-[#111827] border border-rose-500/20">
                    <span className="text-xs text-[#94a3b8]">Cuentas Bloqueadas</span>
                    <div className="text-2xl font-bold font-mono text-rose-400 mt-1">
                        {loading ? '...' : stats.bloqueados}
                    </div>
                </div>
            </div>

            {/* Filtros */}
            <div className="p-4 rounded-2xl bg-[#111827] border border-[#334155] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#94a3b8]" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Buscar por nombre, correo, documento o rol..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white placeholder-[#64748b] focus:outline-none focus:border-blue-500"
                    />
                </div>

                <select
                    value={filtroRol}
                    onChange={(e) => setFiltroRol(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-blue-500"
                >
                    <option value="">Todos los roles</option>
                    {roles.map((r) => (
                        <option key={r.id_rol} value={r.id_rol}>
                            {r.nombre}
                        </option>
                    ))}
                </select>

                <select
                    value={filtroEstado}
                    onChange={(e) =>
                        setFiltroEstado(e.target.value as 'todos' | 'activos' | 'bloqueados')
                    }
                    className="px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-blue-500"
                >
                    <option value="todos">Todos los estados</option>
                    <option value="activos">Activos</option>
                    <option value="bloqueados">Bloqueados</option>
                </select>
            </div>

            {/* Tabla de Usuarios (10.1.2) */}
            <div className="rounded-2xl bg-[#111827] border border-[#334155] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-[#334155] bg-[#0f172a]/70 text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider">
                                <th className="py-3.5 px-4">Nombre</th>
                                <th className="py-3.5 px-4">Rol</th>
                                <th className="py-3.5 px-4">Estado</th>
                                <th className="py-3.5 px-4">Último Acceso</th>
                                <th className="py-3.5 px-4 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1e293b] text-xs">
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i}>
                                        <td colSpan={5} className="p-4">
                                            <div className="h-8 bg-[#1e293b] animate-pulse rounded-lg" />
                                        </td>
                                    </tr>
                                ))
                            ) : filteredUsuarios.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="py-12 text-center text-xs text-[#94a3b8]"
                                    >
                                        No se encontraron usuarios con los filtros aplicados.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsuarios.map((usr) => {
                                    const ultimoAcceso = usr.ultimo_acceso || usr.updated_at || usr.created_at
                                    return (
                                        <tr
                                            key={usr.id}
                                            className="hover:bg-[#0f172a]/60 transition"
                                        >
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-xs font-bold text-blue-400 shrink-0">
                                                        {usr.nombre.substring(0, 2).toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-semibold text-white truncate">
                                                            {usr.nombre}
                                                        </div>
                                                        <div className="text-[11px] text-[#94a3b8] truncate">
                                                            {usr.correo} · CC {usr.numero_documento}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="py-3.5 px-4">
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/30">
                                                    <Shield className="h-3 w-3" />
                                                    <span>{usr.nombre_rol || 'Sin rol'}</span>
                                                </span>
                                            </td>

                                            <td className="py-3.5 px-4">
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                                        usr.estado
                                                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                                            : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                                    }`}
                                                >
                                                    {usr.estado ? 'Activo' : 'Bloqueado'}
                                                </span>
                                            </td>

                                            <td className="py-3.5 px-4 text-[#94a3b8] font-mono text-[11px]">
                                                {ultimoAcceso
                                                    ? new Date(ultimoAcceso).toLocaleString('es-CO', {
                                                          year: 'numeric',
                                                          month: 'short',
                                                          day: 'numeric',
                                                          hour: '2-digit',
                                                          minute: '2-digit',
                                                      })
                                                    : 'Sin registro'}
                                            </td>

                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(usr)}
                                                        title="Editar usuario y rol"
                                                        className="p-1.5 rounded-lg text-[#cbd5e1] bg-[#1f2937] hover:bg-[#374151] border border-[#334155] transition"
                                                    >
                                                        <Edit3 className="h-3.5 w-3.5 text-blue-400" />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setPasswordModalUser(usr)
                                                            setNewPassword('')
                                                            setConfirmPassword('')
                                                        }}
                                                        title="Restablecer contraseña"
                                                        className="p-1.5 rounded-lg text-[#cbd5e1] bg-[#1f2937] hover:bg-[#374151] border border-[#334155] transition"
                                                    >
                                                        <KeyRound className="h-3.5 w-3.5 text-amber-400" />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleEstado(usr)}
                                                        title={
                                                            usr.estado
                                                                ? 'Bloquear usuario'
                                                                : 'Desbloquear usuario'
                                                        }
                                                        className={`p-1.5 rounded-lg border transition ${
                                                            usr.estado
                                                                ? 'text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30'
                                                                : 'text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30'
                                                        }`}
                                                    >
                                                        {usr.estado ? (
                                                            <Lock className="h-3.5 w-3.5" />
                                                        ) : (
                                                            <Unlock className="h-3.5 w-3.5" />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Crear / Editar Usuario (10.1.3) */}
            {userModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-[#111827] border border-[#334155] shadow-2xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-[#334155] flex items-center justify-between">
                            <h3 className="text-sm font-bold text-white">
                                {editingUser ? `Editar Usuario: ${editingUser.nombre}` : 'Crear Nuevo Usuario'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setUserModalOpen(false)}
                                className="p-1 rounded-lg text-[#94a3b8] hover:text-white"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveUser} className="p-5 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                        Nombre Completo *
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        value={form.nombre}
                                        onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                                        className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                        Correo Electrónico *
                                    </label>
                                    <input
                                        required
                                        type="email"
                                        value={form.email}
                                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                                        className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                        Documento de Identidad *
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        value={form.numero_documento}
                                        onChange={(e) =>
                                            setForm({ ...form, numero_documento: e.target.value })
                                        }
                                        className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                        Celular *
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        value={form.numero_celular}
                                        onChange={(e) =>
                                            setForm({ ...form, numero_celular: e.target.value })
                                        }
                                        className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                        Rol Asignado
                                    </label>
                                    <select
                                        value={form.id_rol}
                                        onChange={(e) => setForm({ ...form, id_rol: e.target.value })}
                                        className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-blue-500"
                                    >
                                        <option value="">Seleccionar rol</option>
                                        {roles.map((r) => (
                                            <option key={r.id_rol} value={r.id_rol}>
                                                {r.nombre}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                        Dirección *
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        value={form.direccion}
                                        onChange={(e) =>
                                            setForm({ ...form, direccion: e.target.value })
                                        }
                                        className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-blue-500"
                                    />
                                </div>

                                {!editingUser && (
                                    <div className="sm:col-span-2">
                                        <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                            Contraseña Inicial (mín. 6 caracteres) *
                                        </label>
                                        <input
                                            required
                                            type="password"
                                            minLength={6}
                                            value={form.password}
                                            onChange={(e) =>
                                                setForm({ ...form, password: e.target.value })
                                            }
                                            className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-blue-500"
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="pt-3 border-t border-[#334155] flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setUserModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-xs font-medium text-[#cbd5e1] bg-[#1f2937] hover:bg-[#374151] transition"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition disabled:opacity-50"
                                >
                                    {saving
                                        ? 'Guardando...'
                                        : editingUser
                                          ? 'Guardar Cambios'
                                          : 'Crear Usuario'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Reset Contraseña (10.1.4) */}
            {passwordModalUser && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="w-full max-w-md rounded-2xl bg-[#111827] border border-[#334155] shadow-2xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-[#334155] flex items-center justify-between">
                            <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                <KeyRound className="h-4 w-4 text-amber-400" />
                                <span>Restablecer Contraseña</span>
                            </h3>
                            <button
                                type="button"
                                onClick={() => setPasswordModalUser(null)}
                                className="p-1 rounded-lg text-[#94a3b8] hover:text-white"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleResetPassword} className="p-5 space-y-4">
                            <p className="text-xs text-[#94a3b8]">
                                Asignar nueva contraseña para{' '}
                                <strong className="text-white">{passwordModalUser.nombre}</strong> (
                                {passwordModalUser.correo}).
                            </p>

                            <div>
                                <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                    Nueva Contraseña *
                                </label>
                                <input
                                    required
                                    type="password"
                                    minLength={6}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-amber-500"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-medium text-[#94a3b8] mb-1">
                                    Confirmar Contraseña *
                                </label>
                                <input
                                    required
                                    type="password"
                                    minLength={6}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-[#0f172a] border border-[#334155] text-xs text-white focus:outline-none focus:border-amber-500"
                                />
                            </div>

                            <div className="pt-3 border-t border-[#334155] flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setPasswordModalUser(null)}
                                    className="px-4 py-2 rounded-xl text-xs font-medium text-[#cbd5e1] bg-[#1f2937] hover:bg-[#374151] transition"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 transition disabled:opacity-50"
                                >
                                    {saving ? 'Actualizando...' : 'Actualizar Contraseña'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
