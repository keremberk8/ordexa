import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const { cafeId, isActive } = await request.json();

    if (!cafeId) {
      return NextResponse.json({ error: 'Cafe ID zorunludur' }, { status: 400 });
    }

    const { error } = await supabase
      .from('cafes')
      .update({ is_active: isActive })
      .eq('id', cafeId);

    if (error) throw error;

    return NextResponse.json({ success: true, isActive });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
