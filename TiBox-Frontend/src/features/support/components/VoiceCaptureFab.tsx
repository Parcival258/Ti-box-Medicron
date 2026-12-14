import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import { useEffect, useState } from 'react'
import { getSupportCategories } from '../services/supportService'
import type { SupportCategory, SupportTicket } from '../types'
import { VoiceTicketModal } from './VoiceTicketModal'

type VoiceCaptureFabProps = {
  catalogs: EquipmentCatalogs | null
  onTicketCreated: (message: string, ticket?: SupportTicket) => void
}

export function VoiceCaptureFab({ catalogs, onTicketCreated }: VoiceCaptureFabProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [categories, setCategories] = useState<SupportCategory[]>([])

  useEffect(() => {
    if (!isOpen || categories.length > 0) return
    void getSupportCategories().then(setCategories).catch(() => {})
  }, [isOpen, categories.length])

  return (
    <>
      <button
        aria-label="Registrar caso de soporte por voz"
        className="voice-capture-fab fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-cyan-400/50 bg-cyan-500 px-4 py-3 text-xs font-semibold text-slate-950 shadow-xl shadow-cyan-950/40 transition hover:bg-cyan-400"
        title="Registrar caso por nota de voz"
        type="button"
        onClick={() => setIsOpen(true)}
      >
        <span aria-hidden="true">🎙️</span>
        <span className="hidden sm:inline">Caso por voz</span>
      </button>

      <VoiceTicketModal
        catalogs={catalogs}
        categories={categories}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onCompleted={onTicketCreated}
      />
    </>
  )
}
