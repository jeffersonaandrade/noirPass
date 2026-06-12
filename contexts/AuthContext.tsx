'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react'
import { User, AuthContextType, RegisterData, UpdateUserData } from '@/types'
import { authService, userService, AuthResponse } from '@/services/api'
import { devLogError } from '@/lib/get-api-error-message'

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function setAuthCookie(token: string) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `token=${token}; path=/; SameSite=Lax; max-age=86400${secure}`
}

function clearAuthCookie() {
  document.cookie = 'token=; path=/; max-age=0'
}

interface AuthProviderProps {
  children: ReactNode
}

const REFRESH_CACHE_MS = 60_000

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const lastRefresh = useRef<{ userId: string; at: number } | null>(null)

  useEffect(() => {
    const savedUser = localStorage.getItem('user')
    const token = localStorage.getItem('token')

    if (savedUser && token) {
      try {
        setUser(JSON.parse(savedUser))
        setAuthCookie(token)
      } catch {
        localStorage.removeItem('user')
        localStorage.removeItem('token')
        clearAuthCookie()
      }
    }
    setLoading(false)
  }, [])

  const login = async (email: string, password: string): Promise<void> => {
    setLoading(true)
    try {
      const response: AuthResponse = await authService.login({ email, password })
      const userData: User = {
        id: response.user.id,
        name: response.user.name,
        email: response.user.email,
        role: response.user.role,
        telefone: response.user.telefone,
        data_nascimento: response.user.data_nascimento,
        cidade: response.user.cidade,
        avatar: response.user.avatar_url,
        created_at: response.user.created_at,
        updated_at: response.user.updated_at,
      }
      setUser(userData)
      localStorage.setItem('user', JSON.stringify(userData))
      localStorage.setItem('token', response.token)
      setAuthCookie(response.token)
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { error?: string } } }
      throw new Error(axiosErr.response?.data?.error || 'Erro ao fazer login')
    } finally {
      setLoading(false)
    }
  }

  const register = async (userData: RegisterData): Promise<void> => {
    setLoading(true)
    try {
      const response: AuthResponse = await authService.register({
        name: userData.name,
        email: userData.email,
        password: userData.password,
        telefone: userData.telefone,
        dataNascimento: userData.dataNascimento,
        cidade: userData.cidade,
      })
      const user: User = {
        id: response.user.id,
        name: response.user.name,
        email: response.user.email,
        role: response.user.role,
        telefone: response.user.telefone,
        data_nascimento: response.user.data_nascimento,
        cidade: response.user.cidade,
        avatar: response.user.avatar_url,
        created_at: response.user.created_at,
        updated_at: response.user.updated_at,
      }
      setUser(user)
      localStorage.setItem('user', JSON.stringify(user))
      localStorage.setItem('token', response.token)
      setAuthCookie(response.token)
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { error?: string } } }
      throw new Error(axiosErr.response?.data?.error || 'Erro ao criar conta')
    } finally {
      setLoading(false)
    }
  }

  const logout = useCallback((): void => {
    setUser(null)
    lastRefresh.current = null
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    clearAuthCookie()
  }, [])

  const refreshUser = useCallback(async (): Promise<void> => {
    const userId = user?.id
    if (!userId) return
    const now = Date.now()
    const cached = lastRefresh.current
    if (cached?.userId === userId && now - cached.at < REFRESH_CACHE_MS) return
    lastRefresh.current = { userId, at: now }
    try {
      const apiUser = await userService.getUser(userId)
      const newUser: User = {
        id: apiUser.id,
        name: apiUser.name,
        email: apiUser.email,
        role: apiUser.role,
        telefone: apiUser.telefone,
        data_nascimento: apiUser.data_nascimento,
        cidade: apiUser.cidade,
        avatar: apiUser.avatar_url,
        created_at: apiUser.created_at,
        updated_at: apiUser.updated_at,
      }
      setUser(newUser)
      localStorage.setItem('user', JSON.stringify(newUser))
    } catch (error: unknown) {
      const axiosErr = error as { response?: { status?: number } }
      if (axiosErr.response?.status === 401) {
        logout()
        return
      }
      devLogError('AuthContext.refreshUser', error)
    }
  }, [user?.id, logout])

  const updateUser = async (data: UpdateUserData): Promise<void> => {
    if (!user) throw new Error('Usuário não autenticado')
    const updated = await userService.updateUser(user.id, {
      name: data.name,
      email: data.email,
      telefone: data.telefone,
      dataNascimento: data.dataNascimento,
      cidade: data.cidade,
    })
    const newUser: User = {
      ...user,
      name: updated.name,
      email: updated.email,
      telefone: updated.telefone,
      data_nascimento: updated.data_nascimento,
      cidade: updated.cidade,
      avatar: updated.avatar_url ?? user.avatar,
      updated_at: updated.updated_at,
    }
    setUser(newUser)
    localStorage.setItem('user', JSON.stringify(newUser))
  }

  const value: AuthContextType = {
    user,
    login,
    register,
    updateUser,
    refreshUser,
    logout,
    loading,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
