import { useEffect, useRef, useState, type PointerEvent } from 'react'

type SignaturePadProps = {
  label: string
  onChange: (value: string) => void
  value: string
}

export function SignaturePad({ label, onChange, value }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const isDrawingRef = useRef(false)
  const [isDrawing, setIsDrawing] = useState(false)
  const hasSignature = Boolean(value) || isDrawing

  useEffect(() => {
    if (!value && !isDrawingRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d')
      context?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    }
  }, [value])

  function getPoint(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) {
      return { x: 0, y: 0 }
    }

    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height

    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) {
      return
    }

    canvas.setPointerCapture(event.pointerId)
    const { x, y } = getPoint(event)
    context.strokeStyle = '#38bdf8'
    context.lineWidth = 2.2
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.beginPath()
    context.moveTo(x, y)
    isDrawingRef.current = true
    setIsDrawing(true)
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    if (!isDrawingRef.current) {
      return
    }

    const context = canvasRef.current?.getContext('2d')
    if (!context) {
      return
    }

    const { x, y } = getPoint(event)
    context.lineTo(x, y)
    context.stroke()
  }

  function finishStroke() {
    if (!isDrawingRef.current || !canvasRef.current) {
      return
    }

    isDrawingRef.current = false
    setIsDrawing(false)
    onChange(canvasRef.current.toDataURL('image/png'))
  }

  function clearSignature() {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (canvas && context) {
      context.clearRect(0, 0, canvas.width, canvas.height)
    }
    isDrawingRef.current = false
    setIsDrawing(false)
    onChange('')
  }

  return (
    <div className="block text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-slate-500">{label}</span>
        {hasSignature && (
          <button
            className="text-xs font-medium text-cyan-300 transition hover:text-white"
            type="button"
            onClick={clearSignature}
          >
            Limpiar firma
          </button>
        )}
      </div>
      <div className="relative mt-1 overflow-hidden rounded-md border border-slate-700 bg-slate-950">
        <canvas
          ref={canvasRef}
          aria-label={label}
          className="h-28 w-full cursor-crosshair touch-none"
          height={140}
          width={420}
          onPointerCancel={finishStroke}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
        />
        {!hasSignature && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-500">
            Firma aquí con el ratón o pantalla táctil
          </span>
        )}
      </div>
    </div>
  )
}
