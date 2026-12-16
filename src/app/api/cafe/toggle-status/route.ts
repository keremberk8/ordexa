import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const { branchId, cafeId, isActive } = await request.json();
    const targetBranchId = branchId || cafeId;

    if (!targetBranchId) {
      return NextResponse.json({ error: 'Branch ID zorunludur' }, { status: 400 });
    }

    const { error } = await supabase
      .from('branches')
      .update({ is_active: isActive })
      .eq('id', targetBranchId);

    if (error) throw error;

    return NextResponse.json({ success: true, isActive });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
