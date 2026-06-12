import { notFound } from 'next/navigation'
import { EventService } from '@/services/event.service'
import EventDetailsPage from '@/components/pages/EventDetailsPage'

const eventService = new EventService()

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // HTTP 404 real para evento inexistente (SEO/cache); o client continua
  // buscando os dados ricos via API depois da hidratação.
  let event: unknown
  try {
    event = await eventService.findEventById(id)
  } catch (err) {
    // 22P02 = id que nem é UUID válido — semanticamente 404, não erro de servidor.
    if ((err as { code?: string })?.code === '22P02') notFound()
    throw err
  }
  if (!event) notFound()

  return <EventDetailsPage />
}
