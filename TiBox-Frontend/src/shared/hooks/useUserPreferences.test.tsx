import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConfigurationPage } from '@/features/settings/pages/ConfigurationPage'
import { DashboardHeader } from '@/shared/ui/DashboardHeader'
import { useUserPreferences } from './useUserPreferences'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()

  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => {
      store.delete(key)
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
  }
}

describe('dashboard stats visibility preferences', () => {
  beforeEach(() => {
    const storage = createMemoryStorage()
    vi.stubGlobal('localStorage', storage)
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: storage,
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('persists showDashboardStats per user in localStorage', () => {
    const { result } = renderHook(() => useUserPreferences('user-1'))

    expect(result.current.preferences.showDashboardStats).toBe(true)

    act(() => {
      result.current.updatePreferences({ showDashboardStats: false })
    })

    expect(result.current.preferences.showDashboardStats).toBe(false)
    expect(JSON.parse(window.localStorage.getItem('inventory.preferences.user-1') ?? '{}')).toMatchObject({
      showDashboardStats: false,
    })

    const { result: restored } = renderHook(() => useUserPreferences('user-1'))
    expect(restored.current.preferences.showDashboardStats).toBe(false)
  })

  it('toggles showDashboardStats from ConfigurationPage switch', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useUserPreferences('user-2'))

    render(
      <ConfigurationPage
        notificationsCount={0}
        preferences={result.current.preferences}
        onChange={onChange}
        onClearNotifications={vi.fn()}
      />
    )

    const toggle = screen.getByRole('checkbox', { name: 'Mostrar estadísticas' })
    expect(toggle).toBeChecked()

    fireEvent.click(toggle)
    expect(onChange).toHaveBeenCalledWith({ showDashboardStats: false })
  })

  it('renders and triggers the quick stats toggle button in DashboardHeader', () => {
    const onToggleStats = vi.fn()

    const { rerender } = render(
      <DashboardHeader
        activeView="inventory"
        notifications={[]}
        notificationsEnabled={false}
        showStats={true}
        status="ready"
        unreadNotifications={0}
        onClearNotifications={vi.fn()}
        onMarkNotificationsRead={vi.fn()}
        onToggleStats={onToggleStats}
      />
    )

    const hideButton = screen.getByRole('button', { name: 'Ocultar estadísticas' })
    expect(hideButton).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(hideButton)
    expect(onToggleStats).toHaveBeenCalledTimes(1)

    rerender(
      <DashboardHeader
        activeView="inventory"
        notifications={[]}
        notificationsEnabled={false}
        showStats={false}
        status="ready"
        unreadNotifications={0}
        onClearNotifications={vi.fn()}
        onMarkNotificationsRead={vi.fn()}
        onToggleStats={onToggleStats}
      />
    )

    const showButton = screen.getByRole('button', { name: 'Mostrar estadísticas' })
    expect(showButton).toHaveAttribute('aria-pressed', 'false')
  })

  it('syncs reduceMotion preference with document data-motion attribute', () => {
    const { result } = renderHook(() => useUserPreferences('user-3'))

    expect(document.documentElement.dataset.motion).toBe('full')

    act(() => {
      result.current.updatePreferences({ reduceMotion: true })
    })

    expect(document.documentElement.dataset.motion).toBe('reduced')
  })
})
