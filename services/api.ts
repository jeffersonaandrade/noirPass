'use client'

import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    }
    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const requestUrl = error.config?.url || ''
      const pathname = window.location.pathname
      const isAuthRequest =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register')
      const isAuthPage = pathname === '/login' || pathname === '/register'

      if (!isAuthRequest && !isAuthPage) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export interface ApiResponse<T> {
  data: T
  message?: string
}

export interface PaginatedResponse<T> {
  events: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface UsersResponse {
  users: ApiUser[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
  telefone?: string
  dataNascimento?: string
  cidade?: string
}

export interface ApiUser {
  id: string
  name: string
  email: string
  role: 'CLIENT' | 'PRODUCER' | 'ADMIN'
  telefone?: string
  data_nascimento?: string
  cidade?: string
  avatar_url?: string
  bio?: string
  links?: { label: string; url: string }[]
  created_at: string
  updated_at: string
}

export interface AuthResponse {
  user: ApiUser
  token: string
}

export interface UpdateUserRequest {
  name?: string
  email?: string
  telefone?: string
  dataNascimento?: string
  cidade?: string
  bio?: string
  avatar_url?: string
  links?: { label: string; url: string }[]
}

export interface ApiEvent {
  id: string
  title: string
  description: string
  image_url?: string
  date: string
  location: string
  address?: string
  category: string
  approved: boolean
  valor?: number
  price?: number
  created_at: string
  updated_at: string
  created_by_id: string
  created_by?: {
    id: string
    name: string
    email: string
  }
  attendances_count: number
  checked_in_count?: number
  favorites_count: number
  comments_count: number
  vip_list?: string[]
  tags?: string[]
  reviews_avg?: number
  reviews_count?: number
  reviews_distribution?: { 1: number; 2: number; 3: number; 4: number; 5: number }
}

export interface CreateEventRequest {
  title: string
  description: string
  image?: string
  date: string
  time: string
  location: string
  address: string
  category: string
  price?: number
  valor?: number
  capacity?: number
  vip_list?: string[]
  tags?: string[]
}

export interface Comment {
  id: string
  content: string
  user_id: string
  user: {
    id: string
    name: string
    email: string
  }
  event_id: string
  created_at: string
  updated_at: string
}

export interface CreateCommentRequest {
  content: string
}

export interface ApiReview {
  id: string
  rating: number
  content: string | null
  user_id: string
  user: { id: string; name: string; email: string }
  event_id: string
  created_at: string
  updated_at: string
}

export interface CreateReviewRequest {
  rating: number
  content?: string
}

export const reviewService = {
  createReview: async (eventId: string, data: CreateReviewRequest): Promise<ApiReview> => {
    const response = await api.post(`/reviews/events/${eventId}/review`, data)
    return response.data
  },
  updateReview: async (id: string, data: { rating?: number; content?: string }): Promise<ApiReview> => {
    const response = await api.put(`/reviews/${id}`, data)
    return response.data
  },
  deleteReview: async (id: string): Promise<void> => {
    await api.delete(`/reviews/${id}`)
  },
  getEventReviews: async (eventId: string, page = 1, limit = 10) => {
    const response = await api.get(`/reviews/events/${eventId}/reviews`, { params: { page, limit } })
    return response.data
  },
  getEventReviewsAggregation: async (eventId: string) => {
    const response = await api.get(`/reviews/events/${eventId}/reviews/aggregation`)
    return response.data
  },
  getUserReviews: async (page = 1, limit = 10) => {
    const response = await api.get('/reviews', { params: { page, limit } })
    return response.data
  },
}

export const authService = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', data)
    return response.data
  },
  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await api.post('/auth/register', data)
    return response.data
  },
  requestPasswordReset: async (email: string): Promise<{ message: string }> => {
    const response = await api.post('/auth/forgot-password', { email })
    return response.data
  },
}

