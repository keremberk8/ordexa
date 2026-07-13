import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const { products, cafeId } = await request.json();

    if (!products || !Array.isArray(products) || products.length === 0 || !cafeId) {
      return NextResponse.json({ error: 'Veri seti veya Cafe ID eksik', created: 0 }, { status: 400 });
    }

    const uniqueCategories = Array.from(new Set(products.map(p => p.category || p.category_name || p.kategori)));
    const categoryMap: Record<string, string> = {};

    for (const catName of uniqueCategories) {
      const { data: catData } = await supabase
        .from('categories')
        .select('id')
        .eq('cafe_id', cafeId)
        .eq('name', catName)
        .maybeSingle();

      if (catData?.id) {
        categoryMap[catName] = catData.id;
      } else {
        const { data: newCat, error: insCatErr } = await supabase
          .from('categories')
          .insert({ name: catName, cafe_id: cafeId })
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
      department: p.department || p.departman || 'kitchen',
      icon: p.icon || '🍽️',
      category_id: categoryMap[p.category || p.category_name || p.kategori],
      cafe_id: cafeId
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
