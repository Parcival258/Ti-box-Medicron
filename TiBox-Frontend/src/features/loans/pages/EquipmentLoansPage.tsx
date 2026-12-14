import { useState, type FormEvent } from 'react'
import { formatApiError } from '@/shared/utils/apiErrorMessage'
import type {
  CreateEquipmentLoanPayload,
  EquipmentLoan,
  LoanEquipment,
  RequestEquipmentLoanPayload,
  ReturnEquipmentLoanPayload,
} from '../types'
import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import type { ModuleState } from '@/shared/types/ui'
import { LoanApprovalModal } from '../components/LoanApprovalModal'
import { LoanListPanel } from '../components/LoanListPanel'
import { LoanRejectionModal } from '../components/LoanRejectionModal'
import { LoanRequestPanel } from '../components/LoanRequestPanel'
import { LoanReturnModal } from '../components/LoanReturnModal'
import {
  createInitialLoanForm,
  createLoanPayload,
  createLoanRequestPayload,
  createReturnLoanPayload,
} from '../utils/loanFormState'

type EquipmentLoansPageProps = {
  canCreate: boolean
  canRequest: boolean
  canReturn: boolean
  catalogs: EquipmentCatalogs | null
  loans: EquipmentLoan[]
  requestableEquipment: LoanEquipment[]
  status: ModuleState
  onCreateLoan: (payload: CreateEquipmentLoanPayload) => Promise<void>
  onRequestLoan: (payload: RequestEquipmentLoanPayload) => Promise<void>
  onApproveLoan: (loanId: string, equipmentId: string) => Promise<void>
  onRejectLoan: (loanId: string, reason: string) => Promise<void>
  onReturnLoan: (loanId: string, payload: ReturnEquipmentLoanPayload) => Promise<void>
}

export function EquipmentLoansPage({
  canCreate,
  canRequest,
  canReturn,
  catalogs,
  loans,
  requestableEquipment,
  status,
  onCreateLoan,
  onRequestLoan,
  onApproveLoan,
  onRejectLoan,
  onReturnLoan,
}: EquipmentLoansPageProps) {
  const [form, setForm] = useState(createInitialLoanForm)
  const [returningLoan, setReturningLoan] = useState<EquipmentLoan | null>(null)
  const [approvingLoan, setApprovingLoan] = useState<EquipmentLoan | null>(null)
  const [approvalEquipmentId, setApprovalEquipmentId] = useState('')
  const [rejectingLoan, setRejectingLoan] = useState<EquipmentLoan | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [returnNotes, setReturnNotes] = useState('')
  const [receivedSignatureImage, setReceivedSignatureImage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [panelError, setPanelError] = useState<string | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setIsSubmitting(true)
    setPanelError(null)

    try {
      await onCreateLoan(createLoanPayload(form))
      setForm(createInitialLoanForm())
    } catch (error) {
      setPanelError(formatApiError(error, 'No fue posible crear el préstamo.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleReturn(event: FormEvent) {
    event.preventDefault()

    if (!returningLoan) return

    setIsSubmitting(true)
    setModalError(null)

    try {
      await onReturnLoan(returningLoan.id, createReturnLoanPayload(returnNotes, receivedSignatureImage))
      setReturningLoan(null)
      setReturnNotes('')
      setReceivedSignatureImage('')
    } catch (error) {
      setModalError(formatApiError(error, 'No fue posible registrar la devolución.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleRequest(event: FormEvent) {
    event.preventDefault()
    setIsSubmitting(true)
    setPanelError(null)

    try {
      await onRequestLoan(createLoanRequestPayload(form))
      setForm((current) => ({
        ...current,
        estimatedReturnAt: '',
        notes: '',
        requestedItem: '',
      }))
    } catch (error) {
      setPanelError(formatApiError(error, 'No fue posible enviar la solicitud.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleApprove(event: FormEvent) {
    event.preventDefault()
    if (!approvingLoan || !approvalEquipmentId) return

    setIsSubmitting(true)
    setModalError(null)
    try {
      await onApproveLoan(approvingLoan.id, approvalEquipmentId)
      setApprovingLoan(null)
      setApprovalEquipmentId('')
    } catch (error) {
      setModalError(formatApiError(error, 'No fue posible aprobar la solicitud.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleReject(event: FormEvent) {
    event.preventDefault()
    if (!rejectingLoan) return

    setIsSubmitting(true)
    setModalError(null)
    try {
      await onRejectLoan(rejectingLoan.id, rejectionReason)
      setRejectingLoan(null)
      setRejectionReason('')
    } catch (error) {
      setModalError(formatApiError(error, 'No fue posible rechazar la solicitud.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="grid min-w-0 flex-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <LoanListPanel
        canCreate={canCreate}
        canReturn={canReturn}
        isSubmitting={isSubmitting}
        loans={loans}
        status={status}
        onApprove={(loan) => {
          setModalError(null)
          setApprovingLoan(loan)
        }}
        onReject={(loan) => {
          setModalError(null)
          setRejectingLoan(loan)
        }}
        onReturn={(loan) => {
          setModalError(null)
          setReturningLoan(loan)
        }}
      />

      <LoanRequestPanel
        canCreate={canCreate}
        canRequest={canRequest}
        catalogs={catalogs}
        errorMessage={panelError}
        form={form}
        isSubmitting={isSubmitting}
        requestableEquipment={requestableEquipment}
        setForm={setForm}
        onCreate={handleCreate}
        onRequest={handleRequest}
      />

      {returningLoan && (
        <LoanReturnModal
          errorMessage={modalError}
          isSubmitting={isSubmitting}
          loan={returningLoan}
          receivedSignatureImage={receivedSignatureImage}
          returnNotes={returnNotes}
          onClose={() => {
            setModalError(null)
            setReturningLoan(null)
          }}
          onReceivedSignatureImageChange={setReceivedSignatureImage}
          onReturnNotesChange={setReturnNotes}
          onSubmit={handleReturn}
        />
      )}

      {approvingLoan && (
        <LoanApprovalModal
          approvalEquipmentId={approvalEquipmentId}
          errorMessage={modalError}
          isSubmitting={isSubmitting}
          loan={approvingLoan}
          requestableEquipment={requestableEquipment}
          onApprovalEquipmentChange={setApprovalEquipmentId}
          onCancel={() => {
            setModalError(null)
            setApprovingLoan(null)
            setApprovalEquipmentId('')
          }}
          onSubmit={handleApprove}
        />
      )}

      {rejectingLoan && (
        <LoanRejectionModal
          errorMessage={modalError}
          isSubmitting={isSubmitting}
          loan={rejectingLoan}
          rejectionReason={rejectionReason}
          onCancel={() => {
            setModalError(null)
            setRejectingLoan(null)
          }}
          onRejectionReasonChange={setRejectionReason}
          onSubmit={handleReject}
        />
      )}
    </section>
  )
}
