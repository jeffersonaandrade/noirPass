'use client'

import { useState, useEffect } from 'react'
import { eventService } from '@/services/api'
import { devLogError } from '@/lib/get-api-error-message'

export const useTags = () => {
  const [tags, setTags] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const data = await eventService.getTags()
        if (!cancelled) {
          setTags(data)
          setError(null)
        }
      } catch (err) {
        devLogError('useTags', err)
        if (!cancelled) {
          setTags([])
          setError('Erro ao carregar tags')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  return { tags, loading, error }
}
