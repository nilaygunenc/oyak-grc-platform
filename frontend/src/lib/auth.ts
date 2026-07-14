import { AuthUser, TokenResponse } from '@/types'

export const AUTH_KEYS = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  USER: 'grc_user',
}

export function saveTokens(data: TokenResponse) {
  localStorage.setItem(AUTH_KEYS.ACCESS_TOKEN, data.access_token)
  localStorage.setItem(AUTH_KEYS.REFRESH_TOKEN, data.refresh_token)
}

export function clearTokens() {
  localStorage.removeItem(AUTH_KEYS.ACCESS_TOKEN)
  localStorage.removeItem(AUTH_KEYS.REFRESH_TOKEN)
  localStorage.removeItem(AUTH_KEYS.USER)
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(AUTH_KEYS.ACCESS_TOKEN)
}

export function saveUser(user: AuthUser) {
  localStorage.setItem(AUTH_KEYS.USER, JSON.stringify(user))
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(AUTH_KEYS.USER)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function isAdmin(user: AuthUser | null): boolean {
  return user?.role === 'admin'
}

export function isManagerOrAbove(user: AuthUser | null): boolean {
  return user?.role === 'admin' || user?.role === 'grc_manager'
}

export function canWrite(user: AuthUser | null): boolean {
  return user?.role !== 'viewer'
}

export function canDelete(user: AuthUser | null): boolean {
  // Only admin and grc_manager can delete
  return user?.role === 'admin' || user?.role === 'grc_manager'
}

export function isAuditorOrAbove(user: AuthUser | null): boolean {
  return user?.role === 'admin' || user?.role === 'grc_manager' || user?.role === 'auditor'
}

export function getRoleName(role: string): string {
  const roleNames: Record<string, string> = {
    admin: 'Yönetici',
    grc_manager: 'GRC Manager',
    auditor: 'Denetçi',
    risk_owner: 'Risk Sahibi',
    viewer: 'Görüntüleyici',
  }
  return roleNames[role] || role
}
