import { supabaseAdmin } from '@/lib/supabase'
import bcrypt from 'bcryptjs'
import { CreateUserInput, UpdateUserInput } from '@/schemas/user.schema'

export type UserRoleType = 'CLIENT' | 'PRODUCER' | 'ADMIN'

export class UserService {

  async createUser(data: CreateUserInput) {
    const hashedPassword = await bcrypt.hash(data.password, 12)

    const insertData: Record<string, unknown> = {
      name: data.name,
      email: data.email,
      password: hashedPassword,
      role: 'CLIENT',
    }
    if (data.telefone !== undefined) insertData.telefone = data.telefone
    if (data.dataNascimento !== undefined) insertData.data_nascimento = data.dataNascimento
    if (data.cidade !== undefined) insertData.cidade = data.cidade

    const { data: user, error } = await supabaseAdmin.instance
      .from('users')
      .insert(insertData)
      .select('id, name, email, role, telefone, data_nascimento, cidade, bio, avatar_url, links, created_at, updated_at')
      .single()

    if (error) throw error
    return user
  }

  async findUserByEmail(email: string) {
    const { data: user, error } = await supabaseAdmin.instance
      .from('users')
      .select('*')
      .eq('email', email)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return user
  }

  async findUserById(id: string) {
    const { data: user, error } = await supabaseAdmin.instance
      .from('users')
      .select('id, name, email, role, telefone, data_nascimento, cidade, bio, avatar_url, links, created_at, updated_at')
      .eq('id', id)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return user
  }

  async findProducerPublicProfile(id: string) {
    const { data: user, error } = await supabaseAdmin.instance
      .from('users')
      .select('*')
      .eq('id', id)
      .eq('role', 'PRODUCER')
      .single()

    if (error && error.code !== 'PGRST116') throw error
    if (!user) return null

    return {
      id: user.id,
      name: user.name,
      role: user.role,
      cidade: user.cidade ?? null,
      bio: user.bio ?? null,
      avatar_url: user.avatar_url ?? null,
      links: Array.isArray(user.links) ? user.links : [],
      created_at: user.created_at
    }
  }

  async updateUser(id: string, data: UpdateUserInput) {
    const updateData: Record<string, unknown> = { ...data }
    if ('dataNascimento' in updateData) {
      updateData.data_nascimento = updateData.dataNascimento
      delete updateData.dataNascimento
    }
    delete updateData.role

    const { data: user, error } = await supabaseAdmin.instance
      .from('users')
      .update(updateData)
      .eq('id', id)
      .select('id, name, email, role, telefone, data_nascimento, cidade, bio, avatar_url, links, created_at, updated_at')
      .single()

    if (error) throw error
    return user
  }

  async deleteUser(id: string) {
    const { error } = await supabaseAdmin.instance
      .from('users')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  async listUsers(page: number = 1, limit: number = 10) {
    const from = (page - 1) * limit
    const to = from + limit - 1

    const [usersResult, countResult] = await Promise.all([
      supabaseAdmin.instance
        .from('users')
        .select('id, name, email, role, telefone, data_nascimento, cidade, bio, avatar_url, links, created_at, updated_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to),
      supabaseAdmin.instance
        .from('users')
        .select('*', { count: 'exact', head: true })
    ])

    if (usersResult.error) throw usersResult.error
    if (countResult.error) throw countResult.error

    const total = countResult.count || 0

    return {
      users: usersResult.data || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  async updateUserRole(id: string, role: 'CLIENT' | 'PRODUCER') {
    const { data: user, error } = await supabaseAdmin.instance
      .from('users')
      .update({ role })
      .eq('id', id)
      .select('id, name, email, role, telefone, data_nascimento, cidade, bio, avatar_url, links, created_at, updated_at')
      .single()

    if (error) throw error
    return user
  }

  async verifyPassword(password: string, hashedPassword: string) {
    return await bcrypt.compare(password, hashedPassword)
  }
}
