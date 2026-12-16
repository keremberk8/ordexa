import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const { products, branchId, cafeId } = await request.json();
    const targetBranchId = branchId || cafeId;

    if (!products || !Array.isArray(products) || products.length === 0 || !targetBranchId) {
      return NextResponse.json({ error: 'Veri seti veya Şube ID eksik', created: 0 }, { status: 400 });
    }

    const uniqueCategories = Array.from(new Set(products.map(p => p.category || p.category_name || p.kategori)));
    const categoryMap: Record<string, string> = {};

    for (const catName of uniqueCategories) {
      const { data: catData } = await supabase
        .from('categories')
        .select('id')
        .eq('branch_id', targetBranchId)
        .eq('name', catName)
        .maybeSingle();

      if (catData?.id) {
        categoryMap[catName] = catData.id;
      } else {
        const { data: newCat, error: insCatErr } = await supabase
          .from('categories')
          .insert({ name: catName, branch_id: targetBranchId })
          .select('id')
          .single();
          
        if (insCatErr) throw insCatErr;
        categoryMap[catName] = newCat.id;
      }
    }

    const productsToInsert = products.map(p => ({
      name: p.name || p.urun,
      price: Number(p.price || p.fiyat) || 0,
      stock: Number(p.stock) || 0,
      icon: p.icon || '🍽️',
      category_id: categoryMap[p.category || p.category_name || p.kategori],
      branch_id: targetBranchId
    }));

    const { data: insertedData, error: prodError } = await supabase
      .from('products')
      .insert(productsToInsert)
      .select('id');

    if (prodError) throw prodError;

    return NextResponse.json({ 
      success: true, 
      created: insertedData?.length || 0 
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message, created: 0 }, { status: 500 });
  }
}
