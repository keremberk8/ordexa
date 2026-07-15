import { createClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';

export async function GET() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dtvtblabfluxhezfncnr.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_NWIxm2BEfYDXGvBY2MK6xg_f2gv-6Ik'
  );

  const { data, error } = await supabase
    .from('cafes')
    .select('id, slug, name, created_at, initial_password')
    .eq('initial_password', '123456');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ 
    count: data?.length || 0, 
    cafes: data || [] 
  });
}
