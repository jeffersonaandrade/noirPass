'use client'

import React, { useState } from 'react'
import { QrCode } from 'lucide-react'
import dynamic from 'next/dynamic'
import { attendanceService } from '@/services/api'
import { BlurFade } from '@/components/ui/blur-fade'
import { MagicCard } from '@/components/ui/magic-card'

const QrScanner = dynamic(() => import('@/components/Tickets/QrScanner'), { ssr: false })

interface CheckinTicketResponse {
  owner?: { name?: string | null } | null
  ticket?: { owner?: { name?: string | null } | null } | null
}

interface EventCheckinSectionProps {
  eventId: string
  addNotification: (n: { title: string; message: string; type: 'success' | 'error' | 'info' }) => void
  onCheckinSuccess?: () => void
}

function extractHolderName(data: CheckinTicketResponse): string | null {
  return data.owner?.name || data.ticket?.owner?.name || null
}

const EventCheckinSection: React.FC<EventCheckinSectionProps> = ({
  eventId,
  addNotification,
  onCheckinSuccess,
}) => {
  const [ticketInput, setTicketInput] = useState('')
  const [checking, setChecking] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [lastHolderName, setLastHolderName] = useState<string | null>(null)

  const performCheckin = async (code: string, method: 'manual' | 'camera' = 'manual') => {
    if (!code || checking) return
    setChecking(true)
    try {
      const data = (await attendanceService.checkin(eventId, code, method)) as CheckinTicketResponse
      const holderName = extractHolderName(data)
      setLastHolderName(holderName)
      addNotification({
        title: 'Check-in realizado',
        message: holderName ? `${holderName} registrado com sucesso` : 'Participante registrado com sucesso',
        type: 'success',
      })
      setTicketInput('')
      setShowScanner(false)
      onCheckinSuccess?.()
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } }
      addNotification({
        title: 'Check-in falhou',
        message: e.response?.data?.error || 'Ingresso inválido ou já utilizado',
        type: 'error',
      })
    } finally {
      setChecking(false)
    }
  }

  return (
    <BlurFade delay={0.12} inView>
      <div id="checkin" className="scroll-mt-24">
      <MagicCard
        gradientFrom="#3b82f6"
        gradientTo="#2563eb"
        gradientOpacity={0.08}
        gradientSize={100}
        className="bg-bg-card border border-border-subtle rounded-card p-6 mb-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <QrCode className="h-5 w-5 text-[#3b82f6]" />
          <h2 className="text-heading-md font-semibold text-text-primary">Check-in</h2>
        </div>
        <p className="text-body-sm text-text-secondary mb-4">
          Escaneie o QR Code do participante ou digite o código do ingresso
        </p>

        {lastHolderName && (
          <div className="mb-4 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
            Ultimo check-in: <span className="font-semibold">{lastHolderName}</span>
          </div>
        )}

        {showScanner ? (
          <div className="mb-4">
            <QrScanner
              onScan={(decoded) => performCheckin(decoded, 'camera')}
              onClose={() => setShowScanner(false)}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowScanner(true)}
            className="mb-4 w-full sm:w-auto px-4 py-3 text-body-sm font-semibold bg-[#3b82f6]/20 text-[#3b82f6] rounded-lg hover:bg-[#3b82f6]/30 transition-colors"
          >
            Abrir câmera
          </button>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            performCheckin(ticketInput.trim(), 'manual')
          }}
          className="flex flex-col gap-3 sm:flex-row sm:flex-wrap"
        >
          <input
            type="text"
            value={ticketInput}
            onChange={(e) => setTicketInput(e.target.value)}
            placeholder="Código do ingresso"
            className="w-full sm:flex-1 sm:min-w-[200px] px-4 py-3 bg-bg-elevated border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
          <button
            type="submit"
            disabled={!ticketInput.trim() || checking}
            className="w-full sm:w-auto px-6 py-3 bg-[#3b82f6] hover:bg-[#2563eb] text-white font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {checking ? (
              <>
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Processando...
              </>
            ) : (
              <>Confirmar check-in</>
            )}
          </button>
        </form>
      </MagicCard>
      </div>
    </BlurFade>
  )
}

export default EventCheckinSection
