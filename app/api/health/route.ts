import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  try {
    const { error } = await supabaseAdmin.instance.from('users').select('id', { count: 'exact', head: true })
    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      supabase: error ? 'error' : 'connected'
    })
  } catch {
    return NextResponse.json({ status: 'ok', timestamp: new Date().toISOString(), supabase: 'unknown' })
  }
}
