'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, X } from 'lucide-react'

interface QrScannerProps {
  onScan: (code: string) => void
  onClose?: () => void
}

function getQrBoxSize() {
  if (typeof window === 'undefined') return 250
  return Math.min(280, Math.floor(window.innerWidth * 0.72))
}

const QrScanner: React.FC<QrScannerProps> = ({ onScan, onClose }) => {
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const onScanRef = useRef(onScan)

  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  const handleScan = useCallback((decodedText: string) => {
    onScanRef.current(decodedText)
  }, [])

  useEffect(() => {
    let mounted = true

    const startScanner = async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode')
        const scanner = new Html5Qrcode('qr-scanner-region')
        scannerRef.current = scanner
        const qrbox = getQrBoxSize()

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: qrbox, height: qrbox } },
          (decodedText) => {
            handleScan(decodedText)
            scanner.stop().catch(() => {})
          },
          () => {}
        )
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Não foi possível acessar a câmera')
        }
      }
    }

    startScanner()

    return () => {
      mounted = false
      scannerRef.current?.stop().catch(() => {})
      scannerRef.current?.clear()
    }
  }, [handleScan])

  return (
    <div className="relative overflow-hidden rounded-xl border border-border-subtle bg-bg-elevated">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="absolute top-2 right-2 z-10 rounded-full bg-black/60 p-2.5 text-white hover:bg-black/80"
          aria-label="Fechar câmera"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      <div id="qr-scanner-region" className="w-full min-h-[min(60vh,420px)] [&_video]:object-cover" />
      {error && (
        <div className="flex items-center justify-center gap-2 p-4 text-center text-body-sm text-red-400">
          <Camera className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <p className="border-t border-border-subtle px-4 py-3 text-center text-xs text-text-muted">
        Aponte a câmera para o QR Code do ingresso
      </p>
    </div>
  )
}

export default QrScanner
