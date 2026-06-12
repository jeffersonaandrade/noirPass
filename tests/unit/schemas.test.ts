import { describe, expect, it } from 'vitest'
import { createOrderSchema } from '@/schemas/order.schema'
import { createEventSchema, eventQuerySchema } from '@/schemas/event.schema'
import { createUserSchema, loginSchema, updateUserSchema } from '@/schemas/user.schema'

const UUID = '123e4567-e89b-42d3-a456-426614174000'

describe('createOrderSchema', () => {
  it('aceita pedido válido', () => {
    const result = createOrderSchema.safeParse({
      event_id: UUID,
      items: [{ ticket_type_id: UUID, quantity: 2 }],
    })
    expect(result.success).toBe(true)
  })

  it('rejeita pedido sem itens', () => {
    const result = createOrderSchema.safeParse({ event_id: UUID, items: [] })
    expect(result.success).toBe(false)
  })

  it('rejeita quantidade acima do máximo (10)', () => {
    const result = createOrderSchema.safeParse({
      event_id: UUID,
      items: [{ ticket_type_id: UUID, quantity: 11 }],
    })
    expect(result.success).toBe(false)
  })

  it('rejeita quantidade zero ou fracionada', () => {
    expect(
      createOrderSchema.safeParse({ event_id: UUID, items: [{ ticket_type_id: UUID, quantity: 0 }] }).success
    ).toBe(false)
    expect(
      createOrderSchema.safeParse({ event_id: UUID, items: [{ ticket_type_id: UUID, quantity: 1.5 }] }).success
    ).toBe(false)
  })

  it('rejeita event_id que não é UUID', () => {
    const result = createOrderSchema.safeParse({
      event_id: 'abc',
      items: [{ ticket_type_id: UUID, quantity: 1 }],
    })
    expect(result.success).toBe(false)
  })
})

describe('createEventSchema', () => {
  const validEvent = {
    title: 'Festival de Inverno',
    description: 'Um festival com muitas atrações.',
    category: 'music',
    date: '2026-07-20T21:00:00Z',
    location: 'Arena Central',
    address: 'Rua das Flores, 123 - Centro',
  }

  it('aceita evento válido e aplica defaults', () => {
    const result = createEventSchema.safeParse(validEvent)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.valor).toBe(0)
      expect(result.data.tags).toEqual([])
      expect(result.data.vipList).toEqual([])
    }
  })

  it('rejeita data fora do formato ISO datetime', () => {
    const result = createEventSchema.safeParse({ ...validEvent, date: '20/07/2026' })
    expect(result.success).toBe(false)
  })

  it('rejeita valor negativo', () => {
    const result = createEventSchema.safeParse({ ...validEvent, valor: -10 })
    expect(result.success).toBe(false)
  })

  it('rejeita email inválido na lista VIP', () => {
    const result = createEventSchema.safeParse({ ...validEvent, vipList: ['nao-eh-email'] })
    expect(result.success).toBe(false)
  })
})

describe('eventQuerySchema', () => {
  it('converte tags CSV em array', () => {
    const result = eventQuerySchema.parse({ tags: 'rock, pop , ' })
    expect(result.tags).toEqual(['rock', 'pop'])
  })

  it('converte approved string para boolean', () => {
    expect(eventQuerySchema.parse({ approved: 'true' }).approved).toBe(true)
    expect(eventQuerySchema.parse({ approved: 'false' }).approved).toBe(false)
  })

  it('converte page/limit string para número com clamp mínimo de 1', () => {
    const result = eventQuerySchema.parse({ page: '3', limit: '50' })
    expect(result.page).toBe(3)
    expect(result.limit).toBe(50)
  })

  it('não aceita page/limit negativos ou zero', () => {
    const result = eventQuerySchema.parse({ page: '-5', limit: '0' })
    expect(result.page).toBe(1)
    expect(result.limit).toBeGreaterThanOrEqual(1)
  })

  it('limita limit a 100', () => {
    expect(eventQuerySchema.parse({ limit: '9999' }).limit).toBe(100)
  })
})

describe('createUserSchema', () => {
  const validUser = {
    name: 'Maria',
    email: 'maria@exemplo.com',
    password: 'senha-segura',
  }

  it('aceita usuário válido', () => {
    expect(createUserSchema.safeParse(validUser).success).toBe(true)
  })

  it('rejeita senha curta', () => {
    expect(createUserSchema.safeParse({ ...validUser, password: '12345' }).success).toBe(false)
  })

  it('rejeita email inválido', () => {
    expect(createUserSchema.safeParse({ ...validUser, email: 'invalido' }).success).toBe(false)
  })

  it('valida formato de dataNascimento', () => {
    expect(createUserSchema.safeParse({ ...validUser, dataNascimento: '1990-05-20' }).success).toBe(true)
    expect(createUserSchema.safeParse({ ...validUser, dataNascimento: '20/05/1990' }).success).toBe(false)
  })
})

describe('loginSchema', () => {
  it('exige email válido e senha não vazia', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true)
    expect(loginSchema.safeParse({ email: 'a@b.com', password: '' }).success).toBe(false)
    expect(loginSchema.safeParse({ email: 'nope', password: 'x' }).success).toBe(false)
  })
})

describe('updateUserSchema', () => {
  it('aceita atualização parcial', () => {
    expect(updateUserSchema.safeParse({ bio: 'Olá!' }).success).toBe(true)
    expect(updateUserSchema.safeParse({}).success).toBe(true)
  })

  it('rejeita avatar_url que não é URL', () => {
    expect(updateUserSchema.safeParse({ avatar_url: 'not-a-url' }).success).toBe(false)
  })

  it('rejeita bio acima de 2000 caracteres', () => {
    expect(updateUserSchema.safeParse({ bio: 'x'.repeat(2001) }).success).toBe(false)
  })
})