export const eventService = {
  getEvents: async (params?: {
    page?: number
    limit?: number
    category?: string
    tags?: string
    search?: string
    location?: string
    created_by?: string
    approved?: boolean
  }): Promise<PaginatedResponse<ApiEvent>> => {
    const filteredParams: Record<string, unknown> = {}
    if (params?.page) filteredParams.page = params.page
    if (params?.limit) filteredParams.limit = params.limit
    if (params?.category) filteredParams.category = params.category
    if (params?.tags) filteredParams.tags = params.tags
    if (params?.search) filteredParams.search = params.search
    if (params?.location) filteredParams.location = params.location
    if (params?.created_by) filteredParams.created_by = params.created_by
    if (params?.approved !== undefined) filteredParams.approved = params.approved
    const response = await api.get('/events', { params: filteredParams })
    return response.data
  },
  getTags: async (): Promise<string[]> => {
    const response = await api.get<{ tags: string[] }>('/events/tags')
    return response.data.tags || []
  },
  getEvent: async (id: string): Promise<ApiEvent> => {
    const response = await api.get(`/events/${id}`)
    return response.data
  },
  createEvent: async (data: CreateEventRequest): Promise<ApiEvent> => {
    const payload = { ...data, valor: data.valor ?? data.price }
    const response = await api.post('/events', payload)
    return response.data
  },
  updateEvent: async (id: string, data: Partial<CreateEventRequest>): Promise<ApiEvent> => {
    const payload = { ...data, valor: data.valor ?? data.price }
    const response = await api.put(`/events/${id}`, payload)
    return response.data
  },
  deleteEvent: async (id: string): Promise<void> => {
    await api.delete(`/events/${id}`)
  },
  approveEvent: async (id: string): Promise<ApiEvent> => {
    const response = await api.post(`/events/${id}/approve`)
    return response.data
  },
  rejectEvent: async (id: string): Promise<ApiEvent> => {
    const response = await api.post(`/events/${id}/reject`)
    return response.data
  },
  getEventSales: async (eventId: string): Promise<{
    summary: {
      paid_orders_count: number
      total_revenue_cents: number
      tickets_issued: number
      checkins_count: number
    }
  }> => {
    const response = await api.get(`/events/${eventId}/sales`)
    return response.data
  },
}

export interface ApiAttendance {
  id: string
  user_id: string
  user: {
    id: string
    name: string
    email: string
  }
  event_id: string
  status: 'CONFIRMED' | 'INTERESTED'
  ticket_code?: string | null
  checked_in?: boolean
  created_at: string
  updated_at: string
}

export interface ApiWalletAttendance extends ApiAttendance {
  event?: {
    id: string
    title: string
    date: string
    image_url?: string | null
    location?: string
    address?: string | null
  }
}

export const attendanceService = {
  attendEvent: async (eventId: string): Promise<ApiAttendance> => {
    const response = await api.post(`/attendances/events/${eventId}/attend`, { status: 'INTERESTED' })
    return response.data
  },
  removeAttendance: async (id: string): Promise<void> => {
    await api.delete(`/attendances/${id}`)
  },
  getUserAttendances: async (): Promise<ApiAttendance[]> => {
    const response = await api.get('/attendances')
    const data = response.data as { attendances?: ApiAttendance[] } | ApiAttendance[]
    return Array.isArray(data) ? data : (data.attendances || [])
  },
  getWalletAttendances: async (page = 1, limit = 100): Promise<{ attendances: ApiWalletAttendance[] }> => {
    const response = await api.get('/attendances', { params: { page, limit } })
    const data = response.data as { attendances: ApiWalletAttendance[] }
    return { attendances: data.attendances || [] }
  },
  getUserEventAttendances: async (userId: string, eventId: string): Promise<ApiAttendance[]> => {
    const response = await api.get(`/attendances/user/${userId}/event/${eventId}`)
    return response.data
  },
  getEventAttendances: async (eventId: string): Promise<ApiAttendance[]> => {
    const response = await api.get(`/attendances/events/${eventId}/attendances`)
    return response.data
  },
  checkin: async (eventId: string, ticketCode: string, method: 'manual' | 'camera' = 'manual') => {
    const response = await api.post(`/events/${eventId}/checkin`, { ticket_code: ticketCode, method })
    return response.data
  },
  getUserAttendanceForEvent: async (eventId: string): Promise<ApiAttendance | null> => {
    try {
      const response = await api.get(`/attendances/events/${eventId}/user-attendance`)
      return response.data
    } catch (error: unknown) {
      const axiosErr = error as { response?: { status?: number } }
      if (axiosErr.response?.status === 404) return null
      throw error
    }
  },
}

export interface ApiTicket {
  id: string
  code: string
  status: 'valid' | 'used' | 'cancelled'
  event_id: string
  owner_user_id: string
  ticket_type_id: string
  order_id: string
  checked_in_at?: string | null
  created_at: string
  event?: {
    id: string
    title: string
    date: string
    image_url?: string | null
    location?: string
    address?: string | null
  }
  ticket_type?: {
    id: string
    name: string
    price_cents: number
  }
}

export interface ApiTicketType {
  id: string
  event_id: string
  name: string
  price_cents: number
  quantity_total: number
  quantity_sold: number
  is_active: boolean
}

export interface ApiOrder {
  id: string
  user_id: string
  event_id: string
  status: 'pending' | 'paid' | 'refunded' | 'cancelled'
  total_cents: number
  payment_provider?: string | null
  payment_external_id?: string | null
  created_at?: string
  updated_at?: string
  paid_at?: string | null
  event?: {
    id: string
    title: string
    date: string
    image_url?: string | null
    location?: string
    address?: string | null
  }
  order_items?: Array<{
    id: string
    ticket_type_id: string
    quantity: number
    unit_price_cents: number
    ticket_type?: ApiTicketType
  }>
}

