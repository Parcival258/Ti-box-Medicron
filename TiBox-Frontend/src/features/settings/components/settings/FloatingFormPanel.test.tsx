import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FloatingFormPanel } from './FloatingFormPanel'

describe('FloatingFormPanel', () => {
  afterEach(() => {
    cleanup()
    document.body.style.overflow = ''
  })

  it('portals dialog to document.body outside animated wrappers, locks body scroll, and handles close actions', () => {
    const onClose = vi.fn()
    document.body.style.overflow = 'auto'

    const { container, unmount } = render(
      <div className="app-view-transition">
        <FloatingFormPanel title="Nueva ubicacion" onClose={onClose}>
          <p>Contenido del formulario</p>
        </FloatingFormPanel>
      </div>
    )

    const wrapper = container.querySelector('.app-view-transition')
    const dialog = screen.getByRole('dialog', { name: 'Nueva ubicacion' })

    expect(wrapper).not.toBeNull()
    expect(wrapper!.contains(dialog)).toBe(false)
    expect(dialog.parentElement).toBe(document.body)
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.click(dialog)
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar formulario' }))
    expect(onClose).toHaveBeenCalledTimes(2)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(3)

    unmount()
    expect(document.body.style.overflow).toBe('auto')
  })
})
