import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setUnauthorizedHandler } from '@/shared/services/api'
import { getCurrentUser, login, logout } from '../services/authService'
import { useSession } from './useSession'

let registeredUnauthorizedHandler: (() => void) | null = null

vi.mock('@/shared/services/api', () => ({
  setUnauthorizedHandler: vi.fn((handler: (() => void) | null) => {
    registeredUnauthorizedHandler = handler
  }),
}))

vi.mock('../services/authService', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

const user = {
  id: 'user-1',
  email: 'user@example.com',
  name: 'Usuario',
  permissions: [],
  role: null,
}

describe('useSession', () => {
  beforeEach(() => {
    registeredUnauthorizedHandler = null
    vi.mocked(setUnauthorizedHandler).mockClear()
    vi.mocked(getCurrentUser).mockReset()
    vi.mocked(login).mockReset()
    vi.mocked(logout).mockReset()
  })

  it('restores an authenticated session', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ user })
    const { result } = renderHook(() => useSession())

    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current.user).toEqual(user)
  })

  it('reports invalid credentials and returns to guest state', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue(new Error('unauthorized'))
    vi.mocked(login).mockRejectedValue(new Error('unauthorized'))
    const { result } = renderHook(() => useSession())

    await waitFor(() => expect(result.current.status).toBe('guest'))
    await act(() => result.current.signIn('user@example.com', 'bad-password'))

    expect(result.current.loginError).toBe('Credenciales invalidas o backend no disponible.')
    expect(result.current.status).toBe('guest')
  })

  it('clears session when an expired session triggers unauthorized handler', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ user })
    const { result } = renderHook(() => useSession())

    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    act(() => registeredUnauthorizedHandler?.())

    expect(result.current.status).toBe('guest')
    expect(result.current.user).toBeNull()
    expect(result.current.loginError).toBe('Tu sesión expiró. Inicia sesión de nuevo.')
  })
})