export interface AdminUserSummary {
  id: string
  name: string
  email: string
}

export interface AdminEventSummary {
  id: string
  title: string
  date: string
  location?: string
  address?: string | null
}

export interface AdminOrder extends Omit<ApiOrder, 'event'> {
  user?: AdminUserSummary | null
  event?: AdminEventSummary | null
  tickets?: Array<{
    id: string
    code: string
    status: 'valid' | 'used' | 'cancelled'
    checked_in_at?: string | null
    created_at?: string
  }>
}

export interface AdminTicket extends Omit<ApiTicket, 'event' | 'ticket_type'> {
  owner?: AdminUserSummary | null
  event?: AdminEventSummary | null
  ticket_type?: {
    id: string
    name: string
    price_cents?: number
  } | null
  order?: {
    id: string
    status: ApiOrder['status']
    total_cents: number
    payment_provider?: string | null
    payment_external_id?: string | null
  } | null
}

export interface AdminPayment extends Omit<ApiOrder, 'event'> {
  user?: AdminUserSummary | null
  event?: AdminEventSummary | null
  webhook_event?: {
    id: string
    provider: string
    external_id: string
    status: 'processed' | 'failed'
    created_at: string
  } | null
}

export interface AdminCheckinLog {
  id: string
  ticket_id: string
  event_id: string
  scanned_by_user_id: string
  scanned_at: string
  method: 'manual' | 'camera'
  event?: AdminEventSummary | null
  scanned_by?: AdminUserSummary | null
  ticket?: AdminTicket | null
}

export interface AdminListResponse<T> {
  pagination: { page: number; limit: number; total: number; totalPages: number }
  orders?: T[]
  tickets?: T[]
  payments?: T[]
  checkins?: T[]
}

export interface ProducerSalesSummary {
  total_orders: number
  paid_orders: number
  pending_orders: number
  cancelled_orders: number
  total_revenue_cents: number
  tickets_issued: number
  checkins_count: number
}

export interface ProducerSaleOrder extends AdminOrder {
  user?: AdminUserSummary | null
}

export interface ProducerLotSales {
  ticket_type_id: string
  name: string
  tickets_issued: number
  tickets_used: number
  revenue_cents: number
}

export interface ProducerParticipantsSummary {
  total_tickets: number
  valid_tickets: number
  checked_in: number
  pending_checkin: number
  cancelled_tickets: number
}

export interface ProducerParticipant extends AdminTicket {
  owner?: AdminUserSummary | null
}

export const ticketTypeService = {
  getByEvent: async (eventId: string, options?: { all?: boolean }): Promise<ApiTicketType[]> => {
    const response = await api.get(`/events/${eventId}/ticket-types`, {
      params: options?.all ? { all: '1' } : undefined,
    })
    return response.data
  },
  create: async (eventId: string, data: { name: string; price_cents: number; quantity_total: number }): Promise<ApiTicketType> => {
    const response = await api.post(`/events/${eventId}/ticket-types`, data)
    return response.data
  },
  update: async (
    ticketTypeId: string,
    data: Partial<{ name: string; price_cents: number; quantity_total: number; is_active: boolean }>
  ): Promise<ApiTicketType> => {
    const response = await api.patch(`/ticket-types/${ticketTypeId}`, data)
    return response.data
  },
}

export const orderService = {
  list: async (page = 1, limit = 20): Promise<{
    orders: ApiOrder[]
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }> => {
    const response = await api.get('/orders', { params: { page, limit } })
    return response.data
  },
  create: async (data: { event_id: string; items: Array<{ ticket_type_id: string; quantity: number }> }): Promise<ApiOrder> => {
    const response = await api.post('/orders', data)
    return response.data
  },
  confirmFree: async (orderId: string): Promise<{ order: ApiOrder; tickets: ApiTicket[] }> => {
    const response = await api.post(`/orders/${orderId}/confirm-free`)
    return response.data
  },
  pay: async (orderId: string, method: 'pix' | 'card' = 'pix'): Promise<{
    payment_url?: string
    pix_qr_code?: string
    pix_copy_paste?: string
    order: ApiOrder
  }> => {
    const response = await api.post(`/orders/${orderId}/pay`, { method })
    return response.data
  },
  get: async (orderId: string): Promise<ApiOrder & { tickets?: ApiTicket[] }> => {
    const response = await api.get(`/orders/${orderId}`)
    return response.data
  },
}

