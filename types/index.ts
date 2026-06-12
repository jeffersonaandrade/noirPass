export interface User {
  id: string
  name: string
  email: string
  avatar?: string
  role: 'CLIENT' | 'PRODUCER' | 'ADMIN'
  isActive?: boolean
  telefone?: string
  data_nascimento?: string
  cidade?: string
  bio?: string
  avatar_url?: string
  links?: { label: string; url: string }[]
  created_at: string
  updated_at: string
}

export interface ReviewsDistribution {
  1: number
  2: number
  3: number
  4: number
  5: number
}

export interface Event {
  id: string
  title: string
  description: string
  image?: string
  date: string
  time: string
  location: string
  address: string
  category: EventCategory
  price?: number
  capacity?: number
  producer_id: string
  producer?: User
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  created_at: string
  updated_at: string
  attendees?: string[]
  attendees_count?: number
  checked_in_count?: number
  favorites?: string[]
  favorites_count?: number
  comments?: Comment[]
  comments_count?: number
  vip_list?: string[]
  tags?: string[]
  reviews_avg?: number
  reviews_count?: number
  reviews_distribution?: ReviewsDistribution
}

export interface Review {
  id: string
  rating: number
  content: string | null
  user_id: string
  user: User
  event_id: string
  created_at: string
  updated_at: string
}

export interface Comment {
  id: string
  content: string
  user_id: string
  user: User
  event_id: string
  created_at: string
  updated_at: string
}

export interface Attendance {
  id: string
  user_id: string
  user: User
  event_id: string
  status: 'CONFIRMED' | 'INTERESTED'
  ticket_code?: string | null
  checked_in?: boolean
  created_at: string
  updated_at: string
}

export type EventCategory =
  | 'arte'
  | 'cinema'
  | 'design'
  | 'esportes'
  | 'gastronomia'
  | 'musica'
  | 'negocios'
  | 'tecnologia'

export interface UpdateUserData {
  name?: string
  email?: string
  telefone?: string
  dataNascimento?: string
  cidade?: string
}

export interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  register: (userData: RegisterData) => Promise<void>
  updateUser: (data: UpdateUserData) => Promise<void>
  refreshUser: () => Promise<void>
  logout: () => void
  loading: boolean
}

export interface RegisterData {
  name: string
  email: string
  password: string
  role: 'CLIENT' | 'PRODUCER'
  telefone?: string
  dataNascimento?: string
  cidade?: string
}

export interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  read: boolean
  createdAt: string
}

export interface FilterOptions {
  category?: EventCategory
  location?: string
  dateFrom?: string
  dateTo?: string
  priceMin?: number
  priceMax?: number
  search?: string
  tags?: string
}
