import { NextRequest, NextResponse } from 'next/server';
import { createCategoriesBulkForCafe } from '@/lib/db/services/categoryService';
import { createProduct } from '@/lib/db/services/productService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { cafeId, categories, products } = body;

    if (!cafeId || !categories || !products) {
      return NextResponse.json(
        { error: 'Eksik parametreler' },
        { status: 400 }
      );
    }

    // Create categories first
    const categoriesResult = await createCategoriesBulkForCafe(cafeId, categories);
    
    if (!categoriesResult.ok) {
      return NextResponse.json(
        { error: 'Kategori oluşturma hatası: ' + categoriesResult.error.message },
        { status: 500 }
      );
    }

    // Create category name to ID mapping
    const categoryMap = new Map<string, string>();
    categoriesResult.data.forEach(category => {
      categoryMap.set(category.name, category.id);
    });

    // Create products
    let createdProductsCount = 0;
    const errors: string[] = [];

    for (const product of products) {
      const categoryId = categoryMap.get(product.kategori);
      
      if (!categoryId) {
        errors.push(`${product.urun} için kategori bulunamadı: ${product.kategori}`);
        continue;
      }

      const productInput = {
        cafeId,
        name: product.urun,
        description: '',
        price: product.fiyat,
        category_id: categoryId,
        image_url: '',
        is_available: true,
        is_featured: false,
        sort_order: 0,
        department: product.departman || 'kitchen',
        stock: product.stock || 0,
      };

      const result = await createProduct(productInput);
      
      if (result.ok) {
        createdProductsCount++;
      } else {
        errors.push(`${product.urun} oluşturulamadı: ${result.error.message}`);
      }
    }

    return NextResponse.json({
      success: true,
      createdCategories: categoriesResult.data.length,
      createdProducts: createdProductsCount,
      errors: errors.length > 0 ? errors : undefined,
    });

  } catch (error) {
    console.error('Bulk import error:', error);
    return NextResponse.json(
      { error: 'İçe aktarma hatası' },
      { status: 500 }
    );
  }
}