export const adminService = {
  getOrders: async (params?: { q?: string; page?: number; limit?: number }): Promise<{
    orders: AdminOrder[]
    pagination: AdminListResponse<AdminOrder>['pagination']
  }> => {
    const response = await api.get('/admin/orders', { params })
    return response.data
  },
  getOrderEvents: async (orderId: string): Promise<{
    order_id: string
    events: import('@/lib/order-event-types').OrderEventRecord[]
  }> => {
    const response = await api.get(`/orders/${orderId}/events`)
    return response.data
  },
  getTickets: async (params?: { q?: string; page?: number; limit?: number }): Promise<{
    tickets: AdminTicket[]
    pagination: AdminListResponse<AdminTicket>['pagination']
  }> => {
    const response = await api.get('/admin/tickets', { params })
    return response.data
  },
  getPayments: async (params?: { q?: string; page?: number; limit?: number }): Promise<{
    payments: AdminPayment[]
    pagination: AdminListResponse<AdminPayment>['pagination']
  }> => {
    const response = await api.get('/admin/payments', { params })
    return response.data
  },
  getCheckins: async (params?: { q?: string; page?: number; limit?: number }): Promise<{
    checkins: AdminCheckinLog[]
    pagination: AdminListResponse<AdminCheckinLog>['pagination']
  }> => {
    const response = await api.get('/admin/checkins', { params })
    return response.data
  },
}

export const producerOperationsService = {
  getSales: async (params?: { q?: string; event_id?: string; page?: number; limit?: number }): Promise<{
    summary: ProducerSalesSummary
    orders: ProducerSaleOrder[]
    lots: ProducerLotSales[]
    events: Array<{ id: string; title: string; date?: string; location?: string }>
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }> => {
    const response = await api.get('/producer/sales', { params })
    return response.data
  },
  getParticipants: async (params?: { q?: string; event_id?: string; page?: number; limit?: number }): Promise<{
    summary: ProducerParticipantsSummary
    participants: ProducerParticipant[]
    events: Array<{ id: string; title: string; date?: string; location?: string }>
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }> => {
    const response = await api.get('/producer/participants', { params })
    return response.data
  },
}

export const ticketService = {
  getWallet: async (page = 1, limit = 50): Promise<{ tickets: ApiTicket[]; total: number }> => {
    const response = await api.get('/tickets', { params: { page, limit } })
    return response.data
  },
  getByCode: async (code: string): Promise<ApiTicket> => {
    const response = await api.get(`/tickets/${code}`)
    return response.data
  },
}

export const favoriteService = {
  addFavorite: async (eventId: string): Promise<void> => {
    await api.post(`/favorites/events/${eventId}/favorite`)
  },
  removeFavorite: async (eventId: string): Promise<void> => {
    await api.delete(`/favorites/events/${eventId}/favorite`)
  },
  getUserFavorites: async (): Promise<ApiEvent[]> => {
    const response = await api.get('/favorites')
    return response.data
  },
  getEventFavorites: async (eventId: string): Promise<unknown[]> => {
    const response = await api.get(`/favorites/events/${eventId}/favorites`)
    return response.data
  },
}

export const commentService = {
  createComment: async (eventId: string, data: CreateCommentRequest): Promise<Comment> => {
    const response = await api.post(`/comments/events/${eventId}/comment`, data)
    return response.data
  },
  deleteComment: async (id: string): Promise<void> => {
    await api.delete(`/comments/${id}`)
  },
  getEventComments: async (eventId: string): Promise<Comment[]> => {
    const response = await api.get(`/comments/events/${eventId}/comments`)
    return response.data
  },
  getUserComments: async (): Promise<Comment[]> => {
    const response = await api.get('/comments')
    return response.data
  },
}

export interface ApiProducerProfile {
  id: string
  name: string
  role: string
  cidade?: string
  bio?: string
  avatar_url?: string
  links: { label: string; url: string }[]
  created_at: string
}

export const producerService = {
  getProfile: async (id: string): Promise<ApiProducerProfile> => {
    const response = await api.get(`/producers/${id}`)
    return response.data
  },
}

export const userService = {
  getUsers: async (params?: { page?: number; limit?: number }): Promise<UsersResponse> => {
    const response = await api.get('/users', { params })
    return response.data
  },
  getUser: async (id: string): Promise<ApiUser> => {
    const response = await api.get(`/users/${id}`)
    return response.data
  },
  updateUser: async (id: string, data: UpdateUserRequest): Promise<ApiUser> => {
    const response = await api.put(`/users/${id}`, data)
    return response.data
  },
  deleteUser: async (id: string): Promise<void> => {
    await api.delete(`/users/${id}`)
  },
  updateUserRole: async (id: string, role: 'CLIENT' | 'PRODUCER'): Promise<ApiUser> => {
    const response = await api.patch(`/users/${id}/role`, { role })
    return response.data
  },
}

export default api
