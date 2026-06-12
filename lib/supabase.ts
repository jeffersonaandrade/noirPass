import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { getEnv } from './env'

// Tipos do banco são definidos abaixo
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          name: string
          email: string
          password: string
          role: 'CLIENT' | 'PRODUCER' | 'ADMIN'
          telefone: string | null
          data_nascimento: string | null
          cidade: string | null
          bio: string | null
          avatar_url: string | null
          links: { label: string; url: string }[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          email: string
          password: string
          role?: 'CLIENT' | 'PRODUCER' | 'ADMIN'
          telefone?: string | null
          data_nascimento?: string | null
          cidade?: string | null
          bio?: string | null
          avatar_url?: string | null
          links?: { label: string; url: string }[] | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          email?: string
          password?: string
          role?: 'CLIENT' | 'PRODUCER' | 'ADMIN'
          telefone?: string | null
          data_nascimento?: string | null
          cidade?: string | null
          bio?: string | null
          avatar_url?: string | null
          links?: { label: string; url: string }[] | null
          created_at?: string
          updated_at?: string
        }
      }
      events: {
        Row: {
          id: string
          title: string
          description: string | null
          category: string
          date: string
          location: string
          address: string | null
          vip_list: string[] | null
          tags: string[] | null
          valor: number
          image_url: string | null
          approved: boolean
          created_by_id: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          date: string
          location: string
          price?: number
          max_attendees?: number | null
          image_url?: string | null
          tags?: string[] | null
          status?: 'PENDING' | 'APPROVED' | 'REJECTED'
          producer_id: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          date?: string
          location?: string
          price?: number
          max_attendees?: number | null
          image_url?: string | null
          tags?: string[] | null
          status?: 'PENDING' | 'APPROVED' | 'REJECTED'
          producer_id?: string
          created_at?: string
          updated_at?: string
        }
      }
      attendances: {
        Row: {
          id: string
          user_id: string
          event_id: string
          status: 'CONFIRMED' | 'INTERESTED'
          ticket_code: string | null
          checked_in: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          event_id: string
          status?: 'CONFIRMED' | 'INTERESTED'
          ticket_code?: string | null
          checked_in?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          event_id?: string
          status?: 'CONFIRMED' | 'INTERESTED'
          ticket_code?: string | null
          checked_in?: boolean
          created_at?: string
        }
      }
      favorites: {
        Row: {
          id: string
          user_id: string
          event_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          event_id: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          event_id?: string
          created_at?: string
        }
      }
      comments: {
        Row: {
          id: string
          user_id: string
          event_id: string
          content: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          event_id: string
          content: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          event_id?: string
          content?: string
          created_at?: string
          updated_at?: string
        }
      }
      reviews: {
        Row: {
          id: string
          user_id: string
          event_id: string
          rating: number
          comment: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          event_id: string
          rating: number
          comment?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          event_id?: string
          rating?: number
          comment?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}

// Using untyped client to avoid Supabase partial-select 'never' inference issues
// Database types are exported for manual casting where needed
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _supabaseAdmin: SupabaseClient<any> | null = null
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _supabase: SupabaseClient<any> | null = null

export const supabaseAdmin = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  get instance(): SupabaseClient<any> {
    if (!_supabaseAdmin) {
      const env = getEnv()
      _supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    }
    return _supabaseAdmin
  },
}

export const supabase = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  get instance(): SupabaseClient<any> {
    if (!_supabase) {
      const env = getEnv()
      _supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY)
    }
    return _supabase
  },
}
