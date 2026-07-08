import { createBrowserClient } from '@supabase/ssr'
import { Database } from '@/types/supabase'

export const createClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dtvtblabfluxhezfncnr.supabase.co'
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_NWIxm2BEfYDXGvBY2MK6xg_f2gv-6Ik'
  
  console.log('Supabase URL:', supabaseUrl)
  console.log('Supabase Key exists:', !!supabaseAnonKey)
  
  return createBrowserClient<Database>(
    supabaseUrl,
    supabaseAnonKey
  )
}
