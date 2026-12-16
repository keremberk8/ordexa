import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    
    // 1. Check auth user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // 2. Check if user is platform admin
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('is_platform_admin')
      .eq('id', user.id)
      .single();
    
    if (profileError || !profile || !profile.is_platform_admin) {
      return NextResponse.json({ error: 'Forbidden: Platform admin required' }, { status: 403 });
    }
    
    // 3. Check confirmation string
    const body = await request.json();
    if (body.confirm !== 'DELETE_EVERYTHING') {
      return NextResponse.json({ error: 'Confirmation string required' }, { status: 400 });
    }
    
    // 4. Execute cleanup
    const { error } = await supabase
      .rpc('clean_database_completely');
    
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    return NextResponse.json({ ok: true, message: 'Database cleaned completely' });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
